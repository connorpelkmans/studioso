/* Studyboard scenes for the website's showcased themes only (ocean, sunset, galaxy, forest, sakura, japan, italy, nursing, compsci). Made by scripts/theme-packs.js --website. */
const SCN20 = (function () {
var libs = [(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function circ(x, y, r) { return 'M' + PT(x - r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + 2 * n1(r) + ' 0 a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + -2 * n1(r) + ' 0 '; }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + 2 * n1(rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + -2 * n1(rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function rotp(pts, cx, cy, ang) { var a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(function (p) { return [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]; }); }
function rotEll(x, y, rx, ry, ang) { var pts = []; for (var i = 0; i < 22; i++) { var t = i / 22 * Math.PI * 2; pts.push([rx * Math.cos(t), ry * Math.sin(t)]); } return poly(rotp(pts, x, y, ang)); }
function rect(x, y, w, h) { return 'M' + PT(x, y) + ' h' + n1(w) + ' v' + n1(h) + ' h' + n1(-w) + ' Z '; }
function rrect(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); return 'M' + PT(x + r, y) + ' h' + n1(w - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(r) + ' v' + n1(h - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(r) + ' h' + n1(-(w - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(-r) + ' v' + n1(-(h - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(-r) + ' Z '; }
function E() { return {d: '', c: 'none'}; }
function S() { return {d: '', c: 'none', w: 1}; }
// Fills a..h, then the extra fills i..p (drawn after h, before the strokes), then strokes s and t
function Lay(blur) { return {blur: blur, a: E(), b: E(), c: E(), d: E(), e: E(), f: E(), g: E(), h: E(), i: E(), j: E(), k: E(), l: E(), m: E(), n: E(), o: E(), p: E(), s: S(), t: S()}; }
function add(L, k, d, c) { L[k].d += d; if (c) L[k].c = c; }
var ANIM = null;
var SCENES = {};

// ---- quality kit (q_): drawing helpers for redrawn scenes. A layer's raw markup is drawn after its a..p, s and t slots, in the order it is added, with as many fills as needed ----
var q_base = 'q' + (typeof self !== 'undefined' ? (self.SBqn = (self.SBqn || 0) + 1).toString(36) : '') + 'z', q_num = 0;
function q_id() { return q_base + (++q_num); }
function q_p(L, d, c, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="' + c + '"' + (x ? ' ' + x : '') + '/>'; }
function q_k(L, d, c, w, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (x ? ' ' + x : '') + '/>'; }
// what a layer holds so far, as markup (its slots, then its raw markup), leaving it empty
function q_g(L, attrs, fn) { L.raw = (L.raw || '') + '<g ' + attrs + '>'; fn(); L.raw += '</g>'; }
function q_stops(st) { return st.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join(''); }
// a gradient in scene units: returns the fill to pass to q_p (or to add, for a slot of the same layer). stops: [[0, '#hex', opacity], ...]
function q_lin(L, x1, y1, x2, y2, st) { var i = q_id(); L.raw = (L.raw || '') + '<linearGradient id="' + i + '" gradientUnits="userSpaceOnUse" x1="' + n1(x1) + '" y1="' + n1(y1) + '" x2="' + n1(x2) + '" y2="' + n1(y2) + '">' + q_stops(st) + '</linearGradient>'; return 'url(#' + i + ')'; }
function q_rad(L, x, y, r, st, ky) { var i = q_id(); L.raw = (L.raw || '') + '<radialGradient id="' + i + '" gradientUnits="userSpaceOnUse" cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + n1(r) + '"' + (ky ? ' gradientTransform="translate(0 ' + n1(y * (1 - ky)) + ') scale(1 ' + ky + ')"' : '') + '>' + q_stops(st) + '</radialGradient>'; return 'url(#' + i + ')'; }
// a soft light with no edge (use it in place of a blurred disc). ky flattens it (light on the ground)
function q_glow(L, x, y, r, c, a, ky) { q_p(L, ell(x, y, r, r * (ky || 1)), q_rad(L, x, y, r, [[0, c, a], [0.18, c, a * 0.72], [0.4, c, a * 0.36], [0.68, c, a * 0.1], [1, c, 0]], ky)); }
// the sun or the moon in the sky's own background: a sharp disc (c: 'r,g,b', or '' for none) of radius r in a glow (g: 'r,g,b', a: how strong) that fades to nothing at R
function q_clip(L, d, fn) { var i = q_id(); L.raw = (L.raw || '') + '<clipPath id="' + i + '"><path d="' + d + '"/></clipPath>'; q_g(L, 'clip-path="url(#' + i + ')"', fn); }
// a smooth curve through points (closed or open), as path data
function q_smooth(p, closed) { var n = p.length, d = 'M' + PT(p[0][0], p[0][1]); function g(i) { return closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; }
  for (var i = 0; i < (closed ? n : n - 1); i++) { var a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2); d += 'C' + PT(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6) + ' ' + PT(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6) + ' ' + PT(c[0], c[1]); } return d + (closed ? 'Z ' : ' '); }
// a leafy outline: bumps of uneven size round an ellipse (foliage, bushes, moss)
function q_blob(x, y, rx, ry, rnd, n) { n = n || Math.max(7, Math.round((rx + ry) / 5)); var p = [], a = rnd() * 6.28, i; for (i = 0; i < n; i++) { a += Math.PI * 2 / n * (0.7 + rnd() * 0.6); var k = 0.86 + rnd() * 0.24; p.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
  p.sort(function (s, t) { return Math.atan2((s[1] - y) / ry, (s[0] - x) / rx) - Math.atan2((t[1] - y) / ry, (t[0] - x) / rx); });
  var d = 'M' + PT(p[0][0], p[0][1]); for (i = 0; i < n; i++) { var q = p[(i + 1) % n], o = p[i], l = Math.hypot(q[0] - o[0], q[1] - o[1]), r = n1(l * (0.52 + rnd() * 0.14)); d += 'A' + r + ' ' + r + ' 0 0 1 ' + PT(q[0], q[1]); } return d + 'Z '; }
// a broadleaf tree standing on (x, y), h tall. o: {trunk, trunkL, dark, mid, light, w (crown width / h), lean}. Light comes from the left unless o.sun = 1
function q_moon(L, x, y, r, c, ga) { if (c.g) q_glow(L, x, y, r * 5, c.g, ga || 0.4); q_p(L, circ(x, y, r), q_rad(L, x - r * 0.25, y - r * 0.25, r * 1.3, [[0, c.f], [0.7, c.f], [1, c.s]])); var d = ''; [[-0.3, -0.34, 0.3, 0.24], [0.06, -0.42, 0.2, 0.15], [0.26, -0.16, 0.2, 0.17], [-0.44, 0.06, 0.2, 0.28], [0.44, 0.1, 0.14, 0.18], [-0.12, 0.34, 0.15, 0.1], [0.1, 0.62, 0.1, 0.06]].forEach(function (m) { d += rotEll(x + m[0] * r, y + m[1] * r, m[2] * r, m[3] * r, m[0] * 40); }); q_p(L, d, c.s, 'opacity="0.55"'); }
// ---- end of quality kit ----


// scenes_b1.js
function ocean_cloud(L, x, y, w, rnd, c, lx) { var n = 7 + Math.round(rnd() * 3), i, d = '', md = '', hi = '', pk = 0.25 + rnd() * 0.5, r0 = w * 0.034, base = 'M' + PT(x - w * 0.46, y - r0 * 2) + 'Q' + PT(x - w * 0.51, y - r0) + ' ' + PT(x - w * 0.46, y) + 'Q' + PT(x - w * 0.2, y + w * 0.012) + ' ' + PT(x, y) + 'T' + PT(x + w * 0.46, y) + 'Q' + PT(x + w * 0.51, y - r0) + ' ' + PT(x + w * 0.46, y - r0 * 2) + 'Z '; for (i = 0; i < n; i++) { var u = i / (n - 1), e = Math.max(0, 1 - Math.pow((u - pk) / (u < pk ? pk + 0.12 : 1.12 - pk), 2)), r = w * (0.05 + 0.095 * e) * (0.78 + rnd() * 0.5), px = x + (u - 0.5) * w * 0.82, py = y - r * 0.5 - w * 0.08 * e; d += circ(px, py, r); md += circ(px + lx * r * 0.1, py - r * 0.24, r * 0.96); hi += circ(px + lx * r * 0.24, py - r * 0.5, r * 0.8); }
  q_clip(L, rect(x - w, y - w, w * 2, w - r0 * 0.6), function () { q_p(L, d, c[2]); }); q_p(L, base, c[2]); q_clip(L, d, function () { q_clip(L, rect(x - w, y - w, w * 2, w - r0 * 1.2), function () { q_p(L, md, c[1]); q_p(L, hi, c[0]); }); }); }
// The lighthouse island in units, (0, 0) in the middle of its waterline; the light comes from the left
function ocean_isle(L, x, y, s, rnd, dk) { var C = dk ? {rock: '#22363D', rockD: '#15262D', rockL: '#3A535A', gr: '#16302F', grL: '#23443F', tree: '#0E2426', treeL: '#1B3A38', wall: '#A9B8BA', wallD: '#75888C', red: '#8E3A3C', redD: '#642A30', roof: '#5E2F34', roofD: '#43242A', glass: '#FFE9A8', iron: '#1C2A30', win: '#FFD98C', foam: '#9ED2D8', path: '#5C6C68'} : {rock: '#8F8E88', rockD: '#6E7072', rockL: '#B7B3A6', gr: '#6FA27E', grL: '#94BE8C', tree: '#3F7560', treeL: '#5E9474', wall: '#FBF8F0', wallD: '#D6DDDC', red: '#D8574E', redD: '#B4433F', roof: '#C8644C', roofD: '#A34E3E', glass: '#F9EDC4', iron: '#3E4A50', win: '#4C6470', foam: '#FFFFFF', path: '#E4D9BC'};
  q_g(L, 'transform="translate(' + PT(x, y) + ') scale(' + s + ')"', function () {
    var top = [[-132, 2], [-120, -5], [-104, -8], [-88, -16], [-66, -20], [-46, -29], [-20, -33], [6, -40], [30, -43], [52, -42], [72, -36], [92, -25], [108, -18], [122, -8], [134, 2]];
    q_p(L, q_smooth(top) + 'Z', C.gr); q_p(L, 'M-86 -13Q-60 -22 -44 -26Q-20 -31 4 -37Q24 -42 40 -41Q20 -34 -2 -30Q-30 -24 -48 -19Q-70 -13 -86 -13Z', C.grL);
    // a path from the jetty up to the cottage and the tower
    q_k(L, 'M-88 -9C-74 -15 -62 -14 -50 -20S-26 -26 -12 -29S14 -36 28 -38', C.path, 1.8);
    // broken rock along the shore: tall under the tower, low at the ends
    var rk = [[-138, 3], [-126, -6], [-110, -4], [-98, -11], [-84, -7], [-70, -12], [-55, -8], [-40, -17], [-26, -12], [-10, -22], [4, -17], [18, -28], [34, -22], [48, -30], [62, -22], [76, -25], [88, -14], [102, -15], [114, -6], [128, -7], [140, 3]]; q_p(L, poly(rk), C.rock);
    var fa = '', fl = ''; for (var i = 1; i < rk.length - 1; i += 2) { var p = rk[i + 1], q = rk[i], z = rk[i - 1]; if (i % 2 && q) { fa += poly([q, p, [p[0] + 1, 3], [q[0] + 4 + rnd() * 3, 3], [q[0] + 2, q[1] * 0.45]]); fl += poly([q, [q[0] + 2, q[1] * 0.45], [q[0] - 2 - rnd() * 2, q[1] * 0.3], [z[0] + 3, z[1] * 0.8]]); } } q_p(L, fa, C.rockD); q_p(L, fl, C.rockL);
    // trees behind and beside the buildings
    [[-58, -21, 13], [-46, -26, 17], [-34, -29, 12], [-24, -30, 15], [66, -36, 16], [78, -31, 13], [90, -24, 10], [56, -40, 11]].forEach(function (t) { q_p(L, rect(t[0] - 0.7, t[1] - 3, 1.4, 5), C.iron); q_p(L, q_blob(t[0], t[1] - t[2] * 0.56, t[2] * 0.46, t[2] * 0.5, rnd, 8), C.tree); q_p(L, q_blob(t[0] - t[2] * 0.1, t[1] - t[2] * 0.7, t[2] * 0.28, t[2] * 0.26, rnd, 6), C.treeL); });
    // keeper's cottage: gable end to the left, chimney, door and two windows
    q_p(L, poly([[-12, -29], [-12, -38], [-6, -44], [0, -38], [0, -31]]), C.wall); q_p(L, poly([[0, -31], [0, -38], [19, -38], [19, -35]]), C.wallD); q_p(L, rect(12, -48, 3, 6), C.redD); q_p(L, poly([[-6, -45], [14, -45], [21, -37], [1, -37]]), C.roof); q_p(L, poly([[-6, -45], [1, -37], [-0.6, -36], [-6, -42.4], [-12.6, -36.6], [-14, -37.6]]), C.roofD); q_p(L, rect(-7.6, -35.4, 3.2, 5.2) + rect(4, -36, 3, 2.8) + rect(12, -36, 3, 2.4), C.win);
    // the tower: tapered, banded, its right side in shade; gallery, lantern and cap
    var tx = 38, ty = -41, h = 80, wAt = function (u) { return 8.6 - 3 * u; }; function band(u0, u1, m) { var a = ty - h * u0, b = ty - h * u1, w0 = wAt(u0), w1 = wAt(u1), l = m ? w0 * 0.16 : -w0, l1 = m ? w1 * 0.16 : -w1; return 'M' + PT(tx + l, a) + 'Q' + PT(tx + (l + w0) / 2, a + (m ? 0.8 : 1.6)) + ' ' + PT(tx + w0, a) + 'L' + PT(tx + w1, b) + 'Q' + PT(tx + (l1 + w1) / 2, b + (m ? 0.8 : 1.6)) + ' ' + PT(tx + l1, b) + 'Z'; }
    q_p(L, poly([[tx - 13, ty + 5], [tx - 11, ty - 2], [tx + 11, ty - 2], [tx + 14, ty + 5]]), C.rockL); q_p(L, poly([[tx + 2, ty + 5], [tx + 2, ty - 2], [tx + 11, ty - 2], [tx + 14, ty + 5]]), C.rock);
    q_p(L, band(0, 1), C.wall); q_p(L, band(0, 1, 1), C.wallD); [[0.2, 0.4], [0.6, 0.8]].forEach(function (b) { q_p(L, band(b[0], b[1]), C.red); q_p(L, band(b[0], b[1], 1), C.redD); });
    q_p(L, 'M' + PT(tx - 2.4, ty) + 'v-6a2.2 2.4 0 0 1 4.4 0v6.6Z', C.iron); q_p(L, rrect(tx - 2.2, ty - h * 0.5, 2.6, 4.4, 1.2) + rrect(tx - 1.8, ty - h * 0.88, 2.2, 3.8, 1), dk ? C.win : C.iron);
    var gy = ty - h; q_p(L, poly([[tx - 5.6, gy + 0.6], [tx - 8.8, gy - 3], [tx + 8.8, gy - 3], [tx + 5.6, gy + 0.6]]), C.iron); q_p(L, rect(tx - 4.4, gy - 14, 8.8, 11), C.glass); q_k(L, 'M' + PT(tx - 4.4, gy - 3) + 'v-11M' + PT(tx - 1.5, gy - 3) + 'v-11M' + PT(tx + 1.5, gy - 3) + 'v-11M' + PT(tx + 4.4, gy - 3) + 'v-11', C.iron, 0.7); q_k(L, 'M' + PT(tx - 8.6, gy - 7) + 'h17.2M' + PT(tx - 8.6, gy - 5) + 'h17.2' + [-8.6, -4.3, 0, 4.3, 8.6].map(function (u) { return 'M' + PT(tx + u, gy - 3) + 'v-4'; }).join(''), C.iron, 0.6);
    q_p(L, 'M' + PT(tx - 6.4, gy - 14) + 'Q' + PT(tx - 4.6, gy - 19) + ' ' + PT(tx, gy - 21.4) + 'Q' + PT(tx + 4.6, gy - 19) + ' ' + PT(tx + 6.4, gy - 14) + 'Z', C.red); q_p(L, 'M' + PT(tx + 1.4, gy - 14) + 'Q' + PT(tx + 2, gy - 18.6) + ' ' + PT(tx, gy - 21.4) + 'Q' + PT(tx + 4.6, gy - 19) + ' ' + PT(tx + 6.4, gy - 14) + 'Z', C.redD); q_k(L, 'M' + PT(tx, gy - 21) + 'v-4.6', C.iron, 0.8); q_p(L, circ(tx, gy - 22, 1.2), C.iron);
    // a jetty on posts
    q_k(L, [-119, -112, -105, -98].map(function (u) { return 'M' + u + ' -6V3'; }).join(''), dk ? '#1A2226' : '#6B5444', 1.3); q_p(L, poly([[-123, -7.4], [-88, -8.6], [-88, -6.6], [-123, -5.4]]), dk ? '#4A4A48' : '#B08C68');
    // surf where the rock meets the sea
    var f = '', fx = -144; while (fx < 142) { var fw = 5 + rnd() * 11; f += 'M' + PT(fx, 3) + 'Q' + PT(fx + fw * 0.3, -0.6 - rnd() * 2) + ' ' + PT(fx + fw * 0.6, 1.4) + 'T' + PT(fx + fw * 1.2, 3.2) + 'Q' + PT(fx + fw * 0.6, 5) + ' ' + PT(fx, 3) + 'Z'; fx += fw * (0.55 + rnd() * 1.1); } q_p(L, f, C.foam, 'opacity="' + (dk ? 0.42 : 0.92) + '"'); }); }
// A sloop in units, bow to the right, waterline at y = 8: [colour by day, by night, path]
var ocean_BOAT = [['#3E5560', '#22343D', 'M1 -58h1.5V-4h-1.5Z'], ['#FFFDF6', '#B9C9CC', 'M.4 -55Q-9 -30 -19.5 -8.4Q-9 -6.6 .4 -8Z'], ['#E3E9E4', '#94A8AE', 'M.4 -8Q-9 -6.6 -19.5 -8.4L-14.6 -18.6Q-6 -15 .4 -17.4Z'], ['#FFF6E4', '#A7B9BE', 'M3.4 -50Q14 -28 25.4 -5.6Q13 -5.4 3.4 -8.6Z'], ['#E9E2D0', '#8A9EA6', 'M3.4 -50Q8 -28 8 -7.2L3.4 -8.6Z'], ['#7A5C46', '#3A3030', 'M-20.5 -8.2L2 -7L2 -5.8L-20.5 -6.9Z'], ['#F4EFE4', '#8FA0A4', 'M-13 -2.6L-11.4 -6L7 -6L10.6 -2.8Z'], ['#3E5560', '#FFD98C', 'M-9 -5H-5.4V-3.6H-9.4ZM-3.6 -5H0V-3.6H-3.6ZM1.8 -5H5.4L6.2 -3.6H1.8Z'], ['#FFFDF6', '#9FB0B4', 'M-25 -2.6Q0 -.6 28.6 -4.2Q24 3.6 17 8H-18Q-23.4 4 -25 -2.6Z'], ['#2F6F8C', '#1D4152', 'M-24.6 -.9Q0 1.2 27.2 -2.2Q23 4 17 8H-18Q-22.8 4.4 -24.6 -.9Z'], ['#D8574E', '#7C3438', 'M-20.8 5.4H20.4Q18.8 7 17 8H-18Q-19.6 6.8 -20.8 5.4Z']];
// The long shape of one swell, u = 0..2 pi along its repeat; v picks one of the three
function ocean_f(v) { var h = [0, 1, 2, 3, 4].map(function (i) { return hash(v * 17.3 + i * 3.1 + 0.4) * 6.283; }); return function (u) { var f = 0.42 * Math.sin(u + h[0]) + 0.62 * Math.sin(2 * u + h[1]) + 0.5 * Math.sin(3 * u + h[2]) + 0.24 * Math.sin(5 * u + h[3]) + 0.1 * Math.sin(9 * u + h[4]); return f > 0 ? f * (1 + 0.22 * f) : f * 0.82; }; }
// The shapes of a swell from x0 to x1 (one repeat = 4 pi wl, x = 0 its start): lit slope, dark hollow, ripples on the slope, bright crest line, foam. A: height, sp: gap to the next swell
function ocean_swell(v, A, wl, sp, x0, x1, st, y0) { var F = ocean_f(v), P = 4 * Math.PI * wl, k = 6.28319 / P, y = function (x) { return y0 - A * F(x * k); }, x, i, up = [], o = {lit: '', lit2: '', low: '', rip: '', crest: '', foam: ''}, X = []; for (x = x0; x <= x1; x += st) X.push(x);
  function slab(a, b, sq) { return poly(X.map(function (x) { return [x, y(x) + a]; }).concat(X.slice().reverse().map(function (x) { return [x, y0 + (y(x) - y0) * sq + b]; }))); }
  o.lit = slab(0, sp * 0.62, 0.7); o.lit2 = slab(0, sp * 0.26, 0.9); o.low = slab(sp * 0.7, sp * 1.14, 0.7);
  // features sit in slots along the repeat, so they are the same on every size of the swell
  function slots(n, fn) { var a = Math.floor(x0 / P) - 1, b = Math.ceil(x1 / P); for (var r = a; r <= b; r++) for (var i = 0; i < n; i++) fn(i, r * P + i / n * P, P / n); }
  function clipX(a, b, fn) { a = Math.max(a, x0); b = Math.min(b, x1); if (b - a > st) fn(a, b); }
  slots(22, function (i, sx, w) { var h = hash(v * 5.1 + i * 2.3), q = hash(v * 9.7 + i * 1.9); if (h < 0.25) return; var d = sp * (0.16 + q * 0.8), a = sx + w * hash(i * 3.3 + v), l = w * (0.5 + h * 1.3); clipX(a, a + l, function (a, b) { for (var j = 0; j <= 8; j++) { var x = a + (b - a) * j / 8; o.rip += (j ? 'L' : 'M') + PT(x, y0 + (y(x) - y0) * (0.8 - q * 0.45) + d); } }); });
  var run = 0; X.forEach(function (x) { var f = F(x * k); if (f > 0.12) { o.crest += (run ? 'L' : 'M') + PT(x, y(x)); run = 1; } else run = 0; });
  slots(9, function (i, sx, w) { var h = hash(v * 3.3 + i * 1.7 + 0.2); if (h > 0.8) return; var a = sx + w * hash(i * 2.7 + v * 1.3) * 0.5, l = w * (0.55 + h * 0.9); clipX(a, a + l, function (a, b) { var n = Math.max(6, Math.round((b - a) / Math.max(1.5, st * 0.6))), t = [], m = [], j; for (j = 0; j <= n; j++) { var u = j / n, x = a + (b - a) * u, f = F(x * k), z = Math.max(0, Math.min(1, (f - 0.1) / 0.5)) * Math.pow(Math.sin(Math.PI * u), 0.7), sc = 0.55 + 0.45 * Math.abs(Math.sin((x - sx) / w * 21 + h * 9)) * (0.6 + 0.4 * Math.sin((x - sx) / w * 47)); t.push([x, y(x) - A * 0.05 * z]); m.unshift([x, y(x) + (A * 0.44 + 0.6) * z * sc]); } o.foam += poly(t.concat(m)); });
    for (var j = 0; j < 4; j++) { var bx = a + l * (0.15 + 0.7 * hash(i * 7 + j * 3 + v)), f = F(bx * k); if (f > 0.35 && bx > x0 && bx < x1) o.foam += ell(bx, y(bx) + A * (0.42 + 0.5 * hash(i + j * 5 + v)) + 1, A * 0.12 + 0.5, A * 0.05 + 0.35); } });
  return o; }
SCENES.ocean = function (W, H, dk, rnd) {
  var ph = H > W, hz = H * (ph ? 0.5 : 0.4), far = Lay(0), refl = Lay(0), mid = Lay(0), near = Lay(0), p1 = Math.round(hz / H * 100), i, k;
  var sky = dk ? 'linear-gradient(180deg,#051318 0%,#0B2830 ' + Math.round(p1 * 0.6) + '%,#1E4C55 ' + p1 + '%,#071C21 100%)' : 'linear-gradient(180deg,#7FC4D6 0%,#BFE4EC ' + Math.round(p1 * 0.62) + '%,#F7EFDC ' + p1 + '%,#EEF7F8 100%)';
  var sea = dk ? 'linear-gradient(180deg,#24565F 0%,#10383F 20%,#092631 60%,#061A21 100%)' : 'linear-gradient(180deg,#A8D9DB 0%,#5DB4C0 20%,#23899B 60%,#0E6878 100%)';
  var sx = W * (ph ? 0.3 : 0.7), sy = hz - (ph ? 62 : H * 0.15), lx = W * (ph ? 0.8 : 0.9), is = ph ? 0.62 : 1;
  // ---- sky
  q_clip(far, rect(-60, -60, W + 120, hz + 60), function () { if (dk) { q_glow(far, sx, sy, H * 0.42, '#A9D8DC', 0.34); } else { q_glow(far, sx, sy, H * (ph ? 0.36 : 0.52), '#FFF3D0', 0.95); q_glow(far, sx, sy, 110, '#FFFDF2', 0.7); } });
  q_glow(far, sx, hz + 2, W * (ph ? 0.62 : 0.34), dk ? '#BFE6E8' : '#FFF4D6', dk ? 0.3 : 0.75, ph ? 0.2 : 0.16);
  if (dk) { var sA = '', sB = '', sC = ''; for (i = 0; i < (ph ? 130 : 230); i++) { var px = rnd() * W, py = Math.pow(rnd(), 1.3) * hz * 0.96, m = rnd(); if (Math.hypot(px - sx, py - sy) < 40) continue; var d = 'M' + PT(px, py) + 'h.1'; if (m < 0.7) sA += d; else if (m < 0.95) sB += d; else sC += d; } q_k(far, sA, '#CDE6E8', 1.1, 'opacity="0.55"'); q_k(far, sB, '#E6F5F4', 1.8, 'opacity="0.8"'); q_k(far, sC, '#FFFFFF', 2.7, 'opacity="0.9"'); q_moon(mid, sx, sy, 23, {f: '#F2F8F1', s: '#C6D8D6'}); }
  else q_p(mid, circ(sx, sy, 32), q_rad(mid, sx, sy, 32, [[0, '#FFFFFF'], [0.7, '#FFFBEC'], [1, '#FFF3D2']]));
  // high streaks of thin cloud, a bank low on the horizon, and a few heaped clouds in between
  var ci = ''; (ph ? [[0.62, 0.12, 0.3], [0.2, 0.2, 0.22], [0.8, 0.27, 0.2]] : [[0.12, 0.09, 0.2], [0.42, 0.05, 0.16], [0.5, 0.115, 0.1], [0.9, 0.08, 0.14]]).forEach(function (c) { for (var j = 0; j < 3; j++) { var x = W * (c[0] + (rnd() - 0.5) * 0.08), y = H * c[1] + j * 9 - 9, w = W * c[2] * (0.6 + rnd() * 0.6); ci += 'M' + PT(x - w / 2, y + 5) + 'C' + PT(x - w * 0.2, y - 5 - rnd() * 4) + ' ' + PT(x + w * 0.2, y + 1) + ' ' + PT(x + w / 2, y - 7) + 'C' + PT(x + w * 0.24, y + 6) + ' ' + PT(x - w * 0.16, y + 2) + ' ' + PT(x - w / 2, y + 5) + 'Z'; } }); q_p(mid, ci, dk ? '#7FB4BC' : '#FFFFFF', 'opacity="' + (dk ? 0.07 : 0.34) + '"');
  var lowC = dk ? ['#235059', '#1D464F', '#193F48'] : ['#FBF7EC', '#ECEFE8', '#D5E4E4'], hiC = dk ? ['#1E454F', '#173A43', '#112F37'] : ['#FFFFFF', '#EEF6F8', '#CFE2EA'];
  (ph ? [[0.62, 0, 0.42], [0.96, 0, 0.3], [0.06, 0, 0.26]] : [[0.05, 0, 0.2], [0.17, 0, 0.13], [0.36, 0, 0.17], [0.47, 0, 0.1], [0.585, 0, 0.12], [0.83, 0, 0.1]]).forEach(function (c) { ocean_cloud(mid, W * c[0], hz - 2, W * c[2], rnd, lowC, c[0] * W < sx ? 1 : -1); });
  q_p(mid, rect(-45, hz - H * 0.07, W + 90, H * 0.07), q_lin(mid, 0, hz - H * 0.07, 0, hz, [[0, dk ? '#1E4C55' : '#F7EFDC', 0], [1, dk ? '#1E4C55' : '#F7EFDC', dk ? 0.8 : 0.75]]));
  (ph ? [[0.27, 0.115, 0.42], [0.86, 0.2, 0.36], [0.02, 0.3, 0.3]] : [[0.1, 0.17, 0.17], [0.3, 0.1, 0.12], [0.48, 0.2, 0.15], [0.85, 0.115, 0.14], [0.99, 0.05, 0.1], [0.225, 0.265, 0.09]]).forEach(function (c) { ocean_cloud(mid, W * c[0], H * c[1], W * c[2], rnd, hiC, c[0] * W < sx ? 1 : -1); });
  // a far coast in the haze on the left
  var c1 = [[-60, hz + 1]], c2 = [[-60, hz + 1]], cw = W * (ph ? 0.5 : 0.36); for (i = 0; i <= 26; i++) { var u = i / 26, e = Math.pow(1 - u, 0.55); c1.push([-50 + u * cw, hz - (ph ? 24 : 34) * e * (0.72 + 0.28 * Math.sin(u * 9 + 1)) - rnd() * 3 * e]); c2.push([-50 + u * cw * 0.66, hz - (ph ? 14 : 19) * e * (0.7 + 0.3 * Math.sin(u * 13)) - rnd() * 3 * e]); } c1.push([-50 + cw, hz + 1]); c2.push([-50 + cw * 0.66, hz + 1]);
  q_p(mid, poly(c1), dk ? '#1A424B' : '#B4D3D6'); q_p(mid, poly(c2), dk ? '#133740' : '#8FBCC1');
  // ---- the island
  q_p(refl, poly([[lx - 128 * is, hz + 2], [lx + 134 * is, hz + 2], [lx + 90 * is, hz + 15 * is], [lx + 46 * is, hz + 26 * is], [lx - 30 * is, hz + 22 * is], [lx - 96 * is, hz + 9 * is]]), q_lin(refl, 0, hz, 0, hz + 28 * is, [[0, dk ? '#081A20' : '#4E8488', dk ? 0.6 : 0.5], [1, dk ? '#081A20' : '#4E8488', 0]]));
  ocean_isle(mid, lx, hz, is, rnd, dk);
  var bx = lx + 38 * is, lyy = hz - (41 + 80 + 8.5) * is;
  if (dk) { q_glow(far, bx, lyy, 74 * is + 20, '#FFE6A6', 0.6); q_glow(mid, bx, lyy, 20 * is, '#FFF6D8', 0.75); if (ANIM) ANIM.beam = {x: bx, y: lyy, L: W * 0.45}; else q_p(far, poly([[bx, lyy - 3], [bx - W * 0.42, lyy - 38], [bx - W * 0.42, lyy + 26], [bx, lyy + 3]]), q_lin(far, bx, 0, bx - W * 0.42, 0, [[0, '#FFEBB4', 0.34], [1, '#FFEBB4', 0]])); }
  // ---- sea
  var n = ph ? 13 : 10; if (ANIM) { ANIM.hz = hz; ANIM.n = n; ANIM.sun = [sx, sy]; ANIM.isl = [lx, 134 * is]; }
  var cl = dk ? ['#78C8D2', 0.08, '#00080E', 0.24, '#A6E2E6', 0.16, '#B4E6EA'] : ['#D6F6F4', 0.17, '#05505F', 0.15, '#E8FFFC', 0.3, '#FFFFFF'];
  if (!ANIM) for (k = 1; k <= n + 1; k++) { var t = k / n, A = 1 + t * 5 + t * t * 9, yk = hz + (H - hz) * Math.pow(t, 1.5) + 2, sp = hz + (H - hz) * Math.pow((k + 1) / n, 1.5) + 2 - yk, o = ocean_swell(k * 2 % 3, A, 22 + t * 90, sp, -40, W + 40, Math.max(5, 4 + t * 8), yk); q_p(mid, o.lit, cl[0], 'opacity="' + cl[1] + '"'); q_p(mid, o.lit2, cl[0], 'opacity="' + cl[1] + '"'); q_p(mid, o.low, cl[2], 'opacity="' + cl[3] + '"'); q_k(mid, o.rip, cl[4], n1(0.7 + t * 0.8), 'opacity="' + cl[5] + '"'); q_k(mid, o.crest, cl[6], n1(0.7 + t * 0.7), 'opacity="' + (dk ? 0.22 : 0.5) + '"'); q_p(mid, o.foam, cl[6], 'opacity="' + (dk ? 0.42 : 0.88) + '"'); }
  // the track of the light on the water: thin slivers, close together far out and wide apart near you
  var gl = '', glS = []; for (var yy = hz + 3; yy < H; yy += 2.6 + (yy - hz) / (H - hz) * 9 * (0.5 + rnd())) { var q = (yy - hz) / (H - hz), cnt = q < 0.3 ? 2 : 3; for (k = 0; k < cnt; k++) { if (rnd() < 0.2) continue; var w = 3 + (4 + q * (ph ? 26 : 40)) * rnd(), ox = (rnd() + rnd() - 1) * (12 + q * (ph ? 90 : 130)); gl += 'M' + PT(sx + ox - w, yy) + 'Q' + PT(sx + ox, yy - 0.9 - q * 1.7) + ' ' + PT(sx + ox + w, yy) + 'Q' + PT(sx + ox, yy + 0.9 + q * 1.7) + ' ' + PT(sx + ox - w, yy) + 'Z'; glS.push({x: sx + ox, y: yy, w: w, q: q}); } }
  if (ANIM) { ANIM.glS = glS; ANIM.glX = sx; } else q_p(near, gl, dk ? '#EBFAF5' : '#FFF8DC', 'opacity="' + (dk ? 0.42 : 0.72) + '"');
  var bts = ph ? [[0.6, 0.115, 0.86], [0.13, 0.03, 0.4]] : [[0.545, 0.125, 1.05], [0.36, 0.035, 0.46], [0.785, 0.055, 0.6]], bu = ph ? [0.85, 0.44, 0.9] : [0.165, 0.42, 1.15];
  if (ANIM) { ANIM.boats = bts.map(function (b) { return {x: W * b[0], y: hz + (H - hz) * b[1], s: b[2]}; }); ANIM.buoy = {x: W * bu[0], y: hz + (H - hz) * bu[1], s: bu[2]}; }
  else { bts.slice().reverse().forEach(function (b) { var x = W * b[0], y = hz + (H - hz) * b[1], s = b[2]; q_p(near, ocean_mirror(x, y + 8 * s, s), dk ? '#C8DCDC' : '#FFFFFF', 'opacity="' + (dk ? 0.16 : 0.4) + '"'); if (dk) q_glow(near, x + 1.8 * s, y - 59 * s, 20 * s, '#FFE9B4', 0.6); q_g(near, 'transform="translate(' + PT(x, y) + ') scale(' + s + ')"', function () { ocean_BOAT.forEach(function (p) { q_p(near, p[2], p[dk ? 1 : 0]); }); if (dk) q_p(near, circ(1.8, -59, 1.5), '#FFF2CC'); }); });
    q_g(near, 'transform="translate(' + PT(W * bu[0], hz + (H - hz) * bu[1]) + ') scale(' + bu[2] + ')"', function () { if (dk) q_glow(near, 0, -47, 26, '#FF8A6A', 0.6); ocean_BUOY.forEach(function (p) { if (p[3]) q_k(near, p[2], p[dk ? 1 : 0], p[3]); else q_p(near, p[2], p[dk ? 1 : 0]); }); q_p(near, 'M-22 8Q-12 3 -2 6T20 6Q26 9 14 11Q-8 14 -22 8Z', dk ? '#A6DCE0' : '#FFFFFF', 'opacity="' + (dk ? 0.4 : 0.85) + '"'); });
    if (!dk) { var bd = ''; (ph ? [[0.62, 0.3], [0.7, 0.33], [0.54, 0.34]] : [[0.62, 0.1], [0.665, 0.07], [0.72, 0.125], [0.4, 0.27]]).forEach(function (b) { bd += ocean_gull(W * b[0], H * b[1], 1.2, 0); }); q_p(near, bd, '#4A6670'); } }
  if (ANIM && !dk) ANIM.birds = (ph ? [[0.62, 0.3], [0.7, 0.33], [0.54, 0.34]] : [[0.62, 0.1], [0.665, 0.07], [0.72, 0.125], [0.4, 0.27]]).map(function (b) { return {x: W * b[0], y: H * b[1]}; });
  return {sky: sky, far: far, refl: refl, mid: mid, near: near, band: {top: hz, bg: sea}};
};
// a boat's broken reflection under its waterline
function ocean_mirror(x, y, s) { var d = ''; [[2, 0, 19, 1.6], [6.4, -2, 15, 1.7], [11, 1.4, 12.4, 1.6], [16, -1, 9.6, 1.5], [21.4, 1.6, 7, 1.3], [27.4, 0, 4.4, 1.1], [33, 1.4, 2.4, 0.8]].forEach(function (r) { d += ell(x + r[1] * s, y + r[0] * s, r[2] * s, r[3] * s); }); return d; }
// a red channel buoy riding in the water (waterline at y = 8): [day, night, path, stroke width]
var ocean_BUOY = [['#5A3634', '#2C2226', 'M-7.6 -14L-4 -38M7.6 -14L4 -38M-6.4 -22H6.4M-5.2 -30H5.2M-6.4 -22L5.2 -30M6.4 -22L-5.2 -30', 1.5], ['#D8574E', '#7C3438', 'M-5.6 -40H5.6V-37H-5.6Z'], ['#FFF3D6', '#FFC9A8', 'M-2.6 -47.4Q0 -51 2.6 -47.4L3 -40H-3Z'], ['#5A3634', '#2C2226', 'M-3.4 -46.6Q0 -52.6 3.4 -46.6Z'], ['#D8574E', '#7C3438', 'M-12 -14H12L16.4 -4Q17.4 3 14.6 8H-14.6Q-17.4 3 -16.4 -4Z'], ['#B4433F', '#5E2A30', 'M3 -14H12L16.4 -4Q17.4 3 14.6 8H4Q7 -2 3 -14Z'], ['#F08074', '#97484A', 'M-10 -13L-5.6 -13L-8.4 6L-12.6 6Q-15 1 -13.6 -4Z'], ['#FBF8F0', '#A9B8BA', 'M-16.6 -3.4Q0 -.6 16.6 -3.4L16.6 0Q0 3 -16.8 0Z'], ['#5A3634', '#2C2226', 'M-13 -15.4H13V-13.4H-13Z']];
// a gull seen from afar, both wings one tapering stroke; f lifts the wing tips
function ocean_gull(x, y, s, f) { function p(a, b) { return PT(x + a * s, y + b * s); } return 'M' + p(-10, -2.4 + f * 3.4) + 'Q' + p(-6, -5.8 + f * 1.6) + ' ' + p(-1, -0.6) + 'Q' + p(0.4, -1.3) + ' ' + p(1, -0.6) + 'Q' + p(6, -5.8 + f * 1.6) + ' ' + p(10, -2.4 + f * 3.4) + 'Q' + p(5.6, -3.6 + f * 1.4) + ' ' + p(1.5, 1.1) + 'Q' + p(0, 2) + ' ' + p(-1.5, 1.1) + 'Q' + p(-5.6, -3.6 + f * 1.4) + ' ' + p(-10, -2.4 + f * 3.4) + 'Z'; }

// 2. Summer: a top-down beach
// 2. Summer: a beach seen from straight above, sun in the upper left
function fish(x, y, L, ang) { var up = [], lo = [], N = 14; for (var i = 0; i <= N; i++) { var t = i / N * 0.8, w = L * 0.15 * Math.pow(Math.sin(Math.PI * Math.min(0.999, 0.1 + t * 1.05)), 0.75) * (1 - 0.45 * t) * Math.min(1, Math.sqrt(i / 2.2)), bend = Math.sin(t * 3) * L * 0.04; up.push([t * L, bend - w]); lo.unshift([t * L, bend + w]); } return {body: poly(rotp(up.concat(lo), x, y, ang)), tail: poly(rotp([[L * 0.76, 0], [L * 1.02, -L * 0.14], [L * 0.94, 0], [L * 1.02, L * 0.14]], x, y, ang)), fins: rotEll.apply(null, [].concat(rotp([[L * 0.26, -L * 0.14]], x, y, ang)[0], [L * 0.09, L * 0.035, ang - 50])) + rotEll.apply(null, [].concat(rotp([[L * 0.26, L * 0.14]], x, y, ang)[0], [L * 0.09, L * 0.035, ang + 50])), at: function (t, o) { return rotp([[t * L, o * L]], x, y, ang)[0]; }}; }
var UIC = {"balloons":{"L":["#2F6E9E","#1E4A73","rgba(255,255,255,0.84)","#1B2B3A","#566878","#B8483A","#B8483A","#C9692E","#FFFFFF"],"D":["#2A2556","#16132F","rgba(26,22,50,0.78)","#F3EEFA","#B5ABCB","#F2A25C","#F2A25C","#F7C27A","#1D1733"]}};
var PAL = {"ocean":{"L":{"bg":"#EEF7F8","sf":"#FFFFFF","ink":"#0B2B33","mu":"#4E6F77","ln":"#CFE3E6","ac":"#0A7F92","bf":"#FFFFFF","spine":"linear-gradient(180deg,#0E6878,#0B3F4C)","bt":"linear-gradient(135deg,#0A7F92,#1795C8)"},"D":{"bg":"#071C21","sf":"#0D2A31","ink":"#E2F5F7","mu":"#8DB5BC","ln":"#1C434B","ac":"#3CCFE0","bf":"#04262C","spine":"linear-gradient(180deg,#0A3A44,#041419)","bt":"linear-gradient(135deg,#3CCFE0,#2AA7E0)"}}};
function hexA(c, a) { if (!/^#[0-9A-Fa-f]{6}$/.test(c)) return c; var n = parseInt(c.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
function buildScene(theme, mode, device) {
  var desk = device !== 'phone', W = desk ? 1280 : 390, H = desk ? 800 : 844, bw = desk ? W - 80 : W, bh = H, dk = mode === 'dark';
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var fn = SCENES[theme] || SCENES.balloons, s = fn(bw, bh, dk, SR(seed + (desk ? 7 : 13))), u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0);
  return {W: W, H: H, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: (-40) + ' ' + (-40) + ' ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf,
       ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'} :
       {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'}};
}


// engines_seed.js
var ENGINES = {};
// How many pixels one unit of the scene covers on this screen (the app says so before it makes an engine). The pictures an engine
// draws once and then moves about are made at least that fine: made coarser, they looked blurry on sharp and on big screens
var PXS = 2;
function setScale(s) { PXS = Math.max(1, Math.min(4, s || 2)); }
function hiK(k) { return Math.max(k || 1, PXS); }
function hash(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  // animation engines

function b1_cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
function b1_ss(x) { x = b1_cl(x); return x * x * (3 - 2 * x); }
// 0 before a, eases up to 1 by b, holds until c, eases down to 0 by d
function b1_env(u, a, b, c, d) { if (u <= a || u >= d) return 0; if (u < b) return b1_ss((u - a) / (b - a)); if (u <= c) return 1; return 1 - b1_ss((u - c) / (d - c)); }
function b1_glow(c, col, a) { var g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, rgba(col, a)); g.addColorStop(0.45, rgba(col, a * 0.45)); g.addColorStop(1, rgba(col, 0)); return g; }
function b1_dot(c, g, x, y, r) { c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }
// pixel density of a canvas the app hands us
function b1_dpr(c) { return c.getTransform ? c.getTransform().a : 1; }
// Crop a painted layer to the box around what's painted, as one image. (It used to be cut into T x T tiles,
// but drawing tiles side by side left faint square seams on some screens.)
function b1_scratch(w, h) { var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; }

// 1. Ocean Waves
ENGINES.ocean = function (A, v, dk) {
  var W = v.bw, H = v.bh, hz = A.hz, n = A.n, ph = !v.desk, k;
  var cl = dk ? ['#78C8D2', 0.08, '#00080E', 0.24, '#A6E2E6', 0.16, '#B4E6EA'] : ['#D6F6F4', 0.17, '#05505F', 0.15, '#E8FFFC', 0.3, '#FFFFFF'], aFoam = dk ? 0.42 : 0.88, aCrest = dk ? 0.22 : 0.5;
  var RATE = 0.2, cx = W * 0.5, K = 3, NL = 26, TTMAX = (n + 3.2) / n, WL0 = 22, WL1 = 22 + 90 * TTMAX, lv = null, dpr = 0, PM = null;
  function Aof(tt) { return 1 + tt * 5 + tt * tt * 9; } function wlOf(tt) { return 22 + tt * 90; } function yOf(tt) { return hz + (H - hz) * Math.pow(Math.max(0, tt), 1.5) + 2; }
  function spOf(tt) { return yOf(tt + 1 / n) - yOf(tt); }
  function levelTT(L) { return (WL0 * Math.pow(WL1 / WL0, L / (NL - 1)) - 22) / 90; }
  function paintLevel(L, vv, d) {
    var tt = levelTT(L), A = Aof(tt), wl = wlOf(tt), sp = spOf(tt), st = Math.max(1.5, Math.min(6, wl / 12));
    function strip(dd, top, bot, paint) { var Pd = Math.max(4, Math.round(4 * Math.PI * wl * dd)), P = Pd / dd, cv = b1_scratch(Pd, (bot - top) * dd), c = cv.getContext('2d'); c.setTransform(dd, 0, 0, dd, 0, -top * dd); c.lineCap = 'round'; c.lineJoin = 'round'; paint(c, ocean_swell(vv, A, P / (4 * Math.PI), sp, -20 - st, P + 20 + st, st, 0)); return {cv: cv, top: top, h: bot - top}; }
    var band = strip(Math.min(d, 1), Math.floor(-A * 3 - 3), Math.ceil(A * 1.8 + sp * 1.2 + 4), function (c, o) { c.fillStyle = cl[0]; c.globalAlpha = cl[1]; c.fill(new Path2D(o.lit)); c.fill(new Path2D(o.lit2)); c.fillStyle = cl[2]; c.globalAlpha = cl[3]; c.fill(new Path2D(o.low)); c.globalAlpha = cl[5]; c.strokeStyle = cl[4]; c.lineWidth = 0.7 + tt * 0.8; c.stroke(new Path2D(o.rip)); });
    var caps = strip(d, Math.floor(-A * 3 - 3), Math.ceil(A * 1.4 + 3), function (c, o) { c.strokeStyle = c.fillStyle = cl[6]; c.globalAlpha = aCrest; c.lineWidth = 0.7 + tt * 0.7; c.stroke(new Path2D(o.crest)); c.globalAlpha = aFoam; c.fill(new Path2D(o.foam)); });
    return {band: band, caps: caps, A: A};
  }
  function buildLevels(c, d) { dpr = d; lv = []; for (var vv = 0; vv < K; vv++) { lv.push([]); for (var L = 0; L < NL; L++) { var S = paintLevel(L, vv, d); S.band.pat = c.createPattern(S.band.cv, 'repeat-x'); S.caps.pat = c.createPattern(S.caps.cv, 'repeat-x'); lv[vv].push(S); } } }
  function levelPos(tt) { var p = Math.log(wlOf(tt) / WL0) / Math.log(WL1 / WL0) * (NL - 1); return Math.max(0, Math.min(NL - 1, p)); }
  function put(c, S, Q, a, wl, y0, bob, drift, ww, sway) { if (a <= 0.003) return;
    var per = 4 * Math.PI * wl, sy = ww / S.A * bob, yT = y0 + Q.top * sy, hh = Q.h * sy;
    PM.a = per / Q.cv.width; PM.b = 0; PM.c = 0; PM.d = hh / Q.cv.height; PM.e = cx - drift * wl + sway; PM.f = yT; if (Q.pat.setTransform) Q.pat.setTransform(PM);
    c.globalAlpha = a; c.fillStyle = Q.pat; c.fillRect(0, yT, W, hh); }
  function drawSwells(c, t) {
    var d = b1_dpr(c); if (!lv || Math.abs(d - dpr) > 0.01) buildLevels(c, d); if (!PM) PM = {a: 1, b: 0, c: 0, d: 1, e: 0, f: 0};
    var s = t * RATE, base = Math.floor(s), fr = s - base;
    for (var m = 1; m <= n + 2; m++) {
      var tt = (m + fr) / n, id = m - base, A = Aof(tt), y0 = yOf(tt); if (y0 - A * 3 > H + 4) continue;
      var vv = ((id % K) + K) % K, wl = wlOf(tt), pos = levelPos(tt), L0 = Math.min(NL - 2, Math.floor(pos)), f = pos - L0, Ln = f < 0.5 ? L0 : L0 + 1;
      var bob = 1 + 0.14 * Math.sin(t * 0.55 + id * 1.3), dr = t * 0.07 * (hash(vv * 13.1 + 3.1) < 0.5 ? 1 : -1) + id * 2.17, ra = m === 1 ? fr : 1,
        // each swell rocks side to side as it comes in: hardly at the horizon, wider the nearer it gets, a little after the one ahead of it
        sway = wl * (0.05 + (ph ? 0.36 : 0.6) * Math.pow(tt, 1.2)) * Math.sin(t * 0.62 + id * 0.8), S0 = lv[vv][L0], S1 = lv[vv][L0 + 1], Sn = lv[vv][Ln];
      put(c, S0, S0.band, ra * (1 - f), wl, y0, bob, dr, A, sway); put(c, S1, S1.band, ra * f, wl, y0, bob, dr, A, sway);
      put(c, Sn, Sn.caps, ra, wl, y0, bob, dr, A, sway);
    }
    c.globalAlpha = 1;
  }
  var boatP = ocean_BOAT.map(function (p) { return {p: new Path2D(p[2]), c: p[dk ? 1 : 0]}; }), buoyP = ocean_BUOY.map(function (p) { return {p: new Path2D(p[2]), c: p[dk ? 1 : 0], w: p[3]}; }), buoyF = new Path2D('M-22 8Q-12 3 -2 6T20 6Q26 9 14 11Q-8 14 -22 8Z'), bowF = new Path2D('M-22 8Q-10 5.4 2 7.4T24 6.8Q30 8.4 20 9.6Q0 12 -22 8Z');
  var boats = (A.boats || []).map(function (b, i) { return {x0: b.x, y: b.y, s: b.s, ph: hash(i + 1.3) * 6.28, refl: new Path2D(ocean_mirror(0, 8 * b.s, b.s))}; }).sort(function (a, b) { return a.y - b.y; });
  var cRefl = dk ? 'rgba(200,220,220,0.16)' : 'rgba(255,255,255,0.4)', gLamp = null, gRed = null;
  var birds = (A.birds || []).map(function (b, i) { return {x: b.x, y: b.y, ph: hash(i + 4.2) * 6.28}; });
  var fish = [], splashes = [], nextFish = 1.2, wh = null, wq = 0, gMist = null;
  var fishBody = new Path2D('M12 .4C9 -3.6 2 -5 -8 -.8L-13.6 -4.6Q-12 0 -13.6 4.8L-8 1.2C0 4.6 8 4.4 12 .4Z'), fishFin = new Path2D('M4 -3.2L-2.4 -6.6L-4 -2.6Z'), fishBelly = new Path2D('M11 1.2C6 2.2 -2 2.2 -8 .8C0 4.6 8 4.2 11 1.2Z'), fishEye = new Path2D(circ(7.6, -0.6, 0.9));
  var cFish = dk ? '#7FAEB8' : '#3F7F92', cBelly = dk ? '#D6EEEF' : '#D8F0F2', cSpray = dk ? 'rgba(215,240,242,' : 'rgba(255,255,255,';
  function spawnFish(t) { var q = 0.15 + Math.random() * 0.6, x = ph ? W * (0.12 + Math.random() * 0.76) : W * (0.42 + Math.random() * 0.52), y = ph ? H * (0.54 + q * 0.4) : hz + (H - hz) * q, L = (ph ? 9 : 10) + q * 16;
    var F = {x: x, y: y, L: L, dir: Math.random() < 0.5 ? -1 : 1, t0: t, D: 0.95 + q * 0.3, s: Math.random() * 9}; fish.push(F); splashes.push({x: x, y: y, t0: t, L: L, s: F.s}); }
  function whaleStart(t) { var L = ph ? 150 : 250; wh = {t0: t, x: ph ? W * 0.4 : W * (0.54 + Math.random() * 0.1), y: ph ? H * 0.72 : hz + (H - hz) * 0.46, L: L}; }
  // the whale's back, bent along a circle, so that turning it about the circle's middle rolls it over the surface: head first, then the fin, then the tail
  var RC = 0.62, BK = (function () { var o = [], i2 = [], fin = [], kn = [], i, s, an, q; for (i = 0; i <= 36; i++) { s = i / 36; an = -s / RC; q = 0.1 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + s * 0.9)), 0.8) * (1 - 0.55 * s) + (s < 0.12 ? -0.03 * (1 - s / 0.12) : 0); o.push([Math.sin(an) * (RC + q), -Math.cos(an) * (RC + q)]); i2.unshift([Math.sin(an) * (RC - 0.1 * (1 - s)), -Math.cos(an) * (RC - 0.1 * (1 - s))]); }
    [[-0.018, 0.009], [-0.032, -0.002], [-0.042, -0.018], [-0.044, -0.05], [-0.03, -0.086]].forEach(function (p, j) { an = -p[0] / RC; o.splice(0, 0, [Math.sin(an) * (RC + p[1]), -Math.cos(an) * (RC + p[1])]); });
    [[0.56, 0], [0.585, 0.022], [0.625, 0.058], [0.655, 0.062], [0.66, 0.036], [0.68, 0.012], [0.71, 0]].forEach(function (p) { an = -p[0] / RC; q = 0.1 * Math.pow(Math.sin(Math.PI * (0.12 + p[0] * 0.9)), 0.8) * (1 - 0.55 * p[0]); fin.push([Math.sin(an) * (RC + q + p[1]), -Math.cos(an) * (RC + q + p[1])]); }); function big(a) { return a.map(function (p) { return [p[0] * 100, p[1] * 100]; }); } return {body: new Path2D(poly(big(o.concat(i2)))), fin: new Path2D(q_smooth(big(fin)) + 'Z'), top: big(o)}; })();
  var cWhale = dk ? '#2F5560' : '#2E5B6B', cWhaleD = dk ? '#1E3E48' : '#20485A', cWhaleHi = dk ? 'rgba(200,234,238,0.4)' : 'rgba(160,212,220,0.6)';
  function water(c, x, y, w, a) { c.fillStyle = cSpray + a.toFixed(3) + ')'; c.beginPath(); c.moveTo(x - w, y + 1); c.quadraticCurveTo(x - w * 0.6, y - w * 0.035, x - w * 0.2, y); c.quadraticCurveTo(x + w * 0.2, y + w * 0.02, x + w * 0.5, y - w * 0.012); c.quadraticCurveTo(x + w * 0.8, y - w * 0.03, x + w * 1.05, y + 1); c.quadraticCurveTo(x + w * 0.4, y + w * 0.07, x, y + w * 0.05); c.quadraticCurveTo(x - w * 0.6, y + w * 0.07, x - w, y + 1); c.fill(); }
  function drawWhale(c, t) {
    var u = t - wh.t0, L = wh.L, wx = wh.x + u * L * 0.05, wy = wh.y, i, rl = b1_cl(u / 3.1), rise = b1_env(u, 0, 0.7, 2.5, 3.1);
    if (u < 0.3 && !wh.sp0) { wh.sp0 = 1; splashes.push({x: wx + L * 0.2, y: wy, t0: t, L: L * 0.2, s: 1}); }
    if (rise > 0.01) {
      var ro = -0.35 + rl * 1.75, cyy = wy + L * (RC - 0.035) + (1 - rise) * L * 0.14; water(c, wx - L * 0.04, wy, L * 0.4 * rise, 0.45 * rise);
      c.save(); c.beginPath(); c.rect(wx - L, wy - L, L * 2, L + 1.5); c.clip(); c.translate(wx, cyy); c.scale(L / 100, L / 100); c.rotate(ro); c.fillStyle = cWhaleD; c.fill(BK.fin); c.fillStyle = cWhale; c.fill(BK.body);
      c.save(); c.clip(BK.body); c.strokeStyle = cWhaleHi; c.lineWidth = 1.2; c.lineCap = 'round'; c.beginPath(); BK.top.forEach(function (p, j) { if (j < 9 || j > 35) return; var x = p[0] * 0.968, y = p[1] * 0.968; if (j === 9) c.moveTo(x, y); else c.lineTo(x, y); }); c.stroke(); c.strokeStyle = cWhaleD; c.lineWidth = 0.6; for (i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, (RC + 0.03 - i * 0.022) * 100, -Math.PI / 2 - 0.62, -Math.PI / 2 - 0.1); c.stroke(); } c.restore(); c.restore();
      water(c, wx - L * 0.02, wy + 2, L * 0.36 * rise, 0.82 * rise); }
    // its breath: a bushy double plume that leans and thins
    var bl = b1_env(u, 0.25, 0.75, 1.1, 2.5); if (bl > 0) { if (!gMist) gMist = b1_glow(c, dk ? '#D8EEF0' : '#FFFFFF', 0.62); var gx = wx + L * 0.12, gr = b1_ss((u - 0.25) / 0.9), hh = L * 0.44 * gr; for (i = 0; i < 9; i++) { var z = i / 8, sd = i % 2 ? 1 : -1; c.globalAlpha = bl * (0.95 - z * 0.45); b1_dot(c, gMist, gx + sd * L * 0.035 * z + (u - 0.6) * L * 0.05 * z, wy - L * 0.1 - hh * z, L * (0.035 + 0.085 * z) * (0.7 + 0.5 * gr)); } c.globalAlpha = 1; }
    if (bl > 0) { c.fillStyle = cSpray + '0.85)'; for (i = 0; i < 40; i++) { var e = 0.28 + i / 40 * 0.9, age = u - e; if (age <= 0 || age > 1.1) continue; var vx = (hash(i + 0.21) - 0.5) * L * 0.3 + L * 0.04, vy = L * (0.8 + hash(i + 0.57) * 0.34), px = wx + L * 0.12 + vx * age, py = wy - L * 0.1 - vy * age + 0.5 * L * 1.7 * age * age; if (py > wy) continue; c.globalAlpha = Math.pow(1 - age / 1.1, 0.8) * 0.8; c.beginPath(); c.arc(px, py, (0.7 + hash(i + 0.9)) * L / 190, 0, 7); c.fill(); } c.globalAlpha = 1; }
    var tf = b1_env(u, 2.9, 3.5, 4.0, 4.8);
    if (tf > 0) { var tx = wx - L * 0.1, th = L * 0.3, lift = th * 1.15 * (1 - tf);
      c.save(); c.beginPath(); c.rect(tx - L, wy - L * 2, L * 2, L * 2 + 1.5); c.clip(); c.translate(tx, wy + lift); c.rotate(-0.06 + (1 - tf) * 0.22 * (u > 3.8 ? 1 : -1)); c.scale(th, th);
      c.fillStyle = cWhale; c.beginPath(); c.moveTo(-0.3, 0.06); c.quadraticCurveTo(-0.11, -0.28, -0.065, -0.72); c.quadraticCurveTo(-0.3, -0.7, -0.52, -0.86); c.quadraticCurveTo(-0.7, -1.0, -0.86, -0.98); c.quadraticCurveTo(-0.7, -1.16, -0.44, -1.1); c.quadraticCurveTo(-0.16, -1.04, 0, -0.9); c.quadraticCurveTo(0.16, -1.04, 0.44, -1.1); c.quadraticCurveTo(0.7, -1.16, 0.86, -0.98); c.quadraticCurveTo(0.7, -1.0, 0.52, -0.86); c.quadraticCurveTo(0.3, -0.7, 0.065, -0.72); c.quadraticCurveTo(0.11, -0.28, 0.3, 0.06); c.closePath(); c.fill();
      c.fillStyle = dk ? 'rgba(190,220,226,0.24)' : 'rgba(206,228,232,0.36)'; c.beginPath(); c.moveTo(-0.12, -0.8); c.quadraticCurveTo(-0.34, -0.8, -0.56, -0.95); c.quadraticCurveTo(-0.62, -1.0, -0.7, -1.02); c.quadraticCurveTo(-0.5, -1.06, -0.36, -1.02); c.quadraticCurveTo(-0.18, -0.96, -0.12, -0.8); c.moveTo(0.12, -0.8); c.quadraticCurveTo(0.34, -0.8, 0.56, -0.95); c.quadraticCurveTo(0.62, -1.0, 0.7, -1.02); c.quadraticCurveTo(0.5, -1.06, 0.36, -1.02); c.quadraticCurveTo(0.18, -0.96, 0.12, -0.8); c.fill(); c.fillStyle = cWhaleD; c.beginPath(); c.moveTo(0.1, 0.06); c.quadraticCurveTo(0.04, -0.3, 0.012, -0.86); c.lineTo(0.065, -0.72); c.quadraticCurveTo(0.11, -0.28, 0.3, 0.06); c.fill(); c.restore();
      c.fillStyle = cSpray + '0.8)'; for (i = 0; i < 12; i++) { var da = u - 3.3 - hash(i + 3.3) * 0.9; if (da <= 0 || da > 0.6) continue; var sx = tx + (i % 2 ? 1 : -1) * th * (0.2 + hash(i) * 0.6), sy = wy - th * (1.0 - 0.1 * hash(i + 2)) * tf + da * da * 420; if (sy > wy) continue; c.beginPath(); c.ellipse(sx, sy, 0.9, 1.9, 0, 0, 7); c.fill(); }
      water(c, tx, wy + 1, L * (0.14 + (1 - tf) * 0.1), 0.85 * tf); if (u > 4.4 && !wh.sp1) { wh.sp1 = 1; splashes.push({x: tx, y: wy, t0: t, L: L * 0.16, s: 2}); } }
  }
  function drawSplash(c, S, t) { var a = t - S.t0, k = a / 1.1; if (k >= 1 || k < 0) return; var r = S.L * (0.4 + k * 1.3), i;
    c.strokeStyle = cSpray + (0.5 * (1 - k)) + ')'; c.lineCap = 'round'; c.lineWidth = 1.2; [[0.2, 1.3], [1.7, 2.9], [3.3, 4.4], [4.9, 6.0]].forEach(function (g) { c.beginPath(); c.ellipse(S.x, S.y + 2, r, r * 0.26, 0, g[0], g[1]); c.stroke(); });
    c.fillStyle = cSpray + (0.85 * (1 - k)) + ')';
    for (i = 0; i < 6; i++) { var vx = (hash(i + S.s) - 0.5) * S.L * 2.2, vy = S.L * (2.2 + hash(i + S.s + 0.5) * 1.6), py = S.y - (vy * a - 0.5 * S.L * 9 * a * a); if (py > S.y + 1) continue; c.beginPath(); c.arc(S.x + vx * a, py, 0.8 + S.L * 0.035 * (0.6 + hash(i)), 0, 7); c.fill(); }
  }
  function sliver(c, x, y, w, h) { c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - h, x + w, y); c.quadraticCurveTo(x, y + h, x - w, y); c.fill(); }
  var glints = []; for (k = 0; k < (ph ? 14 : 22); k++) { var q = hash(k + 0.13), gy = hz + 8 + q * (H - hz - 16); glints.push({x: A.sun[0] + (hash(k + 0.61) - 0.5) * (14 + q * (ph ? 110 : 190)), y: gy, w: 4 + q * 14, q: q, sp: 0.5 + hash(k + 0.33) * 0.7, ph: hash(k + 0.87) * 6.28}); }
  var beam = A.beam, gBeam = null, gFlare = null, gBoat = null, cGl = dk ? '#EBFAF5' : '#FFF8DC', aGl = dk ? 0.42 : 0.74;
  var glS = (A.glS || []).map(function (g, i) { return {x: g.x, y: g.y, w: g.w, q: g.q, ph: hash(i + 41) * 6.28, sp: 0.6 + hash(i + 43) * 0.9}; });
  var beamPath = beam ? new Path2D(poly([[0, -3], [-beam.L, -40], [-beam.L, 30], [0, 3]])) : null, buoy = A.buoy;
  var api = {
    step: function (dt, t, f) {
      nextFish -= dt * f.s; if (nextFish <= 0 && !wh) { nextFish = 3.5 + Math.random() * 4; spawnFish(t); }
      fish = fish.filter(function (F) { var u = (t - F.t0) / F.D; if (u >= 1 && !F.land) { F.land = 1; splashes.push({x: F.x + F.dir * F.L * 3.4, y: F.y, t0: t, L: F.L, s: F.s + 3}); } return u < 1; });
      splashes = splashes.filter(function (S) { return t - S.t0 < 1.2; });
      if (wh && t - wh.t0 > 5.2) { wh = null; if (wq > 0) { wq--; whaleStart(t); } }
    },
    draw: function (ca, cb, t, f) {
      var i;
      if (beam) { var th = t * 0.33 + 1.2, cs = Math.cos(th);
        if (!gBeam) { gBeam = ca.createLinearGradient(0, 0, -beam.L, 0); gBeam.addColorStop(0, 'rgba(255,235,180,0.34)'); gBeam.addColorStop(0.5, 'rgba(255,235,180,0.12)'); gBeam.addColorStop(1, 'rgba(255,235,180,0)'); gFlare = b1_glow(ca, '#FFE6AA', 0.5); }
        ca.save(); ca.translate(beam.x, beam.y); ca.scale(cs, 1); ca.fillStyle = gBeam; ca.fill(beamPath); ca.restore();
        var fl = Math.sin(th) > 0 ? Math.pow(1 - Math.abs(cs), 4) : 0; if (fl > 0.01) { ca.globalAlpha = fl; b1_dot(ca, gFlare, beam.x, beam.y, 46); ca.globalAlpha = 1; } }
      drawSwells(ca, t);
      // the light's track: slivers sway with the swell, stretch and shrink, and twinkle
      ca.fillStyle = cGl; for (i = 0; i < glS.length; i++) { var g = glS[i], sw = Math.sin(t * 0.5 * f.s + g.ph) * (2 + g.q * 24) + Math.sin(t * 1.3 * f.s + g.ph * 2) * (1.5 + g.q * 8), wk = 0.55 + 0.45 * Math.sin(t * g.sp * f.s + g.ph * 3), yb = Math.sin(t * 0.9 * f.s + g.x * 0.03 + g.ph) * (0.6 + g.q * 2.4);
        ca.globalAlpha = aGl * (0.3 + 0.7 * wk); sliver(ca, g.x + sw, g.y + yb, g.w * (0.5 + 0.7 * wk), 0.9 + g.q * 1.7); }
      for (i = 0; i < glints.length; i++) { var G = glints[i], a = Math.pow(Math.max(0, Math.sin(t * G.sp + G.ph)), 8); if (a < 0.03) continue; ca.globalAlpha = a; sliver(ca, G.x, G.y, G.w, 1.3 + G.q * 2.2); } ca.globalAlpha = 1;
      boats.forEach(function (b) { var x = b.x0 + Math.sin(t * 0.035 + b.ph) * 26 * b.s, y = b.y + Math.sin(t * 0.9 + b.ph) * 1.3 * b.s, rot = Math.sin(t * 0.7 + b.ph * 1.3) * 0.04;
        ca.save(); ca.translate(x, b.y); ca.fillStyle = cRefl; ca.fill(b.refl); ca.translate(0, y - b.y); ca.rotate(rot); ca.scale(b.s, b.s);
        if (dk) { if (!gLamp) gLamp = b1_glow(ca, '#FFE9B4', 0.6); b1_dot(ca, gLamp, 1.8, -59, 17); }
        boatP.forEach(function (p) { ca.fillStyle = p.c; ca.fill(p.p); }); if (dk) { ca.fillStyle = '#FFF2CC'; ca.beginPath(); ca.arc(1.8, -59, 1.5, 0, 7); ca.fill(); }
        ca.rotate(-rot); ca.fillStyle = cSpray + (dk ? '0.3)' : '0.75)'); ca.fill(bowF); ca.restore(); });
      if (birds.length) { ca.fillStyle = '#4A6670'; birds.forEach(function (b) { var x = b.x + Math.sin(t * 0.07 + b.ph) * 50, y = b.y + Math.sin(t * 0.19 + b.ph * 2) * 8, fp = Math.sin(t * 2.4 + b.ph * 3) * (0.55 + 0.45 * Math.sin(t * 0.4 + b.ph)); ca.fill(new Path2D(ocean_gull(x, y, 1.2, fp))); }); }
      if (buoy) { var by = buoy.y + Math.sin(t * 0.8) * 2.4, br = Math.sin(t * 0.6 + 1) * 0.09; ca.save(); ca.translate(buoy.x, by); ca.scale(buoy.s, buoy.s); ca.fillStyle = dk ? 'rgba(0,10,16,0.3)' : 'rgba(8,70,86,0.3)'; ca.beginPath(); ca.ellipse(3, 14, 19, 5, 0, 0, 7); ca.fill(); ca.rotate(br);
        if (dk) { if (!gRed) gRed = b1_glow(ca, '#FF8A6A', 0.75); ca.globalAlpha = 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(t * 1.4)), 3); b1_dot(ca, gRed, 0, -45, 26); ca.globalAlpha = 1; }
        buoyP.forEach(function (p) { if (p.w) { ca.strokeStyle = p.c; ca.lineWidth = p.w; ca.lineCap = 'round'; ca.stroke(p.p); } else { ca.fillStyle = p.c; ca.fill(p.p); } }); ca.rotate(-br); ca.fillStyle = cSpray + (dk ? '0.4)' : '0.88)'); ca.fill(buoyF); ca.restore(); }
      fish.forEach(function (F) { var u = (t - F.t0) / F.D; if (u <= 0 || u >= 1) return; var x = F.x + F.dir * u * F.L * 3.4, y = F.y - Math.sin(Math.PI * u) * F.L * 2.4, ang = Math.atan2(-Math.cos(Math.PI * u) * Math.PI * F.L * 2.4, F.dir * F.L * 3.4);
        ca.save(); ca.globalAlpha = b1_cl(u / 0.12) * b1_cl((1 - u) / 0.12); ca.translate(x, y); ca.rotate(ang); if (F.dir < 0) ca.scale(1, -1); ca.scale(F.L / 20, F.L / 20);
        ca.fillStyle = cFish; ca.fill(fishFin); ca.fill(fishBody); ca.fillStyle = cBelly; ca.fill(fishBelly); ca.fillStyle = dk ? '#20343A' : '#1E3A44'; ca.fill(fishEye); ca.restore(); });
      splashes.forEach(function (S) { drawSplash(ca, S, t); });
      if (wh) drawWhale(ca, t);
    },
    finish: function (t) { if (wh) wq = Math.min(wq + 1, 2); else whaleStart(t); fish = []; }
  };
  return api;
};

// 2. Summer (top-down beach)
function setAnim(a) { ANIM = a; }
// buildScene at any size
// ---- founder themes: made by scripts/founder-scenes.js from pack-src/founder-scenes (don't edit by hand) ----
function buildSceneAt(theme, dk, bw, bh, desk) {
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var s = SCENES[theme](bw, bh, dk, SR(seed + (desk ? 7 : 13)));
  var u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0), sh = dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', ln = dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)';
  return {W: bw, H: bh, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: '-40 -40 ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf, ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'} :
      {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'}};
}
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, setScale: setScale, UIC: UIC};
})(),
(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function circ(x, y, r) { return 'M' + PT(x - r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + 2 * n1(r) + ' 0 a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + -2 * n1(r) + ' 0 '; }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + 2 * n1(rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + -2 * n1(rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function rotp(pts, cx, cy, ang) { var a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(function (p) { return [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]; }); }
function leaf(x, y, len, w, ang) { var pts = [], i; for (i = 0; i <= 12; i++) { var t = i / 12; pts.push([t * len, w * Math.sin(Math.PI * t) * (1 - 0.35 * t)]); } for (i = 11; i > 0; i--) { var u = i / 12; pts.push([u * len, -w * 0.7 * Math.sin(Math.PI * u) * (1 - 0.35 * u)]); } return poly(rotp(pts, x, y, ang)); }
// the same leaf, wound the same way as b7_blades' blades, so a leaf and grass in one path add up instead of cutting holes in each other
function rect(x, y, w, h) { return 'M' + PT(x, y) + ' h' + n1(w) + ' v' + n1(h) + ' h' + n1(-w) + ' Z '; }
function rrect(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); return 'M' + PT(x + r, y) + ' h' + n1(w - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(r) + ' v' + n1(h - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(r) + ' h' + n1(-(w - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(-r) + ' v' + n1(-(h - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(-r) + ' Z '; }
function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) { var a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16); var r = Math.round(lerp(a >> 16, b >> 16, t)), g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t)), bl = Math.round(lerp(a & 255, b & 255, t)); return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1); }
// Even, jittered spread over an area
function spread(x0, y0, w, h, cw, ch, rnd, jit) { var nx = Math.max(1, Math.round(w / cw)), ny = Math.max(1, Math.round(h / ch)), gx = w / nx, gy = h / ny, out = []; for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var sh = (j % 2) ? gx * 0.25 : -gx * 0.25; out.push({x: x0 + (i + 0.5) * gx + sh * 0.6 + (rnd() - 0.5) * gx * jit, y: y0 + (j + 0.5) * gy + (rnd() - 0.5) * gy * jit, r: rnd(), q: rnd(), k: rnd(), i: i, j: j}); } return out; }
function ridge(W, base, waves, step, sharp) { var pts = []; for (var x = -60; x <= W + 60; x += step) { var y = base; for (var k = 0; k < waves.length; k++) { var w = waves[k], v = Math.sin(x / w[1] + w[2]); y += sharp ? w[0] * Math.abs(v) : w[0] * v; } pts.push([x, y]); } return pts; }
function below(pts, bottom) { return poly(pts.concat([[pts[pts.length - 1][0], bottom], [pts[0][0], bottom]])); }
function E() { return {d: '', c: 'none'}; }
function S() { return {d: '', c: 'none', w: 1}; }
// Fills a..h, then the extra fills i..p (drawn after h, before the strokes), then strokes s and t
function Lay(blur) { return {blur: blur, a: E(), b: E(), c: E(), d: E(), e: E(), f: E(), g: E(), h: E(), i: E(), j: E(), k: E(), l: E(), m: E(), n: E(), o: E(), p: E(), s: S(), t: S()}; }
function add(L, k, d, c) { L[k].d += d; if (c) L[k].c = c; }
var ANIM = null;
var SCENES = {};

// ---- quality kit (q_): drawing helpers for redrawn scenes. A layer's raw markup is drawn after its a..p, s and t slots, in the order it is added, with as many fills as needed ----
var q_base = 'q' + (typeof self !== 'undefined' ? (self.SBqn = (self.SBqn || 0) + 1).toString(36) : '') + 'z', q_num = 0;
function q_id() { return q_base + (++q_num); }
function q_p(L, d, c, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="' + c + '"' + (x ? ' ' + x : '') + '/>'; }
function q_k(L, d, c, w, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (x ? ' ' + x : '') + '/>'; }
// what a layer holds so far, as markup (its slots, then its raw markup), leaving it empty
function q_g(L, attrs, fn) { L.raw = (L.raw || '') + '<g ' + attrs + '>'; fn(); L.raw += '</g>'; }
function q_stops(st) { return st.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join(''); }
// a gradient in scene units: returns the fill to pass to q_p (or to add, for a slot of the same layer). stops: [[0, '#hex', opacity], ...]
function q_lin(L, x1, y1, x2, y2, st) { var i = q_id(); L.raw = (L.raw || '') + '<linearGradient id="' + i + '" gradientUnits="userSpaceOnUse" x1="' + n1(x1) + '" y1="' + n1(y1) + '" x2="' + n1(x2) + '" y2="' + n1(y2) + '">' + q_stops(st) + '</linearGradient>'; return 'url(#' + i + ')'; }
function q_rad(L, x, y, r, st, ky) { var i = q_id(); L.raw = (L.raw || '') + '<radialGradient id="' + i + '" gradientUnits="userSpaceOnUse" cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + n1(r) + '"' + (ky ? ' gradientTransform="translate(0 ' + n1(y * (1 - ky)) + ') scale(1 ' + ky + ')"' : '') + '>' + q_stops(st) + '</radialGradient>'; return 'url(#' + i + ')'; }
// a soft light with no edge (use it in place of a blurred disc). ky flattens it (light on the ground)
function q_glow(L, x, y, r, c, a, ky) { q_p(L, ell(x, y, r, r * (ky || 1)), q_rad(L, x, y, r, [[0, c, a], [0.18, c, a * 0.72], [0.4, c, a * 0.36], [0.68, c, a * 0.1], [1, c, 0]], ky)); }
// the sun or the moon in the sky's own background: a sharp disc (c: 'r,g,b', or '' for none) of radius r in a glow (g: 'r,g,b', a: how strong) that fades to nothing at R
function q_clip(L, d, fn) { var i = q_id(); L.raw = (L.raw || '') + '<clipPath id="' + i + '"><path d="' + d + '"/></clipPath>'; q_g(L, 'clip-path="url(#' + i + ')"', fn); }
// a smooth curve through points (closed or open), as path data
function q_blob(x, y, rx, ry, rnd, n) { n = n || Math.max(7, Math.round((rx + ry) / 5)); var p = [], a = rnd() * 6.28, i; for (i = 0; i < n; i++) { a += Math.PI * 2 / n * (0.7 + rnd() * 0.6); var k = 0.86 + rnd() * 0.24; p.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
  p.sort(function (s, t) { return Math.atan2((s[1] - y) / ry, (s[0] - x) / rx) - Math.atan2((t[1] - y) / ry, (t[0] - x) / rx); });
  var d = 'M' + PT(p[0][0], p[0][1]); for (i = 0; i < n; i++) { var q = p[(i + 1) % n], o = p[i], l = Math.hypot(q[0] - o[0], q[1] - o[1]), r = n1(l * (0.52 + rnd() * 0.14)); d += 'A' + r + ' ' + r + ' 0 0 1 ' + PT(q[0], q[1]); } return d + 'Z '; }
// a broadleaf tree standing on (x, y), h tall. o: {trunk, trunkL, dark, mid, light, w (crown width / h), lean}. Light comes from the left unless o.sun = 1
function sunset_at(x, y, deg, s, sq) { var a = deg * Math.PI / 180, c = Math.cos(a) * s, n = Math.sin(a) * s; sq = sq || 1; return function (d) { return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, function (m, p, q) { return PT(x + p * c - q * n, y + (p * n + q * c) * sq); }); }; }
function sunset_sm(p) { var n = p.length, d = 'M' + PT((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2); for (var i = 0; i < n; i++) { var q = p[(i + 1) % n]; d += 'Q' + PT(p[i][0], p[i][1]) + ' ' + PT((p[i][0] + q[0]) / 2, (p[i][1] + q[1]) / 2); } return d + 'Z'; }
function sunset_lens(x, y, l, h) { return 'M' + PT(x - l, y) + 'Q' + PT(x - l * 0.2, y - h) + ' ' + PT(x + l, y) + 'Q' + PT(x + l * 0.1, y + h) + ' ' + PT(x - l, y) + 'Z'; }
// a long evening cloud: soft bumps on top, a flat torn underside that catches the low sun
function sunset_cloud(L, x, y, w, h, rnd, c) { var n = 24, T = [], B = [], M = [], i, k1 = rnd() * 6, k2 = rnd() * 6; for (i = 0; i <= n; i++) { var u = i / n, e = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u))), 0.75), t = h * e * (0.62 + 0.2 * Math.sin(u * 10 + k1) + 0.14 * Math.sin(u * 27 + k2) + 0.12 * Math.sin(u * 47 + k1)), b = h * 0.16 * e * (1 + 0.8 * Math.sin(u * 17 + k2)); T.push([x + (u - 0.5) * w, y - t]); B.unshift([x + (u - 0.5) * w * 0.97, y + b]); M.push([x + (u - 0.5) * w * 0.98, y - t * 0.42 - b * 0.3]); } q_p(L, sunset_sm(T.concat(B)), c[0]); q_p(L, sunset_sm(M.concat(B)), c[1]); var U = M.map(function (p, i) { var b = B[n - i]; return [p[0], b[1] - (b[1] - p[1]) * (0.3 + 0.2 * Math.sin(i * 1.3 + k1))]; }); q_p(L, sunset_sm(U.concat(B)), mix(c[1], c[2], 0.55)); var lo = '', hi = ''; for (i = 0; i < 6; i++) { var px = x + (rnd() - 0.5) * w * 0.8, l = w * (0.06 + rnd() * 0.13); lo += sunset_lens(px, y + h * (0.06 + rnd() * 0.12), l, 1.4 + rnd() * 1.6); } for (i = 0; i < 4; i++) { var sd = rnd() < 0.5 ? -1 : 1; hi += sunset_lens(x + sd * w * (0.42 + rnd() * 0.2), y + (rnd() - 0.6) * h * 0.9, w * (0.05 + rnd() * 0.09), 1.2 + rnd() * 1.8); } q_p(L, lo, c[2]); q_p(L, hi, c[1]); }
// one palm leaf: a drooping rib with narrow blades hanging from both sides. gives far blades, near blades, rib
function sunset_frond(x, y, len, deg, dr, seed) { var r = SR(seed), a = deg * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), A = '', B = '', A2 = '', B2 = '', R = [[], []], i, n = 20; function P(u) { return [x + dx * len * u, y + dy * len * u + dr * len * u * u, dx, dy + 2 * dr * u]; }
  for (i = 0; i <= 8; i++) { var p = P(i / 8), l = Math.hypot(p[2], p[3]), w = 2 * (1 - i / 8) + 0.5; R[0].push([p[0] - p[3] / l * w, p[1] + p[2] / l * w]); R[1].unshift([p[0] + p[3] / l * w, p[1] - p[2] / l * w]); }
  for (i = 0; i < n; i++) for (var sd = -1; sd <= 1; sd += 2) { var u = 0.1 + (i + 0.5 * (sd > 0) + r() * 0.35) / n * 0.89, q = P(u), m = Math.hypot(q[2], q[3]), tx = q[2] / m, ty = q[3] / m, L = len * 0.4 * Math.pow(Math.sin(Math.PI * (0.13 + u * 0.8)), 0.7) * (0.86 + r() * 0.24), ax = tx * 0.72 - sd * ty * 0.7, ay = ty * 0.72 + sd * tx * 0.7, g = 0.32 + r() * 0.16, al = Math.hypot(ax, ay + g); var ex = q[0] + ax / al * L, ey = q[1] + (ay + g) / al * L + L * 0.1, cx = q[0] + ax * L * 0.52, cy = q[1] + ay * L * 0.52, wv = len * 0.022 * (1.1 - u * 0.5), nx = -ay * wv, ny = ax * wv; var d = 'M' + PT(q[0] - tx * wv * 0.6, q[1] - ty * wv * 0.6) + 'Q' + PT(cx + nx, cy + ny) + ' ' + PT(ex, ey) + 'Q' + PT(cx - nx, cy - ny) + ' ' + PT(q[0] + tx * wv * 0.6, q[1] + ty * wv * 0.6) + 'Z'; var far = sd * (dx < 0 ? -1 : 1) < 0; if (i % 2) { if (far) A += d; else B += d; } else if (far) A2 += d; else B2 += d; }
  return {a: A, a2: A2, b: B, b2: B2, rib: poly(R[0].concat(R[1]))}; }
function sunset_grass(G, x, y, h, n, rnd, c, ln) { var D = ['', '', ''], i; for (i = 0; i < n; i++) { var bx = x + (rnd() - 0.5) * h * 0.7, l = h * (0.5 + rnd() * 0.6), s = (bx - x) / h * 1.5 + (ln || 0) + (rnd() - 0.5) * 0.7, w = 1 + h * 0.018; D[i % 3] += 'M' + PT(bx - w, y + 1.5) + 'Q' + PT(bx + s * l * 0.16 - w * 0.4, y - l * 0.62) + ' ' + PT(bx + s * l * 0.62, y - l) + 'Q' + PT(bx + s * l * 0.16 + w, y - l * 0.56) + ' ' + PT(bx + w, y + 1.5) + 'Z'; } D.forEach(function (d, i) { q_p(G, d, c[i]); }); }
// ---- shells, lying on the sand. k: 0 scallop, 1 whelk, 2 cockle, 3 starfish, 4 sand dollar
function sunset_shell(G, x, y, r, k, deg, c, dk, rnd) { var M = sunset_at(x, y, deg, r / 100, k > 2 ? 0.8 : 1), i, d = '', e = '', C = function (h, n) { return dk ? mix(h, '#3A1840', n == null ? 0.42 : n) : h; }, lc = C(mix(c, '#7A2E4A', 0.42)), hi = C(mix(c, '#FFF4DC', 0.6), 0.3);
  if (k === 0) { d = 'M-22 40L-62 -2'; for (i = 0; i < 9; i++) { var a0 = (-164 + i * 16.4) / 57.3, a1 = (-164 + (i + 0.5) * 16.4) / 57.3, a2 = (-164 + (i + 1) * 16.4) / 57.3; if (!i) d += 'L' + PT(Math.cos(a0) * 80, 34 + Math.sin(a0) * 80); d += 'Q' + PT(Math.cos(a1) * 90, 34 + Math.sin(a1) * 90) + ' ' + PT(Math.cos(a2) * 80, 34 + Math.sin(a2) * 80); if (i) e += 'M' + PT(Math.cos(a0) * 12, 38 + Math.sin(a0) * 12) + 'L' + PT(Math.cos(a0) * 76, 34 + Math.sin(a0) * 76); } d += 'L22 40Z'; q_p(G, M('M-28 26Q0 20 28 26L23 50Q0 55 -23 50Z'), C(mix(c, '#7A2E4A', 0.2))); q_p(G, M(d), C(c)); q_p(G, M('M-20 30Q0 -16 20 30Q12 44 0 44Q-12 44 -20 30Z'), hi, 'opacity="0.75"'); var b = ''; [40, 58, 70].forEach(function (q) { b += 'M' + PT(Math.cos(-2.8) * q, 34 + Math.sin(-2.8) * q); for (var j = 1; j <= 6; j++) b += 'L' + PT(Math.cos(-2.8 + j * 0.41) * q, 34 + Math.sin(-2.8 + j * 0.41) * q); }); q_k(G, M(b), lc, n1(r * 0.07), 'opacity="0.35"'); q_k(G, M(e), lc, n1(Math.max(0.9, r * 0.05)), 'opacity="0.75"'); }
  else if (k === 1) { q_p(G, M('M-94 8Q-66 -16 -44 -24Q-18 -48 16 -46Q54 -42 68 -14Q86 4 106 12Q82 24 52 27Q18 40 -14 31Q-40 26 -54 16Q-76 17 -94 8Z'), C(c)); q_p(G, M('M-94 8Q-66 -16 -44 -24Q-18 -48 16 -46Q46 -43 60 -24Q20 -34 -10 -16Q-44 -6 -94 8Z'), hi, 'opacity="0.8"'); q_p(G, M('M14 0Q46 -14 62 2Q84 9 104 12Q74 25 44 22Q20 16 14 0Z'), C('#D9707C')); q_p(G, M('M22 3Q46 -5 58 6Q74 11 90 13Q68 19 46 17Q28 13 22 3Z'), C('#9C3F5C')); q_k(G, M('M-76 -3Q-70 6 -72 14M-60 -14Q-50 2 -54 16M-42 -26Q-28 -2 -34 25M-18 -40Q2 -10 -8 31M14 -46Q28 -30 28 -10'), lc, n1(Math.max(0.9, r * 0.055)), 'opacity="0.7"'); q_k(G, M('M-2 -36Q14 -40 34 -34M-32 -20Q-24 -26 -18 -28'), hi, n1(r * 0.05)); }
  else if (k === 2) { q_p(G, M('M-58 28Q-68 -26 -14 -44Q46 -46 60 8Q62 28 40 33Q-6 40 -58 28Z'), C(c)); q_p(G, M('M-50 20Q-54 -18 -12 -34Q14 -36 30 -24Q-16 -20 -50 20Z'), hi, 'opacity="0.8"'); q_k(G, M('M-52 14Q-46 -16 -6 -30Q38 -30 54 10M-44 22Q-34 -4 -2 -16Q32 -16 46 18M-34 27Q-22 8 0 0Q24 0 34 26'), lc, n1(Math.max(0.9, r * 0.05)), 'opacity="0.55"'); }
  else if (k === 3) { var p = [], f = '', o = 0.8 + rnd() * 0.3; for (i = 0; i < 5; i++) { var A = (i * 72 - 90) / 57.3, l = 92 + rnd() * 16, bn = (rnd() - 0.5) * 0.24, V = function (an, q) { p.push([Math.cos(an) * q, Math.sin(an) * q]); }; V(A - 0.56, 34); V(A - 0.2 + bn * 0.5, 62); V(A - 0.09 + bn, l); V(A + 0.09 + bn, l); V(A + 0.2 + bn * 0.5, 62); f += 'M0 0L' + PT(Math.cos(A + bn * 0.7) * 76, Math.sin(A + bn * 0.7) * 76); for (var q = 0.2; q < 0.95; q += 0.15) for (var s = -1; s <= 1; s += 1) if (s || q > 0.3) e += 'M' + PT(Math.cos(A + bn * q) * 96 * q - Math.sin(A) * s * 15 * (1 - q * 0.8), Math.sin(A + bn * q) * 96 * q + Math.cos(A) * s * 15 * (1 - q * 0.8)) + 'L' + PT(Math.cos(A + bn * q) * 96 * q - Math.sin(A) * s * 15 * (1 - q * 0.8) + 0.2, Math.sin(A + bn * q) * 96 * q + Math.cos(A) * s * 15 * (1 - q * 0.8)); } d = M(sunset_sm(p)); q_p(G, d, C(c)); q_k(G, M(f), C(mix(c, '#FFD9A0', 0.4), 0.34), n1(r * 0.17), 'opacity="0.7"'); q_k(G, M(e), C(mix(c, '#FFF0D0', 0.62), 0.3), n1(Math.max(1, r * 0.055))); }
  else { q_p(G, M('M-62 0Q-60 -46 0 -48Q60 -46 62 0Q60 46 0 48Q-60 46 -62 0Z'), C(mix(c, '#7A2E4A', 0.3))); q_p(G, M('M-61 -5Q-58 -48 0 -50Q58 -48 61 -5Q58 38 0 40Q-58 38 -61 -5Z'), C(c)); for (i = 0; i < 5; i++) { var z = (i * 72 - 90) / 57.3; d += 'M' + PT(Math.cos(z) * 7, -5 + Math.sin(z) * 6) + 'Q' + PT(Math.cos(z - 0.5) * 30, -5 + Math.sin(z - 0.5) * 24) + ' ' + PT(Math.cos(z) * 40, -5 + Math.sin(z) * 32) + 'Q' + PT(Math.cos(z + 0.5) * 30, -5 + Math.sin(z + 0.5) * 24) + ' ' + PT(Math.cos(z) * 7, -5 + Math.sin(z) * 6) + 'Z'; } q_k(G, M(d), lc, n1(Math.max(0.8, r * 0.045)), 'opacity="0.6"'); } }
// a shore crab seen from the front, about 100 wide. w: step of the legs, up: how far the claws are raised, ck: claws opening. gives [path, colour, line width or 0]
function sunset_crab(w, up, ck, dk) { var O = [], C = function (h) { return dk ? mix(h, '#3A1840', 0.36) : h; }, r1 = '', r2 = '', i, s; for (i = 3; i >= 0; i--) for (s = -1; s <= 1; s += 2) { var ph = Math.sin(w + i * 1.7 + (s > 0 ? 3.14 : 0)), lf = w ? Math.max(0, ph) * 5 : 0, sw = w ? Math.cos(w + i * 1.7 + (s > 0 ? 3.14 : 0)) * 3 : 0, kx = s * (33 + i * 4.4) + sw * 0.5, ky = -9 + i * 5 - lf, fx = s * (41 + i * 5) + sw, fy = 13 + i * 3.4 - lf * 0.8; r1 += 'M' + PT(s * 18, -3 + i * 3) + 'L' + PT(kx, ky); r2 += 'M' + PT(kx, ky) + 'Q' + PT(kx + s * 6, ky + 7) + ' ' + PT(fx, fy); } O.push([r1, C('#B8412E'), 5], [r2, C('#C95138'), 3.2]);
  function claw(s, big) { var ex = s * (37 + up * 1), ey = -8 - up * 18, a = s * (0.5 - up * 0.36), k = big, co = Math.cos(a), si = Math.sin(a), T = function (d) { return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, function (m, p, q) { p = p * k * s; q = q * k; return PT(ex + p * co - q * si, ey + p * si + q * co); }); }; O.push(['M' + PT(s * 19, -4) + 'Q' + PT(s * 31, -1 - up * 4) + ' ' + PT(ex, ey), C('#B8412E'), 7]); O.push([T('M-7 2C-12 -8 -10 -22 -1 -30C0 -23 1 -18 3 -14L9 -6C8 4 -2 8 -7 2Z'), C('#E2603F'), 0]); var o = 8 - ck * 3; O.push([T('M4 -12C6 -20 ' + n1(o + 3) + ' -25 ' + n1(o + 8) + ' -25C' + n1(o + 10) + ' -16 14 -8 8 -4Z'), C('#CF5136'), 0]); O.push([T('M-6 -6C-8 -14 -6 -20 -3 -24'), C('#F0835F'), 1.5]); O.push([T('M-3 -26L-1 -30L-0.6 -25ZM' + n1(o + 6) + ' -23.6L' + n1(o + 8) + ' -25L' + n1(o + 8.6) + ' -21Z'), C('#5A2030'), 0]); }
  claw(-1, 1.06); claw(1, 0.84);
  O.push(['M-7 -15L-8.4 -23M7 -15L8.4 -23', C('#B8412E'), 2.6]); O.push(['M-27 -4L-31 -9L-25 -12C-19 -18 -9 -20 0 -20C9 -20 19 -18 25 -12L31 -9L27 -4C25 8 13 15 0 15C-13 15 -25 8 -27 -4Z', C('#DD5539'), 0]); O.push(['M-25 0C-14 3 14 3 25 0C22 10 12 15 0 15C-12 15 -22 10 -25 0Z', C('#C2482F'), 0]); O.push(['M-22 -11C-14 -17 -8 -18.4 0 -18.4C8 -18.4 14 -17 20 -12.4C10 -15 -8 -15.4 -22 -11Z', C('#EE7E5B'), 0]); O.push(['M-10 -8Q-6 -4 -7 0M10 -8Q6 -4 7 0M-13 -13Q-9 -10 -10 -8M13 -13Q9 -10 10 -8', C('#B8412E'), 1.3]); O.push(['M-15 -9L-14.8 -9M15 -9L14.8 -9M-18 -4L-17.8 -4M18 -5L17.8 -5M0 -5L0.2 -5M-12 -13L-11.8 -13M13 -13L12.8 -13', C('#FFC09A'), 1.8]); O.push(['M-6 4L-5 12M6 4L5 12M0 5L0 13M-17 4L-14 9M17 4L14 9', C('#9E3627'), 1]); O.push(['M-8.6 -24.4L-8.4 -24.4M8.6 -24.4L8.4 -24.4', '#1E1018', 4.6]); return O; }
function sunset_gull(x, y, s, f) { function p(a, b) { return PT(x + a * s, y + b * s); } return 'M' + p(-10, -2 + f * 3.4) + 'Q' + p(-6, -5.6 + f * 1.6) + ' ' + p(-1, -0.6) + 'Q' + p(0.4, -1.3) + ' ' + p(1, -0.6) + 'Q' + p(6, -5.6 + f * 1.6) + ' ' + p(10, -2 + f * 3.4) + 'Q' + p(5.6, -3.5 + f * 1.4) + ' ' + p(1.5, 1) + 'Q' + p(0, 1.9) + ' ' + p(-1.5, 1) + 'Q' + p(-5.6, -3.5 + f * 1.4) + ' ' + p(-10, -2 + f * 3.4) + 'Z'; }
var sunset_FR = [[262, 0.9, 0.24], [296, 0.92, 0.3], [228, 0.94, 0.34], [328, 0.98, 0.42], [202, 1, 0.46], [350, 0.96, 0.62], [184, 0.94, 0.66], [276, 0.72, 0.6], [14, 0.8, 0.84], [168, 0.78, 0.9], [240, 0.7, 0.78], [312, 0.74, 0.84]];
function sunset_pal(dk) { return dk ? [['#33203E', '#3C2546', '#44294C', '#4F3052', '#62395A'], ['#281736', '#2E1B3B', '#342040', '#3D2648', '#4E2D4E']] : [['#5F7E46', '#6E8C4C', '#7F9A52', '#8CA558', '#AAB062'], ['#42643D', '#4D7043', '#587B47', '#66894E', '#7D9655']]; }
// a rowing boat pulled up on the sand, bow to the left; about 200 long
function sunset_boat(G, x, y, s, dk, SH) { var M = sunset_at(x, y, -3, s), lip = M('M-79 5Q-40 13 0 14Q50 15 92 5Q100 9 90 12.6Q40 19 -10 18Q-60 17 -84 10Q-86 6 -79 5Z'), C = function (h, n) { return dk ? mix(h, '#2A1236', n == null ? 0.56 : n) : h; };
  q_p(G, M('M-80 6L92 4Q104 16 78 27Q10 36 -66 32Q-124 28 -116 16Z'), SH, 'opacity="0.36"'); q_p(G, M('M-104 -44Q-60 -36 -8 -35Q56 -34 100 -43L98 -30Q40 -16 -10 -17Q-64 -20 -104 -44Z'), C('#6A4436')); q_p(G, M('M-104 -44Q-60 -36 -8 -35Q56 -34 100 -43L99 -36Q50 -28 -8 -29Q-58 -30 -104 -44Z'), C('#9A6A4C')); q_k(G, M('M-104 -44Q-60 -36 -8 -35Q56 -34 100 -43'), C('#E9C79C'), n1(2.6 * s)); q_k(G, M('M-62 -37L-60 -26M-34 -35L-33 -22M34 -34L34 -20M66 -37L66 -24'), C('#523228'), n1(1.8 * s)); q_p(G, M('M-48 -33L-30 -33L-16 -19L-40 -22ZM20 -32L40 -33L52 -20L26 -18Z'), C('#C79468')); q_k(G, M('M-40 -22L-16 -19M26 -18L52 -20'), C('#7C503A'), n1(2.4 * s));
  q_k(G, M('M-70 -28L84 -40'), C('#D8AE7C'), n1(3.4 * s)); q_p(G, M('M80 -43L112 -50Q120 -48 119 -43Q117 -38 110 -39L82 -37Z'), C('#D8AE7C')); q_k(G, M('M84 -40L112 -45'), C('#F3D6A6'), n1(1.2 * s));
  q_p(G, M('M-104 -44Q-64 -20 -10 -17Q40 -16 98 -30Q100 -14 90 6Q60 15 -4 15Q-56 14 -76 4Q-94 -14 -104 -44Z'), C('#5C8C9C')); q_p(G, M('M-104 -44Q-64 -20 -10 -17Q40 -16 98 -30L98.6 -22Q40 -8 -10 -9Q-66 -12 -100 -34Z'), C('#F4E3C8')); q_p(G, M('M-82 -4Q-50 6 -4 6Q56 6 95 -6L90 6Q60 15 -4 15Q-56 14 -76 4Z'), C('#B4534A')); q_k(G, M('M-92 -20Q-60 -2 -8 0Q50 0 97 -14M-82 -5Q-50 5 -4 6Q56 6 95 -6'), C('#3E6A7C'), n1(1.3 * s)); q_k(G, M('M-60 -7L-59 -2M-24 -1L-24 4M20 0L20 5M58 -4L58 1M-46 -13L-45 -7M4 -8L4 -2M44 -10L44 -4M76 -15L76 -9'), C('#3E6A7C'), n1(1.1 * s)); q_k(G, M('M-104 -44Q-64 -20 -10 -17Q40 -16 98 -30'), C('#A8714C'), n1(4.4 * s)); q_k(G, M('M-104 -45.4Q-64 -21.4 -10 -18.4Q40 -17.4 98 -31.4'), C('#FFE0AE'), n1(1.4 * s)); q_p(G, M('M-108 -48Q-103 -50 -100 -45Q-91 -14 -73 5L-79 7Q-98 -14 -108 -48Z'), C('#A8714C')); q_p(G, M('M88 -36Q104 -46 101 -28Q102 -12 92 8L88 6Q97 -12 95 -29Z'), C('#8A5A42'));
  q_k(G, M('M-100 -38Q-116 -14 -132 4Q-140 12 -150 8Q-158 4 -152 -1Q-146 -4 -142 3'), C('#B48A5C'), n1(2 * s)); q_p(G, lip, dk ? '#54304F' : '#EFC79C'); q_p(G, lip, SH, 'opacity="0.36"'); }
SCENES.sunset = function (W, H, dk, rnd) {
  var ph = H > W, hz = H * (ph ? 0.5 : 0.45), shore = H * 0.64, far = Lay(0), refl = Lay(0), mid = Lay(0), near = Lay(0), p1 = Math.round(hz / H * 100), i, j, k, x, y;
  var sky = dk ? 'linear-gradient(180deg,#1A0F30 0%,#38194A ' + Math.round(p1 * 0.42) + '%,#7C3562 ' + Math.round(p1 * 0.74) + '%,#D2625E ' + Math.round(p1 * 0.93) + '%,#EE8A62 ' + p1 + '%,#1E1020 100%)' : 'linear-gradient(180deg,#EF9FAE 0%,#F9B8AA ' + Math.round(p1 * 0.42) + '%,#FFD0A2 ' + Math.round(p1 * 0.78) + '%,#FFE6B0 ' + p1 + '%,#FFF3EC 100%)';
  var sea = dk ? 'linear-gradient(180deg,#B25A68 0%,#74386A 14%,#4A2356 34%,#2E1840 100%)' : 'linear-gradient(180deg,#FBCB9E 0%,#EFA392 14%,#DB858E 34%,#A9628A 100%)';
  var sx = W * (ph ? 0.64 : 0.7), sr = ph ? 40 : 56, SH = dk ? '#1E0A26' : '#A06656', up = 'M-60 -10H' + (W + 60) + 'V' + n1(hz) + 'H-60Z';
  // ---- sky: warm light around the sun, evening clouds, at night stars and a thin moon turned to where the sun went down
  q_clip(far, up, function () { q_glow(far, sx, hz, W * (ph ? 1.15 : 0.62), dk ? '#FF9A5E' : '#FFF0B4', dk ? 0.62 : 0.9, ph ? 0.62 : 0.56); q_glow(far, sx, hz - (dk ? 0 : sr * 0.3), sr * (dk ? 3.4 : 4.4), dk ? '#FFC07A' : '#FFFCE4', dk ? 0.5 : 0.95, dk ? 0.5 : 0.9); });
  if (dk) { var s1 = '', s2 = ''; for (i = 0; i < (ph ? 90 : 170); i++) { x = rnd() * W; y = Math.pow(rnd(), 1.4) * hz * 0.74; if (rnd() < 0.78) s1 += 'M' + PT(x, y) + 'h.1'; else s2 += 'M' + PT(x, y) + 'h.1'; } q_k(far, s1, '#FFE6E4', 1.3, 'opacity="0.6"'); q_k(far, s2, '#FFF6F0', 2.3, 'opacity="0.85"');
    var mx = W * (ph ? 0.8 : 0.47), my = H * (ph ? 0.12 : 0.1), mr = ph ? 15 : 18, ma = Math.atan2(hz - my, sx - mx) * 57.3; q_glow(far, mx, my, mr * 5, '#FFE2DA', 0.3); q_p(far, sunset_at(mx, my, ma, mr / 100)('M-34 -94C22 -112 100 -66 100 0C100 66 22 112 -34 94C26 74 56 40 56 0C56 -40 26 -74 -34 -94Z'), '#FFEFE2'); }
  var CL = dk ? [['#6A2F60', '#9A4668', '#F08A68'], ['#4A2356', '#6E3363', '#B85A6C'], ['#8A3F66', '#D06A66', '#FFB07A']] : [['#F0A3A8', '#FBC2AE', '#FFE9C0'], ['#F2A9B2', '#F8BBB2', '#FFD8C0'], ['#F4AC9E', '#FFD6A8', '#FFF6D8']];
  (ph ? [[0.2, 0.13, 250, 15, 1], [0.78, 0.23, 230, 15, 1], [0.34, 0.31, 270, 14, 0], [0.96, 0.36, 190, 12, 0], [0.62, 0.405, 210, 10, 2], [0.3, 0.45, 150, 7, 2]] : [[0.13, 0.115, 350, 19, 1], [0.6, 0.065, 250, 14, 1], [0.4, 0.2, 380, 20, 1], [0.93, 0.14, 330, 18, 1], [0.17, 0.27, 300, 14, 0], [0.62, 0.265, 330, 15, 0], [0.36, 0.345, 270, 11, 2], [0.86, 0.33, 360, 14, 2], [0.62, 0.39, 200, 7, 2], [0.05, 0.36, 160, 8, 2]]).forEach(function (c) { sunset_cloud(far, W * c[0], H * c[1], c[2], c[3] * 1.7, rnd, CL[c[4]]); });
  if (!dk) { q_clip(far, up, function () { q_p(far, circ(sx, hz - sr * 0.12, sr), q_lin(far, 0, hz - sr, 0, hz, [[0, '#FFF6CC', 1], [0.6, '#FFE08E', 1], [1, '#FFC766', 1]])); }); q_p(far, sunset_lens(sx - sr * 0.4, hz - sr * 0.42, sr * 1.3, 2.6) + sunset_lens(sx + sr * 0.5, hz - sr * 0.2, sr * 1.2, 2.2), '#FFD2A0', 'opacity="0.9"'); }
  // ---- the headland: hazy hills, then the near point with trees, a few cottages, and all of it dim in the water below
  var hw = W * (ph ? 0.36 : 0.33), hh = ph ? 34 : 48, A1 = [[-60, hz + 1]], A2 = [[-60, hz + 1]], cA = dk ? '#7A3A5E' : '#E3A39E', cB = dk ? '#43204C' : '#B97886', cB2 = dk ? '#351840' : '#A06478', cT = dk ? '#2C1438' : '#8C5870'; for (x = -60; x <= hw * 1.45; x += 12) { var u = Math.max(0, 1 - x / (hw * 1.45)); A1.push([x, hz - hh * 1.35 * Math.pow(u, 0.9) * (0.62 + 0.2 * Math.sin(x / 46 + 1) + 0.12 * Math.sin(x / 19))]); } A1.push([hw * 1.5, hz + 1]); for (x = -60; x <= hw; x += 10) { u = Math.max(0, 1 - x / hw); A2.push([x, hz - hh * Math.pow(u, 0.62) * (0.72 + 0.16 * Math.sin(x / 37 + 2) + 0.07 * Math.sin(x / 14))]); } A2.push([hw + 4, hz + 1]);
  function topAt(px) { for (var q = 1; q < A2.length; q++) if (A2[q][0] >= px) return lerp(A2[q - 1][1], A2[q][1], (px - A2[q - 1][0]) / Math.max(1, A2[q][0] - A2[q - 1][0])); return hz; }
  q_p(refl, poly(A1), cA); var tr = '', tr2 = ''; for (x = -30; x < hw * 0.9; x += 6 + rnd() * 9) { y = topAt(x); var th = (5 + rnd() * 8) * (ph ? 0.8 : 1) * (0.6 + 0.4 * (1 - x / hw)); tr += q_blob(x, y - th * 0.3, th * 0.8, th * 0.7, rnd, 8); if (rnd() < 0.45) tr2 += q_blob(x + th * 0.5, y + th * 0.35, th * 0.7, th * 0.5, rnd, 7); }
  for (i = 0; i < (ph ? 3 : 5); i++) { x = hw * (0.12 + i * 0.15 + rnd() * 0.07); y = topAt(x); var pl = (ph ? 13 : 18) + rnd() * 7, px = x + (rnd() - 0.4) * 7; tr += 'M' + PT(x - 0.8, y + 2) + 'Q' + PT(x, y - pl * 0.6) + ' ' + PT(px - 0.5, y - pl) + 'L' + PT(px + 0.6, y - pl) + 'Q' + PT(x + 1.4, y - pl * 0.6) + ' ' + PT(x + 1, y + 2) + 'Z'; [-160, -130, -95, -55, -20, 10, 175].forEach(function (d) { var a = d / 57.3, l = pl * 0.46; tr += 'M' + PT(px, y - pl - 0.7) + 'Q' + PT(px + Math.cos(a) * l * 0.6, y - pl + Math.sin(a) * l * 0.7 - 1.4) + ' ' + PT(px + Math.cos(a) * l, y - pl + Math.sin(a) * l * 0.5 + 2.6) + 'Q' + PT(px + Math.cos(a) * l * 0.5, y - pl + Math.sin(a) * l * 0.5 + 0.6) + ' ' + PT(px, y - pl + 0.7) + 'Z'; }); }
  q_p(refl, tr, cT); q_p(refl, poly(A2), cB); q_p(refl, poly(A2.map(function (p, i) { return [p[0], i && i < A2.length - 1 ? hz - (hz - p[1]) * (0.4 + 0.2 * Math.sin(i * 1.9)) : p[1]]; })), cB2); q_p(refl, tr2, cT, 'opacity="0.8"');
  (ph ? [[0.2, 0], [0.5, 1]] : [[0.2, 0], [0.31, 1], [0.57, 2]]).forEach(function (h) { x = hw * h[0]; y = topAt(x) + (ph ? 9 : 13); var a = ph ? 5 : 7; q_p(refl, rect(x - a, y - a, a * 2, a * 1.3), dk ? '#6A3C5C' : '#F2CDB8'); q_p(refl, poly([[x - a * 1.3, y - a], [x, y - a * 2], [x + a * 1.3, y - a]]), dk ? '#2A1236' : '#9C5866'); q_p(refl, rect(x - a * 0.5, y - a * 0.6, a * 0.42, a * 0.5) + rect(x + a * 0.15, y - a * 0.6, a * 0.42, a * 0.5), dk ? '#FFD08A' : '#8C5468'); if (dk) q_glow(refl, x, y - a * 0.4, a * 2.6, '#FFC27A', 0.45); });
  var rf = [[-60, hz]]; for (x = -60; x <= hw * 1.1; x += 9) rf.push([x, hz + (hz - Math.min(hz, topAt(x))) * 0.62 + (rnd() - 0.3) * 3 + 1.5]); rf.push([hw * 1.1, hz]); q_p(refl, poly(rf), cB, 'opacity="0.42"');
  // ---- the sea: sun on the water first, then swells that grow toward you, then the glitter
  q_clip(refl, 'M-60 ' + n1(hz) + 'H' + (W + 60) + 'V' + n1(shore + 20) + 'H-60Z', function () { q_glow(refl, sx, hz, W * (ph ? 0.6 : 0.36), dk ? '#FFA870' : '#FFF1BE', dk ? 0.5 : 0.8, ph ? 0.5 : 0.4); }); q_k(refl, 'M' + PT(hw * 0.98, hz + 0.6) + 'H' + (W + 45), dk ? '#FFB98A' : '#FFF3CE', 1.2, 'opacity="0.6"');
  var w1 = '', w2 = '', w3 = ''; for (i = 0; i < (ph ? 110 : 230); i++) { var v = Math.pow(rnd(), 0.75); y = hz + 4 + (shore - hz - 18) * v; x = rnd() * (W + 80) - 40; var l = (5 + v * v * 62) * (0.6 + rnd() * 0.8), h2 = 0.6 + v * 2.6; if (x < hw * 0.8 && y < hz + 16) continue; w1 += sunset_lens(x, y + h2 * 0.9, l, h2); if (rnd() < 0.7) w2 += sunset_lens(x + l * 0.1, y - h2 * 0.1, l * 0.86, h2 * 0.55); if (rnd() < 0.16 && v > 0.5) w3 += sunset_lens(x - l * 0.2, y - h2 * 0.5, l * 0.34, h2 * 0.4); } q_p(refl, w1, dk ? '#351A48' : '#B9688A', 'opacity="' + (dk ? 0.55 : 0.42) + '"'); q_p(refl, w2, dk ? '#C76A7C' : '#FFD3B4', 'opacity="' + (dk ? 0.42 : 0.62) + '"'); q_p(refl, w3, dk ? '#FFC2A8' : '#FFF6E8', 'opacity="0.75"');
  var g1 = '', g2 = '', gw = function (q) { return sr * (dk ? 0.8 : 0.85) * (1 - q * 0.35) + q * q * (ph ? 62 : 120); }; for (i = 0; i < (ph ? 74 : 110); i++) { var q = Math.pow((i + rnd()) / (ph ? 74 : 110), 1.35), of = (rnd() + rnd() - 1) * gw(q); y = hz + 2 + q * (shore - hz - 14); l = (4 + q * 22) * (0.5 + rnd()) * (1 - Math.abs(of) / gw(q) * 0.5); (rnd() < 0.55 ? (g1 += sunset_lens(sx + of, y, l, 0.8 + q * 1.7)) : (g2 += sunset_lens(sx + of * 0.7, y, l * 0.7, 0.7 + q * 1.3))); } q_p(refl, g1, dk ? '#FF9E70' : '#FFE39C', 'opacity="' + (dk ? 0.72 : 0.9) + '"'); q_p(refl, g2, dk ? '#FFD0A0' : '#FFFBE2', 'opacity="' + (dk ? 0.8 : 0.95) + '"');
  // a sailing boat heading home
  (function () { var bx = W * (ph ? 0.9 : 0.545), by = hz + (ph ? 7 : 11), s = ph ? 0.62 : 0.86, M = sunset_at(bx, by, 0, s), cS = dk ? '#8A4A66' : '#FFF0DC', cS2 = dk ? '#6E3A5C' : '#F3C9B4', cH = dk ? '#24102E' : '#7C4A60'; q_p(refl, M('M-19 2L21 2L15 5L8 6L16 9L4 11L10 15L0 17L5 24L-3 30L-2 18L-8 13L-2 11L-14 8L-6 6L-16 5Z'), cH, 'opacity="0.34"'); q_k(refl, M('M0 1L0 -50'), cH, n1(1.6 * s)); q_p(refl, M('M1.4 -48Q17 -26 20 -6L1.4 -5Z'), cS); q_p(refl, M('M1.4 -48Q8 -26 8 -5.4L1.4 -5Z'), cS2); q_p(refl, M('M-1.4 -44Q-11 -22 -17 -4Q-9 -6 -1.4 -5Z'), cS2); q_k(refl, M('M1.4 -30Q9 -29 14.6 -28M1.4 -17Q11 -16 18.4 -16'), cH, 0.6, 'opacity="0.35"'); q_p(refl, M('M-20 -3L23 -4Q20 1 16 3L-14 3Q-18 1 -20 -3Z'), cH); q_k(refl, M('M-20 -3L23 -4'), dk ? '#C76A6C' : '#FFE3C4', n1(1.3 * s)); q_p(refl, M('M-6 -3.4L-5 -7L4 -7.2L6 -3.6Z'), dk ? '#FFC27A' : '#C98C86'); if (dk) q_glow(refl, bx, by - 5 * s, 10, '#FFC27A', 0.6); })();
  // ---- the beach. sand polygon over the sea, a wet strip that mirrors the sky, drier sand below it
  var sh = ridge(W, shore, [[6, 140, 0.4], [3, 50, 1.3]], 10), wash = ridge(W, shore - 12, [[5, 120, 1.1], [3, 44, 2.3]], 10), wet = ridge(W, shore + (ph ? 30 : 36), [[7, 210, 2.2], [3, 70, 0.3]], 10);
  q_p(mid, below(sh, H + 10), q_lin(mid, 0, shore - 6, 0, shore + 46, dk ? [[0, '#8A4A68', 1], [0.5, '#6E3A5C', 1], [1, '#5E3454', 1]] : [[0, '#E9A698', 1], [0.5, '#E5AC92', 1], [1, '#E9B995', 1]])); q_clip(mid, below(sh, H + 10), function () { q_glow(mid, sx, shore + 12, W * (ph ? 0.36 : 0.2), dk ? '#FFA070' : '#FFF0C0', dk ? 0.55 : 0.85, 0.16); var ws = ''; for (i = 0; i < (ph ? 16 : 34); i++) ws += sunset_lens(sx + (rnd() + rnd() - 1) * W * 0.3, shore + 8 + rnd() * 22, 8 + rnd() * 26, 0.7 + rnd()); q_p(mid, ws, dk ? '#FFB48A' : '#FFFAE4', 'opacity="' + (dk ? 0.35 : 0.6) + '"'); });
  q_p(mid, below(wet.map(function (p) { return [p[0], p[1] - 4]; }), H + 10), dk ? '#583050' : '#EDC09A'); q_p(mid, below(wet, H + 10), q_lin(mid, 0, shore + 30, 0, H, dk ? [[0, '#5E3656', 1], [0.4, '#502C4C', 1], [1, '#3A1D3C', 1]] : [[0, '#F8D8AE', 1], [0.4, '#F4CDA2', 1], [1, '#E3AE88', 1]]));
  // sand: low humps with a lit edge, dents, grains, footprints down to the water
  var top = shore + (ph ? 46 : 52), d1 = '', d2 = ''; for (i = 0; i < (ph ? 40 : 84); i++) { v = Math.pow(rnd(), 0.8); y = top + v * (H - top); x = rnd() * W; l = (16 + v * 52) * (0.5 + rnd() * 0.8); d1 += sunset_lens(x, y + 1.5 + v * 1.8, l, 1 + v * 2.2); d2 += sunset_lens(x - l * 0.06, y, l * 0.92, 0.8 + v * 1.5); } q_p(mid, d1, dk ? '#2A1230' : '#D09A78', 'opacity="' + (dk ? 0.4 : 0.38) + '"'); q_p(mid, d2, dk ? '#7A4A68' : '#FFE9C6', 'opacity="' + (dk ? 0.4 : 0.6) + '"');
  var gr = '', gh = ''; for (i = 0; i < (ph ? 240 : 520); i++) { v = Math.pow(rnd(), 0.8); x = rnd() * W; y = top - 6 + v * (H - top); if (rnd() < 0.6) gr += 'M' + PT(x, y) + 'h.1'; else gh += 'M' + PT(x, y) + 'h.1'; } q_k(mid, gr, dk ? '#220E28' : '#B77E62', 1.5, 'opacity="0.5"'); q_k(mid, gh, dk ? '#9A6A84' : '#FFF6E2', 1.4, 'opacity="0.6"');
  var fa = ph ? [[0.36, 1.0], [0.5, 0.86], [0.47, 0.76], [0.56, 0.7]] : [[0.3, 1.0], [0.4, 0.88], [0.395, 0.78], [0.45, 0.71]], fq = '', fl = ''; for (i = 0; i <= 26; i++) { u = i / 26; var m = 1 - Math.pow(1 - u, 1.5), z = 1 - m, bz = function (n) { return z * z * z * fa[0][n] + 3 * z * z * m * fa[1][n] + 3 * z * m * m * fa[2][n] + m * m * m * fa[3][n]; }, sc = lerp(1, 0.4, m) * (ph ? 0.85 : 1), sd = i % 2 ? 1 : -1, F = sunset_at(W * bz(0) + sd * 9 * sc, H * bz(1), sd * 8 + 8, sc, 0.62), ft = 'M-5 9Q-6 2 -4 -2Q-7 -10 -3 -15Q3 -18 6 -12Q7 -4 4 1Q6 8 3 12Q-2 15 -5 9Z'; fq += F(ft); fl += sunset_at(W * bz(0) + sd * 9 * sc + 1, H * bz(1) + 2.2 * sc, sd * 8 + 8, sc, 0.62)(ft); } q_p(mid, fl, dk ? '#86546F' : '#FFEFD0', 'opacity="0.6"'); q_p(mid, fq, dk ? '#331734' : '#C58C6C', 'opacity="0.6"');
  // pebbles
  for (i = 0; i < (ph ? 12 : 26); i++) { v = rnd(); x = rnd() * W; y = top + 4 + v * (H - top - 8); var pr = 1.6 + v * 3 * rnd() + 0.6; q_p(mid, ell(x + (x - sx) / W * 4, y + pr * 0.5, pr * 1.3, pr * 0.5), SH, 'opacity="0.35"'); q_p(mid, sunset_sm([0, 1, 2, 3, 4, 5].map(function (n) { var a = n * 1.047 + rnd() * 0.5, k = 1.1 + rnd() * 0.3; return [x + Math.cos(a) * pr * 1.25 * k, y + Math.sin(a) * pr * 0.8 * k]; })), dk ? ['#8A6078', '#6A4660'][i % 2] : ['#C9A08E', '#A97E78'][i % 2]); }
  // long shadows point away from the low sun
  function shadow(G, x, y, w, l) { var dx = (x - sx) / W * 1.1; q_p(G, 'M' + PT(x - w, y - w * 0.1) + 'Q' + PT(x - w + dx * l * 0.6, y + l * 0.3) + ' ' + PT(x + dx * l * 1.3 - w * 0.3, y + l * 0.62) + 'Q' + PT(x + dx * l * 1.3 + w * 0.3, y + l * 0.68) + ' ' + PT(x + dx * l * 0.7 + w * 0.8, y + l * 0.32) + 'Q' + PT(x + w * 1.1, y + w * 0.1) + ' ' + PT(x + w, y - w * 0.1) + 'Z', SH, 'opacity="' + (dk ? 0.4 : 0.34) + '"'); }
  // ---- shells and stars: a loose row close to you, some at the sides; the crabs keep to the open sand between
  var SC = ['#F39A94', '#FFE4CC', '#F0803F', '#F7C4A4', '#FFF0DC', '#D9707C'];
  (ph ? [[0.3, 0.925, 21, 0, -14, 0], [0.55, 0.955, 25, 3, 10, 2], [0.8, 0.915, 22, 1, -14, 1], [0.93, 0.975, 20, 2, 12, 3], [0.7, 0.985, 13, 4, 0, 4], [0.42, 0.985, 15, 2, -30, 1], [0.93, 0.86, 13, 3, 30, 2]] : [[0.045, 0.93, 26, 3, 14, 2], [0.13, 0.955, 25, 1, -12, 1], [0.225, 0.905, 19, 2, 10, 3], [0.275, 0.965, 23, 0, 16, 0], [0.4, 0.955, 17, 4, 0, 4], [0.475, 0.925, 25, 0, -18, 1], [0.535, 0.97, 18, 2, -22, 5], [0.63, 0.94, 28, 3, -8, 2], [0.715, 0.965, 24, 1, 158, 3], [0.8, 0.925, 22, 0, 24, 0], [0.865, 0.975, 15, 4, 10, 4], [0.29, 0.79, 14, 3, 40, 2], [0.02, 0.76, 13, 0, -20, 0], [0.86, 0.75, 12, 2, 8, 3], [0.31, 0.712, 9, 1, 20, 1]]).forEach(function (s) { x = W * s[0]; y = H * s[1]; var r = s[2] * (ph ? 0.86 : 0.84); shadow(near, x, y + r * [0.06, 0.24, 0.3, 0.3, 0.3][s[3]], r * (s[3] === 3 ? 0.7 : 0.62), r * [1.86, 1.58, 1.48, 0.5, 0.5][s[3]]); sunset_shell(near, x, y, r, s[3], s[4], SC[s[5]], dk, rnd); });
  // ---- the boat on the sand; at night a lamp hangs in it
  var BX = W * (ph ? 0.77 : 0.14), BY = H * (ph ? 0.745 : 0.825), BS = ph ? 0.68 : 1.2; sunset_boat(near, BX, BY, BS, dk, SH); sunset_grass(near, BX + 88 * BS, BY + 9 * BS, ph ? 13 : 20, 9, rnd, dk ? ['#2A1634', '#3A2040', '#54304C'] : ['#8A8A4C', '#A9A25C', '#D3BC74'], 0.2); if (dk) { var lx = BX + 4 * BS, ly = BY - 38 * BS; q_glow(near, lx, ly, ph ? 60 : 92, '#FFB86A', 0.6); q_k(near, 'M' + PT(lx - 4, ly - 7) + 'Q' + PT(lx, ly - 15) + ' ' + PT(lx + 4, ly - 7), '#2A1236', 1.4); q_p(near, rrect(lx - 5, ly - 7, 10, 3, 1) + rrect(lx - 5.5, ly + 7, 11, 3.4, 1), '#2A1236'); q_p(near, rect(lx - 4, ly - 4, 8, 11), '#FFD48A'); q_p(near, ell(lx, ly + 2, 2, 3.6), '#FFF6D8'); q_k(near, 'M' + PT(lx - 4, ly - 4) + 'v11M' + PT(lx + 4, ly - 4) + 'v11', '#2A1236', 1.2); }
  // ---- the palm: rooted in a grassy hump, ringed trunk, warm light on the side that faces the sun
  var pb = ph ? [W * 0.075, H * 0.9] : [W * 0.945, H * 0.915], pc = ph ? [W * 0.2, H * 0.47] : [W * 0.88, H * 0.18], bw = ph ? 9.5 : 13, T1 = [], T2 = [], lit = sx > pb[0] ? 1 : -1, rg = '', rh = '', cu = ph ? -26 : 44, tp = function (t) { return [lerp(pb[0], pc[0], t) + Math.sin(t * Math.PI) * cu * (1 - t * 0.2), lerp(pb[1], pc[1], t)]; }, tw = function (t) { return bw * (1 - t * 0.48) + Math.pow(1 - t, 9) * bw * 0.9; };
  q_p(near, 'M' + PT(pb[0] - bw * 5.4, pb[1] + 10) + 'Q' + PT(pb[0] - bw * 2.4, pb[1] - 8) + ' ' + PT(pb[0], pb[1] - 9) + 'Q' + PT(pb[0] + bw * 3, pb[1] - 7) + ' ' + PT(pb[0] + bw * 6, pb[1] + 11) + 'Q' + PT(pb[0], pb[1] + 20) + ' ' + PT(pb[0] - bw * 5.4, pb[1] + 10) + 'Z', dk ? '#4E2B4A' : '#EFC398'); shadow(near, pb[0], pb[1] + 1, bw * 1.8, ph ? 63 : 87); var gC = dk ? ['#2A1634', '#3A2040', '#54304C'] : ['#7C8648', '#9CA058', '#CDBE72']; sunset_grass(near, pb[0] - bw * 1.6, pb[1] - 4, ph ? 24 : 36, 14, rnd, gC, -0.2); sunset_grass(near, pb[0] + bw * 2.2, pb[1] - 2, ph ? 22 : 34, 13, rnd, gC, 0.3);
  for (i = 0; i <= 20; i++) { var t = i / 20, c = tp(t), w = tw(t); T1.push([c[0] - w, c[1]]); T2.unshift([c[0] + w, c[1]]); } T1.unshift([pb[0] - tw(0), pb[1] + 3]); T2.push([pb[0] + tw(0), pb[1] + 3]); q_p(near, poly(T1.concat(T2)), dk ? '#38203C' : '#96684E'); q_p(near, poly((lit < 0 ? T1 : T2.slice().reverse()).concat((lit < 0 ? T1 : T2.slice().reverse()).slice().reverse().map(function (p) { return [p[0] - lit * bw * 0.62, p[1]]; }))), dk ? '#5C324C' : '#BC8860'); q_p(near, poly((lit > 0 ? T1 : T2.slice().reverse()).concat((lit > 0 ? T1 : T2.slice().reverse()).slice().reverse().map(function (p) { return [p[0] + lit * bw * 0.5, p[1]]; }))), dk ? '#26122C' : '#74483E');
  for (t = 0.02; t < 0.965; t += (ph ? 0.03 : 0.026) * (0.8 + rnd() * 0.5)) { c = tp(t); w = tw(t); var tl = (rnd() - 0.5) * 2.4; rg += 'M' + PT(c[0] - w, c[1] - tl) + 'Q' + PT(c[0], c[1] + w * 0.42) + ' ' + PT(c[0] + w, c[1] + tl); rh += 'M' + PT(c[0] - w * 0.8, c[1] + 2.4 - tl) + 'Q' + PT(c[0], c[1] + w * 0.42 + 2.2) + ' ' + PT(c[0] + w * 0.5, c[1] + 2.4 + tl); } q_k(near, rg, dk ? '#1E0E24' : '#5E382F', 1.5, 'opacity="0.75"'); q_k(near, rh, dk ? '#6A3A50' : '#E3B283', 1, 'opacity="0.28"'); sunset_grass(near, pb[0] + bw * 0.4, pb[1] + 6, ph ? 15 : 22, 13, rnd, gC, 0);
  var fL = ph ? 104 : 158, PA = sunset_pal(dk), nut = [[7, 9, 6.4], [-6, 10, 6], [1, 15, 6.6], [12, 3, 5]].map(function (n) { return ph ? n.map(function (q) { return q * 0.78; }) : n; }), nC = dk ? ['#26122C', '#3A2037'] : ['#7A4C38', '#9B6A48'];
  if (ANIM) { ANIM.crown = pc; ANIM.fL = fL; ANIM.nut = nut; ANIM.nC = nC; ANIM.shore = shore; ANIM.sh = sh; ANIM.wash = wash; ANIM.hz = hz; ANIM.sun = [sx, sr]; ANIM.gw = gw; ANIM.crabs = ph ? [{x: W * 0.36, y: H * 0.815, s: 0.5}, {x: W * 0.68, y: H * 0.84, s: 0.6}] : [{x: W * 0.42, y: H * 0.8, s: 0.6}, {x: W * 0.7, y: H * 0.845, s: 0.74}]; ANIM.gulls = ph ? [[0.62, 0.4, 0.9], [0.72, 0.375, 0.7], [0.52, 0.425, 0.6]] : [[0.555, 0.15, 1.15], [0.6, 0.125, 0.9], [0.655, 0.165, 0.8], [0.79, 0.255, 0.7]]; }
  else { sunset_FR.forEach(function (f, j) { if (j === 7) nut.forEach(function (n) { q_p(near, circ(pc[0] + n[0], pc[1] + n[1], n[2]), nC[0]); q_p(near, circ(pc[0] + n[0] + lit * n[2] * 0.3, pc[1] + n[1] - n[2] * 0.3, n[2] * 0.46), nC[1]); }); var F = sunset_frond(pc[0], pc[1], fL * f[1], f[0], f[2], j + 3), P = PA[j < 3 ? 1 : 0]; ['a', 'a2', 'b', 'b2', 'rib'].forEach(function (k, i) { q_p(near, F[k], P[i]); }); });
    // the shop picture has no moving water: a resting wave with its foam, two crabs and the gulls
    var fo = [], fi = ''; sh.forEach(function (p, i) { fo.push([p[0], p[1] + 9 + 4 * Math.sin(p[0] * 0.013)]); }); q_p(mid, poly(wash.concat(fo.slice().reverse())), dk ? '#B0688A' : '#FBD3C4', 'opacity="0.6"'); q_p(mid, poly(fo.map(function (p) { return [p[0], p[1] - 3.4 - 2.6 * Math.abs(Math.sin(p[0] * 0.05)) - 1.6 * Math.abs(Math.sin(p[0] * 0.13))]; }).concat(fo.slice().reverse())), dk ? '#F0C0CC' : '#FFFFFF', 'opacity="0.95"'); for (i = 0; i < W; i += 7) fi += sunset_lens(i, wash[Math.min(wash.length - 1, Math.round(i / 10))][1] + 2 + 3 * Math.sin(i * 0.07), 5 + rnd() * 12, 0.9 + rnd() * 1.8); q_p(mid, fi, dk ? '#E8B4C4' : '#FFFFFF', 'opacity="0.8"');
    (ph ? [[0.36, 0.815, 0.5], [0.68, 0.84, 0.6]] : [[0.42, 0.8, 0.6], [0.7, 0.845, 0.74]]).forEach(function (q, i) { shadow(near, W * q[0], H * q[1] + 12 * q[2], 34 * q[2], 34 * q[2]); q_g(near, 'transform="translate(' + PT(W * q[0], H * q[1]) + ') scale(' + (i ? -q[2] : q[2]) + ' ' + q[2] + ')"', function () { sunset_crab(0, i ? 0.2 : 0.5, i, dk).forEach(function (o) { if (o[2]) q_k(near, o[0], o[1], o[2]); else q_p(near, o[0], o[1]); }); }); }); var bd = ''; (ph ? [[0.62, 0.4, 0.9], [0.72, 0.375, 0.7]] : [[0.555, 0.15, 1.15], [0.6, 0.125, 0.9], [0.655, 0.165, 0.8]]).forEach(function (b, i) { bd += sunset_gull(W * b[0], H * b[1], b[2], i * 0.5); }); q_p(mid, bd, dk ? '#2A1236' : '#8A4F62'); }
  return {sky: sky, far: far, refl: refl, mid: mid, near: near, band: {top: hz, bg: sea}};
};

// 4. Galaxy: a soft Milky Way band across the sky, a ringed planet
// is (x, y) within pad of the ringed planet's outer ring ellipse (tilted -16 degrees)
function b7_blades(d, w0, w1) { var tk = d.match(/[MQqLl]|-?[\d.]+/g) || [], i = 0, x = 0, y = 0, out = ''; function num() { return parseFloat(tk[i++]); }
  function blade(x0, y0, cx, cy, x1, y1) { var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, a = w0 / 2, b = w1 / 2, m = (a + b) / 2;
    out += 'M' + PT(x0 - nx * a, y0 - ny * a) + ' Q' + PT(cx - nx * m, cy - ny * m) + ' ' + PT(x1 - nx * b, y1 - ny * b) + (b > 0.05 ? ' L' + PT(x1 + nx * b, y1 + ny * b) : '') + ' Q' + PT(cx + nx * m, cy + ny * m) + ' ' + PT(x0 + nx * a, y0 + ny * a) + ' Z '; }
  while (i < tk.length) { var c = tk[i++];
    if (c === 'M') { x = num(); y = num(); }
    else if (c === 'q') { var cx = x + num(), cy = y + num(), ex = x + num(), ey = y + num(); blade(x, y, cx, cy, ex, ey); x = ex; y = ey; }
    else if (c === 'Q') { var qx = num(), qy = num(), fx = num(), fy = num(); blade(x, y, qx, qy, fx, fy); x = fx; y = fy; }
    else if (c === 'l') { var lx = x + num(), ly = y + num(); blade(x, y, (x + lx) / 2, (y + ly) / 2, lx, ly); x = lx; y = ly; }
    else if (c === 'L') { var mx = num(), my = num(); blade(x, y, (x + mx) / 2, (y + my) / 2, mx, my); x = mx; y = my; } }
  return out; }
// Stars that would sit on top of a (see-through) cloud are left out
function pad(x, y, r, a0) { var pts = [[x, y]]; for (var i = 0; i <= 26; i++) { var a = a0 + 0.3 + i / 26 * (Math.PI * 2 - 0.6); pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } return poly(pts); }
// Koi seen from above. Half width of the body along its length (0 nose, 1 tail root), in body lengths
var UIC = {"balloons":{"L":["#2F6E9E","#1E4A73","rgba(255,255,255,0.84)","#1B2B3A","#566878","#B8483A","#B8483A","#C9692E","#FFFFFF"],"D":["#2A2556","#16132F","rgba(26,22,50,0.78)","#F3EEFA","#B5ABCB","#F2A25C","#F2A25C","#F7C27A","#1D1733"]}};
var PAL = {"sunset":{"L":{"bg":"#FFF3EC","sf":"#FFFFFF","ink":"#3A1A2A","mu":"#86606F","ln":"#F4D9CE","ac":"#D43F5C","bf":"#FFFFFF","spine":"linear-gradient(180deg,#8A3A6A,#E0664A)","bt":"linear-gradient(135deg,#D43F5C,#FF9A4A)"},"D":{"bg":"#1E1020","sf":"#2A1730","ink":"#FBE9EF","mu":"#C49AAE","ln":"#472A4B","ac":"#FF7A8F","bf":"#FFFFFF","spine":"linear-gradient(180deg,#5A2050,#140A16)","bt":"linear-gradient(135deg,#D43F5C,#FF9A4A)"}}};
function hexA(c, a) { if (!/^#[0-9A-Fa-f]{6}$/.test(c)) return c; var n = parseInt(c.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
function buildScene(theme, mode, device) {
  var desk = device !== 'phone', W = desk ? 1280 : 390, H = desk ? 800 : 844, bw = desk ? W - 80 : W, bh = H, dk = mode === 'dark';
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var fn = SCENES[theme] || SCENES.balloons, s = fn(bw, bh, dk, SR(seed + (desk ? 7 : 13))), u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0);
  return {W: W, H: H, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: (-40) + ' ' + (-40) + ' ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf,
       ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'} :
       {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'}};
}


// engines_seed.js
var ENGINES = {};
// How many pixels one unit of the scene covers on this screen (the app says so before it makes an engine). The pictures an engine
// draws once and then moves about are made at least that fine: made coarser, they looked blurry on sharp and on big screens
var PXS = 2;
function setScale(s) { PXS = Math.max(1, Math.min(4, s || 2)); }
function hiK(k) { return Math.max(k || 1, PXS); }
function hash(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  // animation engines

function b1_cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
function b1_ss(x) { x = b1_cl(x); return x * x * (3 - 2 * x); }
// 0 before a, eases up to 1 by b, holds until c, eases down to 0 by d
function b1_env(u, a, b, c, d) { if (u <= a || u >= d) return 0; if (u < b) return b1_ss((u - a) / (b - a)); if (u <= c) return 1; return 1 - b1_ss((u - c) / (d - c)); }
function b1_dpr(c) { return c.getTransform ? c.getTransform().a : 1; }
// Crop a painted layer to the box around what's painted, as one image. (It used to be cut into T x T tiles,
// but drawing tiles side by side left faint square seams on some screens.)
function b1_tiles(cv, T) { var w = cv.width, h = cv.height, id = cv.getContext('2d').getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = -1, y1 = -1, x, y;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (id[(y * w + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  if (x1 < 0) return [];
  var c = b1_scratch(x1 - x0 + 1, y1 - y0 + 1); c.getContext('2d').drawImage(cv, -x0, -y0); return [{cv: c, x: x0, y: y0}]; }
// b1_tiles returns one cropped image, so it can move by fractions of a pixel without seams (smooth slow motion)
function b1_blit(c, tiles, dx, dy) { for (var i = 0; i < tiles.length; i++) c.drawImage(tiles[i].cv, tiles[i].x + dx, tiles[i].y + dy); }
function b1_scratch(w, h) { var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; }

// 1. Ocean Waves
ENGINES.sunset = function (A, v, dk) {
  var W = v.bw, H = v.bh, ph = !v.desk, sh = A.sh, wash = A.wash, NS = sh.length, shore = A.shore, sx = A.sun[0], hz = A.hz, i, crown = A.crown, SHd = dk ? 'rgba(30,10,38,0.4)' : 'rgba(160,102,86,0.34)';
  var cSheet = dk ? '#A8628A' : '#FBCFC2', cFoam = dk ? '#F2C6D2' : '#FFFFFF', reach = ph ? 13 : 17, SURGE = ph ? 24 : 32, surge = 0, ext = new Float32Array(NS), nz = [], FB = []; for (i = 0; i < NS; i++) nz.push(0.5 + 0.5 * Math.sin(i * 0.9) * Math.sin(i * 0.37 + 2) + 0.3 * hash(i)); for (i = 0; i < (ph ? 60 : 150); i++) FB.push([hash(i + 0.3) * (W + 60) - 30, hash(i + 40.7), 1.2 + hash(i + 80.1) * 5, hash(i + 11.3)]);
  // palm leaves are painted once each and then only swing about the crown
  var PA = sunset_pal(dk), fronds = sunset_FR.map(function (f, j) { return {f: sunset_frond(0, 0, A.fL * f[1], f[0], f[2], j + 3), ph: j * 0.9, k: 0.5 + f[2], c: PA[j < 3 ? 1 : 0]}; }), fd = 0, nuts = null, fR = Math.ceil(A.fL * 1.5), lit = sx > crown[0] ? 1 : -1;
  function buildFronds(d) { fd = d; var S = Math.ceil(2 * fR * d); function sp(fn) { var cv = b1_scratch(S, S), c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, fR * d, fR * d); fn(c); return b1_tiles(cv, 32); } fronds.forEach(function (F) { F.t = sp(function (c) { [F.f.a, F.f.a2, F.f.b, F.f.b2, F.f.rib].forEach(function (p, i) { c.fillStyle = F.c[i]; c.fill(new Path2D(p)); }); }); }); nuts = sp(function (c) { A.nut.forEach(function (n) { c.fillStyle = A.nC[0]; c.beginPath(); c.arc(n[0], n[1], n[2], 0, 7); c.fill(); c.fillStyle = A.nC[1]; c.beginPath(); c.arc(n[0] + lit * n[2] * 0.3, n[1] - n[2] * 0.3, n[2] * 0.46, 0, 7); c.fill(); }); }); }
  var gulls = A.gulls.map(function (g, j) { return {x: W * g[0], y: H * g[1], s: g[2], ph: hash(j + 1.7) * 6.28}; }), xmin = W * (ph ? 0.27 : 0.34), xmax = W * (ph ? 0.88 : 0.84);
  var crabs = A.crabs.map(function (c, j) { return {x: c.x, y: c.y, y0: c.y, lo: ph && j ? W * 0.56 : xmin, hi: ph && !j ? W * 0.5 : xmax, s: c.s, f: j ? -1 : 1, mode: 0, tm: 0.8 + j * 1.6, v: 0, wk: 0, cheer: 0, hop: 0, target: null}; });
  function drawCrab(c, C, t) { var s = C.s, hy = C.hop > 0 ? -Math.abs(Math.sin(C.hop * Math.PI * 2)) * 11 * s : 0, dx = (C.x - sx) / W * 26 * s; c.save(); c.translate(C.x, C.y); c.fillStyle = SHd; c.beginPath(); c.ellipse(dx, 19 * s, 40 * s, 8 * s, 0, 0, 7); c.fill(); c.translate(0, hy); c.scale(C.f * s, s); c.lineCap = c.lineJoin = 'round'; sunset_crab(C.mode ? C.wk * 17 + 0.01 : 0, 0.22 + 0.14 * Math.sin(t * 0.8 + C.y) + C.cheer * 0.7, Math.max(0, Math.sin(t * 0.6 + C.y)) * 0.5 + (C.cheer > 0 ? 0.5 + 0.5 * Math.sin(t * 15) : 0), dk).forEach(function (o) { var P = new Path2D(o[0]); if (o[2]) { c.strokeStyle = o[1]; c.lineWidth = o[2]; c.stroke(P); } else { c.fillStyle = o[1]; c.fill(P); } }); c.restore(); }
  // the shell that a big wave brings in at the finish
  var shells = [], queue = 0, active = null, SHL = null, rS = ph ? 16 : 20, KINDS = [[0, '#F39A94', -10], [1, '#FFE4CC', -14], [3, '#F0803F', 12], [2, '#F7C4A4', 10]], turn = 0;
  function shellPic(k, d) { var L = Lay(0), K = KINDS[k]; sunset_shell(L, 0, 0, rS, K[0], K[2], K[1], dk, SR(k + 5)); var out = []; (L.raw || '').replace(/<path d="([^"]+)" fill="([^"]+)"([^>]*)>/g, function (m, p, f, r) { var g = function (n) { var q = new RegExp(n + '="([^"]+)"').exec(r); return q && q[1]; }; out.push([new Path2D(p), f, g(' stroke'), +g('stroke-width'), g('opacity')]); }); return out; }
  var PICS = KINDS.map(function (k, i) { return shellPic(i); });
  function start(t) { var x0 = W * (ph ? 0.47 + Math.random() * 0.06 : 0.46 + Math.random() * 0.26), y0 = shore + (ph ? 18 : 22); if (ph) shells = []; shells.forEach(function (S) { if (Math.abs(S.x - x0) < 70) x0 += 100 * (x0 < W * 0.6 ? 1 : -1); }); var S = {x: x0, y: y0, t0: t, k: turn++ % KINDS.length}, best = null; shells.push(S); if (shells.length > 3) shells.shift(); (ph ? crabs.slice(0, 1) : crabs).forEach(function (C) { if (!best || Math.abs(C.x - x0) < Math.abs(best.x - x0)) best = C; }); active = {t0: t, C: best}; if (best) best.target = {x: x0 + (best.x < x0 ? -1 : 1) * (rS + 46 * best.s), y: Math.max(y0 + 14, shore + reach + SURGE + 6), t: t + 0.9}; }
  var gl = []; for (i = 0; i < (ph ? 16 : 28); i++) { var q = Math.pow(hash(i + 0.19), 1.2), w = A.gw(q); gl.push([sx + (hash(i + 0.71) + hash(i + 5.3) - 1) * w * 0.9, hz + 4 + q * (shore - hz - 18), (3 + q * 13) * (0.6 + hash(i + 2.2) * 0.8), 0.5 + hash(i + 0.37) * 0.8, hash(i + 0.93) * 6.28, 0.6 + q]); }
  function go(C, dt) { var dx = C.target.x - C.x, dy = C.target.y - C.y, d = Math.hypot(dx, dy); if (d < 2) return true; var m = Math.min(d, 110 * C.s * dt); C.x += dx / d * m; C.y += dy / d * m; C.mode = 1; C.wk += dt; return false; }
  return {
    step: function (dt, t, f) {
      if (active) { var u = t - active.t0; surge = b1_env(u, 0, 0.8, 0.95, 2.1); if (u > 5.4) { active = null; if (queue > 0) { queue--; start(t); } } } else surge = 0;
      crabs.forEach(function (C) {
        if (C.target && t >= C.target.t) { if (go(C, dt)) { C.mode = 0; if (C.target.home) { C.target = null; C.tm = 2; } else { C.target = null; C.hopT = t; } } return; }
        if (C.hopT && t - C.hopT < 2) { var hu = t - C.hopT; C.cheer = b1_env(hu, 0, 0.25, 1.6, 2); C.hop = hu < 1.2 ? hu / 0.6 : 0; return; } else if (C.hopT) { C.hopT = 0; C.cheer = 0; C.hop = 0; C.target = {x: Math.max(C.lo, Math.min(C.hi, C.x + (C.f > 0 ? -40 : 40))), y: C.y0, t: t + 1.4, home: 1}; }
        if (C.target) return; C.tm -= dt; if (C.mode) { C.x += C.v * dt; C.wk += dt; if (C.x < C.lo || C.x > C.hi) { C.x = Math.max(C.lo, Math.min(C.hi, C.x)); C.tm = 0; } if (C.tm <= 0) { C.mode = 0; C.tm = 1.8 + Math.random() * 4; } }
        else if (C.tm <= 0) { var dir = Math.random() < 0.5 ? -1 : 1; if (C.x + dir * 40 < C.lo || C.x + dir * 40 > C.hi) dir = -dir; crabs.forEach(function (o) { if (o !== C && Math.abs(o.x - C.x) < 150 && (o.x - C.x) * dir > 0) dir = -dir; }); C.v = dir * 40 * C.s; C.mode = 1; C.tm = 0.5 + Math.random() * 1.2; } });
      shells = shells.filter(function (S) { return t - S.t0 < 40; });
    },
    draw: function (ca, cb, t, f) {
      var j, x, th = t * 0.5, e, k;
      ca.lineCap = ca.lineJoin = 'round';
      // glitter on the sun's path; it brightens while the big wave runs in
      ca.fillStyle = dk ? '#FFD8B0' : '#FFFDEA'; gl.forEach(function (G) { var a = Math.pow(Math.max(0, Math.sin(t * G[3] + G[4])), 6) + surge * 0.5; if (a < 0.03) return; ca.globalAlpha = Math.min(0.95, a); ca.beginPath(); ca.ellipse(G[0], G[1], G[2], G[5], 0, 0, 7); ca.fill(); }); ca.globalAlpha = 1;
      // a low wave rises, runs in and breaks where the water sheet begins
      var qb = 1 - (((-1.571 - th) % 6.283 + 6.283) % 6.283) / 4.4; if (qb > 0) { var by = lerp(shore - (ph ? 44 : 56), shore - 13, Math.pow(qb, 1.3)), al = Math.min(1, qb * 3), hh = (1.5 + 6.5 * qb), T = [], M = [], E = []; for (j = 0; j < NS; j++) { x = wash[j][0]; e = Math.max(0, 0.55 + 0.45 * Math.sin(x * 0.007 + Math.floor(th / 6.283 + 0.75) * 2.3) + 0.2 * Math.sin(x * 0.021)); E.push(b1_cl((e - 0.3) / 0.45)); T.push([x, by + (wash[j][1] - shore + 12) * qb - hh * e]); M.push([x, by + (wash[j][1] - shore + 12) * qb + 1 + hh * 0.5 * e]); } ca.globalAlpha = al * 0.55; ca.fillStyle = dk ? '#54285A' : '#C06C88'; ca.beginPath(); T.forEach(function (p, i) { if (i) ca.lineTo(p[0], p[1]); else ca.moveTo(p[0], p[1]); }); for (j = NS - 1; j >= 0; j--) ca.lineTo(M[j][0], M[j][1]); ca.closePath(); ca.fill(); ca.globalAlpha = al * (0.35 + 0.6 * qb); ca.fillStyle = cFoam; ca.beginPath(); T.forEach(function (p, i) { if (i) ca.lineTo(p[0], p[1] - 0.9 * E[i]); else ca.moveTo(p[0], p[1] - 0.9 * E[i]); }); for (j = NS - 1; j >= 0; j--) ca.lineTo(T[j][0], T[j][1] + (0.5 + hh * 0.75 * qb * Math.max(0, nz[j] - 0.15)) * E[j]); ca.closePath(); ca.fill(); ca.globalAlpha = 1; }
      shells.forEach(function (S) { var su = t - S.t0, a = b1_cl((su - 0.6) / 0.5) * (1 - b1_cl((su - 34) / 6)); if (a <= 0) return; ca.save(); ca.translate(S.x, S.y); ca.globalAlpha = a; ca.fillStyle = SHd; ca.beginPath(); ca.ellipse((S.x - sx) / W * 22, rS * 0.52, rS * 0.86, rS * 0.24, 0, 0, 7); ca.fill(); PICS[S.k].forEach(function (p) { ca.globalAlpha = a * (p[4] ? +p[4] : 1); if (p[1] === 'none') { ca.strokeStyle = p[2]; ca.lineWidth = p[3]; ca.stroke(p[0]); } else { ca.fillStyle = p[1]; ca.fill(p[0]); } }); ca.restore(); });
      // the thin sheet of water, its lacy lip, and bubbles left behind
      for (j = 0; j < NS; j++) { x = sh[j][0]; e = 0.5 + 0.5 * Math.sin(th - x * 0.0035 + 0.5 * Math.sin(x * 0.011)); e *= 0.8 + 0.2 * Math.sin(t * 0.23 + x * 0.004); ext[j] = sh[j][1] + 3 + reach * e + surge * SURGE * (0.85 + 0.15 * Math.sin(x * 0.02)); }
      ca.beginPath(); for (j = 0; j < NS; j++) { if (j) ca.lineTo(wash[j][0], wash[j][1]); else ca.moveTo(wash[j][0], wash[j][1]); } for (j = NS - 1; j >= 0; j--) ca.lineTo(sh[j][0], ext[j]); ca.closePath(); ca.fillStyle = cSheet; ca.globalAlpha = dk ? 0.5 : 0.62; ca.fill();
      ca.globalAlpha = 0.92; ca.fillStyle = cFoam; ca.beginPath(); for (j = 0; j < NS; j++) { if (j) ca.lineTo(sh[j][0], ext[j] + 1); else ca.moveTo(sh[j][0], ext[j] + 1); } for (j = NS - 1; j >= 0; j--) ca.lineTo(sh[j][0], ext[j] - 1.4 - (3 + 3 * surge) * Math.max(0, nz[(j + 3) % NS])); ca.closePath(); ca.fill();
      ca.globalAlpha = 0.72; ca.beginPath(); FB.forEach(function (b) { j = Math.max(0, Math.min(NS - 1, Math.round((b[0] - sh[0][0]) / 10))); var y0 = wash[j][1], y = ext[j] - 3 - b[1] * b[1] * (ext[j] - y0), xx = b[0] + Math.sin(t * 0.4 + b[3] * 6) * 3; var bl = b[2] * 2.4, bh = 0.8 + b[3] * 1.7; ca.moveTo(xx - bl, y); ca.quadraticCurveTo(xx - bl * 0.3, y - bh, xx + bl, y - bh * 0.3); ca.quadraticCurveTo(xx + bl * 0.2, y + bh, xx - bl, y); }); ca.fill(); ca.globalAlpha = 1;
      ca.fillStyle = dk ? '#2A1236' : '#8A4F62'; gulls.forEach(function (g) { var gx = g.x + Math.sin(t * 0.08 + g.ph) * 60, gy = g.y + Math.sin(t * 0.2 + g.ph * 2) * 9, fp = Math.sin(t * 2.6 + g.ph * 3) * (0.3 + 0.7 * Math.max(0, Math.sin(t * 0.35 + g.ph))); ca.fill(new Path2D(sunset_gull(gx, gy, g.s, fp))); });
      crabs.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (C) { drawCrab(ca, C, t); });
      var d = b1_dpr(cb); if (!nuts || Math.abs(d - fd) > 0.01) buildFronds(d); var cx = crown[0] * d, cy = crown[1] * d; cb.save(); fronds.forEach(function (F, i) { if (i === 7) { cb.setTransform(1, 0, 0, 1, 0, 0); b1_blit(cb, nuts, Math.round((crown[0] - fR) * d), Math.round((crown[1] - fR) * d)); } var a = (Math.sin(t * 0.55 + F.ph) * 1.5 + Math.sin(t * 0.21 + F.ph * 1.7) * 1.1) * F.k * Math.PI / 180; cb.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), cx, cy); F.t.forEach(function (T) { cb.drawImage(T.cv, T.x - fR * d, T.y - fR * d); }); }); cb.restore();
    },
    finish: function (t) { if (active) queue = Math.min(queue + 1, 2); else start(t); }
  };
};

// 4. Galaxy
function setAnim(a) { ANIM = a; }
// buildScene at any size
// ---- founder themes: made by scripts/founder-scenes.js from pack-src/founder-scenes (don't edit by hand) ----
function buildSceneAt(theme, dk, bw, bh, desk) {
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var s = SCENES[theme](bw, bh, dk, SR(seed + (desk ? 7 : 13)));
  var u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0), sh = dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', ln = dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)';
  return {W: bw, H: bh, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: '-40 -40 ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf, ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'} :
      {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'}};
}
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, setScale: setScale, UIC: UIC};
})(),
(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function circ(x, y, r) { return 'M' + PT(x - r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + 2 * n1(r) + ' 0 a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + -2 * n1(r) + ' 0 '; }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + 2 * n1(rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + -2 * n1(rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function pline(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' '; }
function rotp(pts, cx, cy, ang) { var a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(function (p) { return [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]; }); }
function rotEll(x, y, rx, ry, ang) { var pts = []; for (var i = 0; i < 22; i++) { var t = i / 22 * Math.PI * 2; pts.push([rx * Math.cos(t), ry * Math.sin(t)]); } return poly(rotp(pts, x, y, ang)); }
function rect(x, y, w, h) { return 'M' + PT(x, y) + ' h' + n1(w) + ' v' + n1(h) + ' h' + n1(-w) + ' Z '; }
function lerp(a, b, t) { return a + (b - a) * t; }
function spread(x0, y0, w, h, cw, ch, rnd, jit) { var nx = Math.max(1, Math.round(w / cw)), ny = Math.max(1, Math.round(h / ch)), gx = w / nx, gy = h / ny, out = []; for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var sh = (j % 2) ? gx * 0.25 : -gx * 0.25; out.push({x: x0 + (i + 0.5) * gx + sh * 0.6 + (rnd() - 0.5) * gx * jit, y: y0 + (j + 0.5) * gy + (rnd() - 0.5) * gy * jit, r: rnd(), q: rnd(), k: rnd(), i: i, j: j}); } return out; }
function E() { return {d: '', c: 'none'}; }
function S() { return {d: '', c: 'none', w: 1}; }
// Fills a..h, then the extra fills i..p (drawn after h, before the strokes), then strokes s and t
function Lay(blur) { return {blur: blur, a: E(), b: E(), c: E(), d: E(), e: E(), f: E(), g: E(), h: E(), i: E(), j: E(), k: E(), l: E(), m: E(), n: E(), o: E(), p: E(), s: S(), t: S()}; }
function add(L, k, d, c) { L[k].d += d; if (c) L[k].c = c; }
var ANIM = null;
var SCENES = {};

// ---- quality kit (q_): drawing helpers for redrawn scenes. A layer's raw markup is drawn after its a..p, s and t slots, in the order it is added, with as many fills as needed ----
var q_base = 'q' + (typeof self !== 'undefined' ? (self.SBqn = (self.SBqn || 0) + 1).toString(36) : '') + 'z', q_num = 0;
function q_id() { return q_base + (++q_num); }
function q_p(L, d, c, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="' + c + '"' + (x ? ' ' + x : '') + '/>'; }
function q_k(L, d, c, w, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (x ? ' ' + x : '') + '/>'; }
// what a layer holds so far, as markup (its slots, then its raw markup), leaving it empty
function q_g(L, attrs, fn) { L.raw = (L.raw || '') + '<g ' + attrs + '>'; fn(); L.raw += '</g>'; }
function q_stops(st) { return st.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join(''); }
// a gradient in scene units: returns the fill to pass to q_p (or to add, for a slot of the same layer). stops: [[0, '#hex', opacity], ...]
function q_lin(L, x1, y1, x2, y2, st) { var i = q_id(); L.raw = (L.raw || '') + '<linearGradient id="' + i + '" gradientUnits="userSpaceOnUse" x1="' + n1(x1) + '" y1="' + n1(y1) + '" x2="' + n1(x2) + '" y2="' + n1(y2) + '">' + q_stops(st) + '</linearGradient>'; return 'url(#' + i + ')'; }
function q_rad(L, x, y, r, st, ky) { var i = q_id(); L.raw = (L.raw || '') + '<radialGradient id="' + i + '" gradientUnits="userSpaceOnUse" cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + n1(r) + '"' + (ky ? ' gradientTransform="translate(0 ' + n1(y * (1 - ky)) + ') scale(1 ' + ky + ')"' : '') + '>' + q_stops(st) + '</radialGradient>'; return 'url(#' + i + ')'; }
// a soft light with no edge (use it in place of a blurred disc). ky flattens it (light on the ground)
function q_glow(L, x, y, r, c, a, ky) { q_p(L, ell(x, y, r, r * (ky || 1)), q_rad(L, x, y, r, [[0, c, a], [0.18, c, a * 0.72], [0.4, c, a * 0.36], [0.68, c, a * 0.1], [1, c, 0]], ky)); }
// the sun or the moon in the sky's own background: a sharp disc (c: 'r,g,b', or '' for none) of radius r in a glow (g: 'r,g,b', a: how strong) that fades to nothing at R
function q_clip(L, d, fn) { var i = q_id(); L.raw = (L.raw || '') + '<clipPath id="' + i + '"><path d="' + d + '"/></clipPath>'; q_g(L, 'clip-path="url(#' + i + ')"', fn); }
// a smooth curve through points (closed or open), as path data
function q_smooth(p, closed) { var n = p.length, d = 'M' + PT(p[0][0], p[0][1]); function g(i) { return closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; }
  for (var i = 0; i < (closed ? n : n - 1); i++) { var a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2); d += 'C' + PT(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6) + ' ' + PT(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6) + ' ' + PT(c[0], c[1]); } return d + (closed ? 'Z ' : ' '); }
// a leafy outline: bumps of uneven size round an ellipse (foliage, bushes, moss)
function q_blob(x, y, rx, ry, rnd, n) { n = n || Math.max(7, Math.round((rx + ry) / 5)); var p = [], a = rnd() * 6.28, i; for (i = 0; i < n; i++) { a += Math.PI * 2 / n * (0.7 + rnd() * 0.6); var k = 0.86 + rnd() * 0.24; p.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
  p.sort(function (s, t) { return Math.atan2((s[1] - y) / ry, (s[0] - x) / rx) - Math.atan2((t[1] - y) / ry, (t[0] - x) / rx); });
  var d = 'M' + PT(p[0][0], p[0][1]); for (i = 0; i < n; i++) { var q = p[(i + 1) % n], o = p[i], l = Math.hypot(q[0] - o[0], q[1] - o[1]), r = n1(l * (0.52 + rnd() * 0.14)); d += 'A' + r + ' ' + r + ' 0 0 1 ' + PT(q[0], q[1]); } return d + 'Z '; }
// a broadleaf tree standing on (x, y), h tall. o: {trunk, trunkL, dark, mid, light, w (crown width / h), lean}. Light comes from the left unless o.sun = 1
function b1_inRing(x, y, cx, cy, R, pad) { var t = -16 * Math.PI / 180, dx = x - cx, dy = y - cy, ex = dx * Math.cos(t) + dy * Math.sin(t), ey = -dx * Math.sin(t) + dy * Math.cos(t), a = R * 2.21 + pad, b = R * 0.63 + pad; return ex * ex / (a * a) + ey * ey / (b * b) < 1; }
// one crater on a ball (cx, cy, PR), squashed toward the ball's edge: lit far wall, shaded near wall, floor. Light comes from the upper left
function galaxy_crater(o, x, y, r, cx, cy, PR) { var dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy), k = Math.max(0.16, Math.sqrt(Math.max(0, 1 - d * d / PR / PR))), an = Math.atan2(dy, dx) * 57.2958 + 90, e = r * 0.055; o.rim += galaxy_ell(x, y, r * 1.16, r * k * 1.16, an); o.lit += galaxy_ell(x + e, y + e * k, r, r * k, an); o.sh += galaxy_ell(x - e, y - e * k, r * 0.94, r * k * 0.93, an); o.fl += galaxy_ell(x + e * 1.4, y + (e * 1.4 + r * 0.06) * k, r * 0.72, r * k * 0.66, an); }
function galaxy_ell(x, y, a, b, an) { var c = Math.cos(an / 57.2958) * a, s = Math.sin(an / 57.2958) * a, t = 'A' + n1(a) + ' ' + n1(b) + ' ' + n1(an) + ' 1 0 '; return 'M' + PT(x - c, y - s) + t + PT(x + c, y + s) + t + PT(x - c, y - s) + 'Z'; }
// stars as round dots of a few sizes (a very short stroke with a round end stays round at any size)
function galaxy_dots() { var o = {}; return {p: function (c, x, y, r) { var w = [0.5, 0.8, 1.15, 1.6].reduce(function (b, v) { return Math.abs(v - r) < Math.abs(b - r) ? v : b; }), k = c + '|' + w; o[k] = (o[k] || '') + 'M' + n1(x) + ' ' + n1(y) + 'h.01'; }, out: function (L, op) { Object.keys(o).forEach(function (k) { var q = k.split('|'); q_k(L, o[k], q[0], q[1] * 2, 'opacity="' + op(+q[1]) + '"'); }); }}; }
// half of a flat ring from a0 to a1 times R (front: the near half), drawn round 0,0
function galaxy_half(R, a0, a1, q, front) { var s = front ? 0 : 1, o = R * a1, i = R * a0; return 'M' + PT(-o, 0) + 'A' + n1(o) + ' ' + n1(o * q) + ' 0 0 ' + s + ' ' + PT(o, 0) + 'L' + PT(i, 0) + 'A' + n1(i) + ' ' + n1(i * q) + ' 0 0 ' + (1 - s) + ' ' + PT(-i, 0) + 'Z '; }
var GALAXY_RINGS = [[1.3, 1.44, 3, 0.45], [1.47, 1.6, 1, 0.8], [1.6, 1.72, 0, 0.95], [1.72, 1.79, 2, 0.9], [1.79, 1.94, 0, 0.95], [1.94, 1.98, 1, 0.6], [2.05, 2.13, 2, 0.75], [2.13, 2.21, 1, 0.55]];
SCENES.galaxy = function (W, H, dk, rnd) {
  var ph = H > W, far = Lay(ph ? 13 : 18), refl = Lay(ph ? 6 : 8.5), mid = Lay(0), near = Lay(0), r = SR(1977), i, k, x, y, p;
  var sky = dk ? 'radial-gradient(130% 100% at 65% 55%,#1E1552 0%,#110C36 50%,#0B0820 100%)' : 'radial-gradient(130% 100% at 65% 55%,#FFFFFF 0%,#F1EDFD 45%,#E1D9F8 100%)';
  var A = ph ? [-60, H * 0.88] : [-60, H * 0.92], B = ph ? [W + 60, H * 0.2] : [W + 60, H * 0.02], dx = B[0] - A[0], dy = B[1] - A[1], dl = Math.hypot(dx, dy), u = [dx / dl, dy / dl], v = [-u[1], u[0]], bw = ph ? 105 : 150, deg = Math.atan2(dy, dx) * 57.2958;
  function wob(t) { return (Math.sin(t * 7 + 0.6) * 0.22 + Math.sin(t * 15 + 2) * 0.1) * bw; }
  function onB(t, o) { return [A[0] + dx * t + v[0] * (o + wob(t)), A[1] + dy * t + v[1] * (o + wob(t))]; }
  // the Milky Way: soft washes of color with no edges, then finer clouds, dark dust lanes down the middle and bright knots
  var wash = dk ? ['#7A4CFF', '#E05CB8', '#4A86F0', '#A05CF0'] : ['#B9A2FF', '#FFB0D6', '#9CCBFF', '#D6B4FF'];
  for (i = 0; i < 17; i++) { p = onB(i / 16, (r() - 0.5) * bw * 1.1); k = (i * 3 + (i % 5)) % 4; q_glow(far, p[0], p[1], bw * (1.3 + r() * 0.9), wash[k], dk ? 0.5 : 0.62, 0.62 + r() * 0.3); }
  q_glow(far, W * (ph ? 0.72 : 0.7), H * (ph ? 0.42 : 0.3), W * (ph ? 0.6 : 0.34), dk ? '#FF9AD0' : '#FFD2E2', dk ? 0.3 : 0.6, 0.6); q_glow(far, W * 0.1, H * (ph ? 0.12 : 0.24), W * 0.3, dk ? '#4C3AB8' : '#D9CCFF', dk ? 0.4 : 0.5); q_glow(far, W * 0.92, H * 0.86, W * 0.34, dk ? '#2E3A9C' : '#C9DCFF', dk ? 0.5 : 0.6);
  function puffs(n, w, a0, a1, c, o, e) { var d = '', j, g; for (var i = 0; i < n; i++) { var t = (i + r()) / n, q = onB(t, (r() - 0.5) * w + (e || 0)), s = lerp(a0, a1, r() * r()); for (j = 0; j < 3; j++) { g = [(r() - 0.5) * s * 2.2, (r() - 0.5) * s * 0.7]; d += q_blob(q[0] + u[0] * g[0] + v[0] * g[1], q[1] + u[1] * g[0] + v[1] * g[1], s * (0.8 + r() * 0.5), s * (0.42 + r() * 0.3), r, 8); } } q_p(refl, d, c, 'opacity="' + o + '"'); }
  puffs(ph ? 22 : 30, bw * 1.5, 26, 80, dk ? '#8A66F0' : '#C9B4FF', dk ? 0.16 : 0.26); puffs(ph ? 18 : 26, bw * 0.95, 20, 62, dk ? '#E884D0' : '#FFC2E0', dk ? 0.13 : 0.3, -bw * 0.16); puffs(ph ? 16 : 24, bw * 0.9, 18, 54, dk ? '#7CB4FF' : '#BBDCFF', dk ? 0.13 : 0.32, bw * 0.2); puffs(ph ? 20 : 30, bw * 0.5, 10, 32, dk ? '#F6DCFF' : '#FFFFFF', dk ? 0.15 : 0.45);
  // dust lanes: a broken dark river with side branches
  var ln = '', bx; for (i = 0; i < 44; i++) { var t = i / 43, gap = Math.sin(t * 19) + Math.sin(t * 8 + 1); if (gap < -1.2) continue; p = onB(t, Math.sin(t * 23) * bw * 0.1); var s0 = (8 + 15 * Math.abs(Math.sin(t * 11 + 1))) * (ph ? 0.7 : 1) * Math.min(1, 0.25 + (gap + 1.2) * 1.1); ln += q_blob(p[0], p[1], s0 * 2, s0 * 0.72, r, 9); if (i % 4 === 1) for (k = 1; k < 5; k++) { bx = onB(t + k * 0.011, (i % 8 === 1 ? -1 : 1) * k * bw * 0.075); ln += q_blob(bx[0], bx[1], s0 * (1.3 - k * 0.22), s0 * (0.62 - k * 0.1), r, 7); } } q_p(refl, ln, dk ? '#120A36' : '#A98CE0', 'opacity="' + (dk ? 0.62 : 0.3) + '"');
  // where the planets, moon and constellation are, so stars keep out of the way
  var m = ph ? [W * 0.2, H * 0.665, 22] : [W * 0.925, H * 0.165, 33], rx0 = W * (ph ? 0.64 : 0.76), ry0 = H * (ph ? 0.545 : 0.5), R = ph ? 47 : 66, tilt = -16, PR = ph ? 430 : 720, pcx = ph ? W * 0.12 : W * 0.24, pcy = ph ? H + PR - 128 : H + PR - 158;
  function busy(x, y, e) { return Math.hypot(x - m[0], y - m[1]) < m[2] + e || b1_inRing(x, y, rx0, ry0, R, e) || Math.hypot(x - pcx, y - pcy) < PR + e; }
  var sc = dk ? ['#E9E4FF', '#FFE6BC', '#BCD6FF', '#FFC9E4'] : ['#8C76E4', '#DE86B8', '#6C98E4', '#B07CE0'], S = galaxy_dots(), S2 = galaxy_dots();
  for (i = 0; i < (ph ? 430 : 760); i++) { var o = (r() + r() + r() - 1.5) * bw * 0.86; p = onB(r(), o); if (busy(p[0], p[1], 3)) continue; S.p(sc[r() < 0.6 ? 0 : 1 + Math.floor(r() * 3)], p[0], p[1], r() < 0.2 ? 0.8 + r() * 0.6 : 0.4 + r() * 0.35); }
  S.out(mid, function (w) { return w > 0.9 ? 0.95 : 0.62; });
  spread(0, 0, W, H, 40, 40, r, 1).forEach(function (c) { if (c.q > 0.6 || busy(c.x, c.y, 4)) return; S2.p(sc[c.k < 0.55 ? 0 : c.k < 0.75 ? 1 : c.k < 0.9 ? 2 : 3], c.x, c.y, 0.5 + c.r * c.r * 1.1); }); S2.out(mid, function () { return dk ? 0.85 : 0.7; });
  var gx = W * (ph ? 0.79 : 0.17), gy = H * (ph ? 0.1 : 0.29), gr = ph ? 38 : 66;
  // brighter stars with their own soft light (the engine lets them breathe)
  var br = []; spread(0, 0, W, H, ph ? 105 : 140, ph ? 120 : 140, r, 1).forEach(function (c) { if (c.q > 0.42 || busy(c.x, c.y, 16) || Math.hypot(c.x - gx, c.y - gy) < gr + 14) return; br.push({x: c.x, y: c.y, r: 1.3 + c.r * 1.2, c: Math.floor(c.k * 4) % 4}); }); if (ANIM) { ANIM.sparks = br; ANIM.sc = sc; } else br.forEach(function (s) { q_glow(mid, s.x, s.y, s.r * 7, sc[s.c], dk ? 0.6 : 0.45); q_p(mid, circ(s.x, s.y, s.r), dk ? '#FFFFFF' : sc[s.c]); });
  // a far spiral galaxy: a bright core and two winding arms of stars, tilted away from us
  q_g(mid, 'transform="translate(' + n1(gx) + ' ' + n1(gy) + ') rotate(-24) scale(1 0.42)"', function () { q_glow(mid, 0, 0, gr * 1.25, dk ? '#9A86FF' : '#BCA6FF', dk ? 0.42 : 0.6); var arm = '', w2 = ''; for (k = 0; k < 2; k++) { var up = [], lo = []; for (i = 0; i <= 26; i++) { var q = i / 26, th = k * Math.PI + q * 5.4, rr = gr * (0.12 + q * 0.86), w = gr * (0.1 + 0.07 * Math.sin(q * 3.1)) * (1 - q * 0.6); up.push([Math.cos(th) * (rr + w), Math.sin(th) * (rr + w)]); lo.unshift([Math.cos(th) * (rr - w), Math.sin(th) * (rr - w)]); } arm += q_smooth(up) + 'L' + q_smooth(lo).slice(1) + 'Z '; }
    q_p(mid, arm, dk ? '#B9A4FF' : '#A98EF4', 'opacity="' + (dk ? 0.3 : 0.4) + '"'); for (i = 0; i < 130; i++) { var q3 = Math.pow(r(), 0.8), th3 = (i % 2) * Math.PI + q3 * 5.4 + (r() - 0.5) * 0.5, r3 = gr * (0.12 + q3 * 0.86) + (r() - 0.5) * gr * 0.12, z = 0.4 + r() * 0.7; w2 += ell(Math.cos(th3) * r3, Math.sin(th3) * r3, z, z * 2); } q_p(mid, w2, dk ? '#F0E8FF' : '#7C5EDC', 'opacity="0.85"'); q_glow(mid, 0, 0, gr * 0.42, dk ? '#FFF2DC' : '#FFFFFF', 1); });
  // the Plough
  var cx0 = W * (ph ? 0.07 : 0.56), cy0 = ph ? H * 0.2 : H * 0.07, cs = ph ? 230 : 320, dip = [[0, 0.3], [0.18, 0.26], [0.33, 0.34], [0.47, 0.41], [0.53, 0.62], [0.76, 0.66], [0.8, 0.45], [0.47, 0.41]].map(function (p) { return [cx0 + p[0] * cs, cy0 + p[1] * cs * 0.7]; });
  if (ANIM) { ANIM.dip = dip; ANIM.cs = cs; } else { q_k(mid, pline(dip), dk ? '#C8BEFF' : '#6B4EE6', 1.1, 'opacity="' + (dk ? 0.45 : 0.35) + '"'); dip.slice(0, 7).forEach(function (p) { q_glow(mid, p[0], p[1], 10, dk ? '#FFF0D0' : '#C9A8FF', 0.8); q_p(mid, circ(p[0], p[1], 2.4), dk ? '#FFFFFF' : '#7A5EEA'); }); }
  // the moon
  var mc = dk ? ['#DCE8FF', '#A9C0EC', '#6F86C4', '#8CA4DA', '#C4D6F8', '#5E74B4'] : ['#FFFFFF', '#CFE0F8', '#A4BCE6', '#B9CFF0', '#F4F9FF', '#93ADDC']; q_glow(mid, m[0], m[1], m[2] * 3.6, dk ? '#A8C8FF' : '#B4D2FF', dk ? 0.5 : 0.75); q_clip(mid, circ(m[0], m[1], m[2]), function () { q_p(mid, circ(m[0], m[1], m[2]), q_rad(mid, m[0] - m[2] * 0.4, m[1] - m[2] * 0.42, m[2] * 1.7, [[0, mc[0]], [0.45, mc[1]], [1, mc[2]]])); var d = ''; [[-0.3, -0.3, 0.34, 0.24], [0.02, -0.02, 0.26, 0.2], [0.34, -0.42, 0.22, 0.18], [-0.48, 0.22, 0.2, 0.26]].forEach(function (g) { d += q_blob(m[0] + g[0] * m[2], m[1] + g[1] * m[2], g[2] * m[2], g[3] * m[2], r, 9); }); q_p(mid, d, mc[3], 'opacity="0.75"'); var c = {rim: '', lit: '', sh: '', fl: ''}; [[0.3, 0.3, 0.17], [-0.12, 0.52, 0.12], [0.55, -0.06, 0.1], [-0.6, -0.12, 0.08], [0.08, -0.62, 0.1], [0.12, 0.7, 0.07], [0.5, 0.5, 0.08], [-0.3, 0.1, 0.07]].forEach(function (g) { galaxy_crater(c, m[0] + g[0] * m[2], m[1] + g[1] * m[2], g[2] * m[2], m[0], m[1], m[2]); }); q_p(mid, c.lit, mc[4]); q_p(mid, c.sh, mc[5]); q_p(mid, c.fl, mc[3]);
    q_p(mid, circ(m[0], m[1], m[2] * 1.02), q_rad(mid, m[0] - m[2] * 0.5, m[1] - m[2] * 0.4, m[2] * 1.62, [[0, '#1A1450', 0], [0.62, '#1A1450', 0], [1, dk ? '#1A1450' : '#5A60B0', dk ? 0.75 : 0.42]])); });
  // the ringed planet: far half of the rings, the globe with its cloud belts, near half of the rings
  var rc = dk ? ['#D9B4EE', '#A98CE0', '#F2D6F6', '#7A62C4'] : ['#DDA8EA', '#BFA4F2', '#F6CFEA', '#A894EA'], Q = 0.27, tr = 'transform="translate(' + n1(rx0) + ' ' + n1(ry0) + ') rotate(' + tilt + ')"', all = '';
  q_glow(mid, rx0, ry0, R * 3, dk ? '#C884F4' : '#FFC4E0', dk ? 0.4 : 0.6);
  q_g(mid, tr, function () { GALAXY_RINGS.forEach(function (g) { var d = galaxy_half(R, g[0], g[1], Q, 0); all += d; d += galaxy_half(R, g[0], g[1], Q, 1); q_p(mid, d, rc[g[2]], 'opacity="' + g[3] + '"'); }); q_clip(mid, all, function () { q_p(mid, rect(-R * 2.3, -R, R * 4.6, R), q_lin(mid, 0, -R * 0.62, 0, 0, [[0, dk ? '#160E40' : '#7C5EB8', dk ? 0.5 : 0.3], [1, dk ? '#160E40' : '#7C5EB8', 0]])); [1, 0.93].forEach(function (g) { q_p(mid, ell(R * 0.62, -R * 0.12, R * 0.92 * g, R * 0.86 * g), q_lin(mid, 0, -R * 0.34, 0, -R * 0.03, [[0, dk ? '#0E0830' : '#6A4CA0', dk ? 0.45 : 0.24], [1, dk ? '#0E0830' : '#6A4CA0', 0]])); }); }); });
  q_g(near, tr, function () { var gc = dk ? ['#A97CF0', '#7C54D4', '#C79AF6', '#8A60E0', '#E4B6F4', '#6E48C6', '#B486F0', '#5E3CB0'] : ['#FBC4D0', '#F0A2B8', '#FFDFD8', '#F4B0C2', '#FFF0E2', '#E890B0', '#F9BECC', '#DC84AC'];
    q_clip(near, circ(0, 0, R), function () { q_p(near, circ(0, 0, R + 1), gc[0]); var la = [-90, -58, -44, -30, -22, -8, 2, 13, 21, 34, 46, 62, 90], c = Math.sqrt(1 - Q * Q); for (var b = 0; b < la.length - 1; b++) { var a0 = la[b] * Math.PI / 180, a1 = la[b + 1] * Math.PI / 180, L = function (a) { var e = [], rr = R * Math.cos(a), yy = R * Math.sin(a) * (Math.abs(a) > 1.5 ? 1.2 : c); for (var j = 0; j <= 14; j++) { var th = Math.PI * j / 14; e.push([-Math.cos(th) * rr * 1.02, yy + Math.sin(th) * rr * Q + Math.sin(j * 1.9 + a * 9) * R * 0.012]); } e.unshift([-R * 1.2, e[0][1]]); e.push([R * 1.2, e[15][1]]); return e; }; q_p(near, q_smooth(L(a0)) + 'L' + q_smooth(L(a1).reverse()).slice(1) + 'Z', gc[[5, 1, 0, 3, 2, 4, 1, 2, 0, 3, 1, 7][b]]); }
      // a storm and a few curls in the belts
      q_p(near, ell(-R * 0.26, R * 0.56, R * 0.17, R * 0.09), gc[4]); q_p(near, ell(-R * 0.26, R * 0.565, R * 0.11, R * 0.05), gc[5]); var cu = ''; [[0.3, -0.2, 0.2], [-0.42, -0.34, 0.17], [0.1, 0.36, 0.22], [0.5, 0.18, 0.14], [-0.5, 0.2, 0.16]].forEach(function (g) { cu += 'M' + PT(g[0] * R - g[2] * R, g[1] * R) + 'q' + PT(g[2] * R * 0.7, -R * 0.05) + ' ' + PT(g[2] * R * 1.3, R * 0.01) + 't' + PT(g[2] * R * 0.7, -R * 0.01); }); q_k(near, cu, gc[4], n1(R * 0.02), 'opacity="0.36"');
      // the rings' shadow across the globe, then the shade of its night side
      q_p(near, 'M' + PT(-R * 1.1, -R * 0.12) + 'Q' + PT(0, R * 0.3) + ' ' + PT(R * 1.1, -R * 0.12) + 'L' + PT(R * 1.1, R * 0.02) + 'Q' + PT(0, R * 0.46) + ' ' + PT(-R * 1.1, R * 0.02) + 'Z', dk ? '#2A1470' : '#8E3E72', 'opacity="' + (dk ? 0.36 : 0.22) + '"');
      q_p(near, circ(0, 0, R + 1), q_rad(near, -R * 0.52, -R * 0.36, R * 1.62, [[0, '#FFFFFF', dk ? 0.1 : 0.18], [0.3, '#FFFFFF', 0], [0.55, dk ? '#0C0634' : '#7A3478', 0], [1, dk ? '#0C0634' : '#7A3478', dk ? 0.86 : 0.55]])); });
    q_clip(near, circ(0, 0, R), function () { GALAXY_RINGS.forEach(function (g) { q_p(near, galaxy_half(R, g[0], g[1], Q, 1), rc[g[2]], 'opacity="' + g[3] + '"'); }); }); q_k(near, 'M' + PT(-R * 1.94, 0) + 'A' + n1(R * 1.94) + ' ' + n1(R * 1.94 * Q) + ' 0 0 0 ' + PT(R * 1.94, 0), '#FFFFFF', n1(R * 0.012), 'opacity="0.3"'); });
  // the near world in the corner: air glowing along its edge, plains and craters seen flatter toward the horizon
  var pc = dk ? ['#8E78E8', '#4E3CA4', '#2A1D6A', '#170F42', '#3A2A88', '#9C88F0', '#1C1250', '#2C2070'] : ['#FFFFFF', '#DCD0FA', '#BBA8EE', '#9C88DC', '#B4A2EA', '#FAF6FF', '#957FD6', '#B09CE8'];
  q_p(mid, circ(pcx, pcy, PR * 1.14), q_rad(mid, pcx, pcy, PR * 1.14, [[0.872, dk ? '#9C86FF' : '#A48CFF', dk ? 0.85 : 0.75], [0.9, dk ? '#8A6CF6' : '#B49EFF', dk ? 0.42 : 0.42], [0.945, dk ? '#7A5CF0' : '#C4B2FF', 0.14], [1, '#8A6CF6', 0]]));
  q_clip(near, circ(pcx, pcy, PR), function () { q_p(near, rect(-10, pcy - PR - 5, W + 20, H), q_rad(near, pcx - PR * 0.12, pcy + PR * 0.02, PR * 1.02, [[0.7, pc[3]], [0.86, pc[2]], [0.95, pc[1]], [1, pc[0]]]));
    var pl = '', pd = '', c = {rim: '', lit: '', sh: '', fl: ''}, big = [], tries = 0; function squash(x, y) { return Math.max(0.16, Math.sqrt(Math.max(0, 1 - (Math.hypot(x - pcx, y - pcy) / PR) * (Math.hypot(x - pcx, y - pcy) / PR)))); }
    for (i = 0; i < (ph ? 7 : 12); i++) { x = r() * Math.min(W, pcx + PR * 0.66); y = pcy - Math.sqrt(Math.max(0, PR * PR - (x - pcx) * (x - pcx))); y += 14 + r() * (H - y); var an = Math.atan2(y - pcy, x - pcx) * 57.2958 + 90, w = (40 + r() * 90) * (ph ? 0.7 : 1), kk = squash(x, y), bl = (function () { var e = [], n = 11; for (var j = 0; j < n; j++) { var a = j / n * 6.283, z = 0.72 + r() * 0.5; e.push([Math.cos(a) * w * z, Math.sin(a) * w * kk * 0.72 * z]); } return q_smooth(e, true); })(); q_g(near, 'transform="translate(' + n1(x) + ' ' + n1(y) + ') rotate(' + n1(an) + ')"', function () { q_p(near, bl, pc[i % 3 ? 4 : 7], 'opacity="0.45"'); q_g(near, 'transform="translate(' + n1(w * 0.08) + ' ' + n1(w * kk * 0.08) + ') scale(0.7)"', function () { q_p(near, bl, pc[7], 'opacity="0.32"'); }); }); }
    while (big.length < (ph ? 34 : 66) && tries++ < 900) { x = r() * Math.min(W, pcx + PR * 0.72); var ye = pcy - Math.sqrt(Math.max(0, PR * PR - (x - pcx) * (x - pcx))); if (ye > H) continue; y = ye + 3 + r() * (H + 10 - ye); var cr = (big.length < 3 ? 30 + r() * 16 : big.length < 12 ? 11 + r() * 12 : 2.4 + r() * 6) * (ph ? 0.72 : 1); if (y - ye < cr * 0.5) continue; if (big.some(function (g) { return Math.hypot(g[0] - x, (g[1] - y) * 1.5) < g[2] + cr + 3; })) continue; big.push([x, y, cr]); galaxy_crater(c, x, y, cr, pcx, pcy, PR); }
    q_p(near, c.rim, pc[5], 'opacity="0.22"'); q_p(near, c.lit, pc[5], 'opacity="' + (dk ? 0.62 : 0.9) + '"'); q_p(near, c.sh, pc[6], 'opacity="0.9"'); q_p(near, c.fl, pc[7]);
    // the side turned from the light falls into shade
    q_p(near, rect(-10, pcy - PR - 5, W + 20, H), q_lin(near, pcx - PR * 0.2, pcy - PR, pcx + PR * 0.74, pcy - PR * 0.5, [[0, dk ? '#0A0626' : '#6A52B8', 0], [0.45, dk ? '#0A0626' : '#6A52B8', dk ? 0.16 : 0.08], [1, dk ? '#0A0626' : '#6A52B8', dk ? 0.72 : 0.42]])); });
  q_k(near, 'M' + PT(pcx - PR * 0.98, pcy - PR * 0.2) + ' A' + PR + ' ' + PR + ' 0 0 1 ' + PT(pcx + PR * 0.98, pcy - PR * 0.2), q_lin(near, pcx - PR * 0.4, 0, pcx + PR * 0.7, 0, [[0, dk ? '#E4DAFF' : '#FFFFFF', 0.95], [0.5, dk ? '#C4B2FF' : '#FFFFFF', 0.85], [1, dk ? '#8A70F0' : '#FFFFFF', 0.25]]), 2.4);
  var ss = ph ? [W * 0.9, H * 0.4] : [W * 0.6, H * 0.36], sl = ph ? 110 : 170;
  if (ANIM) { ANIM.ring = [rx0, ry0, R]; ANIM.planet = [pcx, pcy, PR]; ANIM.moon = m; ANIM.ss = [ss[0], ss[1], sl]; }
  else { q_p(mid, poly([[ss[0], ss[1] - 2], [ss[0] + sl * 0.88, ss[1] - sl * 0.47], [ss[0], ss[1] + 2]]), q_lin(mid, ss[0], ss[1], ss[0] + sl * 0.88, ss[1] - sl * 0.47, [[0, dk ? '#FFF5E6' : '#8C6EF0', 0.9], [1, dk ? '#FFF5E6' : '#8C6EF0', 0]])); q_glow(mid, ss[0], ss[1], 11, dk ? '#FFF6E6' : '#A58CFF', 0.9); q_p(mid, circ(ss[0], ss[1], 2.6), dk ? '#FFFFFF' : '#7A5EEA'); }
  return {sky: sky, far: far, refl: refl, mid: mid, near: near};
};

// 5. Northern Lights
function pad(x, y, r, a0) { var pts = [[x, y]]; for (var i = 0; i <= 26; i++) { var a = a0 + 0.3 + i / 26 * (Math.PI * 2 - 0.6); pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } return poly(pts); }
// Koi seen from above. Half width of the body along its length (0 nose, 1 tail root), in body lengths
var UIC = {"balloons":{"L":["#2F6E9E","#1E4A73","rgba(255,255,255,0.84)","#1B2B3A","#566878","#B8483A","#B8483A","#C9692E","#FFFFFF"],"D":["#2A2556","#16132F","rgba(26,22,50,0.78)","#F3EEFA","#B5ABCB","#F2A25C","#F2A25C","#F7C27A","#1D1733"]}};
var PAL = {"galaxy":{"L":{"bg":"#F3F1FC","sf":"#FFFFFF","ink":"#1E1740","mu":"#625A8A","ln":"#DDD8F3","ac":"#6B4EE6","bf":"#FFFFFF","spine":"linear-gradient(180deg,#3A2A8A,#1A1248)","bt":"linear-gradient(135deg,#6B4EE6,#C04EE6)"},"D":{"bg":"#0B0820","sf":"#151036","ink":"#ECE8FF","mu":"#A49CD6","ln":"#2C2560","ac":"#9D86FF","bf":"#FFFFFF","spine":"linear-gradient(180deg,#2A1F6B,#06041A)","bt":"linear-gradient(135deg,#6B4EE6,#C04EE6)"}}};
function hexA(c, a) { if (!/^#[0-9A-Fa-f]{6}$/.test(c)) return c; var n = parseInt(c.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
function buildScene(theme, mode, device) {
  var desk = device !== 'phone', W = desk ? 1280 : 390, H = desk ? 800 : 844, bw = desk ? W - 80 : W, bh = H, dk = mode === 'dark';
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var fn = SCENES[theme] || SCENES.balloons, s = fn(bw, bh, dk, SR(seed + (desk ? 7 : 13))), u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0);
  return {W: W, H: H, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: (-40) + ' ' + (-40) + ' ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf,
       ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'} :
       {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'}};
}


// engines_seed.js
var ENGINES = {};
// How many pixels one unit of the scene covers on this screen (the app says so before it makes an engine). The pictures an engine
// draws once and then moves about are made at least that fine: made coarser, they looked blurry on sharp and on big screens
var PXS = 2;
function setScale(s) { PXS = Math.max(1, Math.min(4, s || 2)); }
function hiK(k) { return Math.max(k || 1, PXS); }
function hash(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  // animation engines

function b1_cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
function b1_ss(x) { x = b1_cl(x); return x * x * (3 - 2 * x); }
// 0 before a, eases up to 1 by b, holds until c, eases down to 0 by d
function b1_glow(c, col, a) { var g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, rgba(col, a)); g.addColorStop(0.45, rgba(col, a * 0.45)); g.addColorStop(1, rgba(col, 0)); return g; }
function b1_dot(c, g, x, y, r) { c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }
// pixel density of a canvas the app hands us
ENGINES.galaxy = function (A, v, dk) {
  var W = v.bw, H = v.bh, ph = !v.desk, i;
  var SC = A.sc, gSp = null;
  var sparks = (A.sparks || []).map(function (s, j) { return {x: s.x, y: s.y, r: s.r, c: s.c, w: 0.5 + hash(j + 0.4) * 0.7, ph: hash(j + 2.7) * 6.28}; });
  var mo = A.moon || [-1e4, -1e4, 0], rg = A.ring, pw = A.planet, tw = []; for (i = 0; i < (ph ? 18 : 34); i++) { var tx = hash(i + 11.1) * W, ty = hash(i + 12.7) * H; if (Math.hypot(tx - mo[0], ty - mo[1]) < mo[2] + 10 || (rg && b1_inRing(tx, ty, rg[0], rg[1], rg[2], 8)) || (pw && Math.hypot(tx - pw[0], ty - pw[1]) < pw[2] + 8)) continue; tw.push({x: tx, y: ty, w: 0.4 + hash(i + 13.3) * 0.6, ph: hash(i + 14.9) * 6.28, r: 1 + hash(i + 15.2) * 0.8}); }
  var dip = A.dip, cs = A.cs, NDP = dip.length, cLine = dk ? 'rgba(200,190,255,0.4)' : 'rgba(107,78,230,0.3)', cDot = dk ? '#FFFFFF' : '#7A5EEA', cLit = dk ? '#FFE9B8' : '#B05AE0';
  var piv = [dip[0][0] + 0.64 * cs, dip[0][1] + (0.53 - 0.3) * cs * 0.7], flare = new Float32Array(NDP), gStar = null, gHead = null, gTail = null;
  var lipIdx = 6, SL = A.ss ? A.ss[2] : 170;
  var shoot = [], nextShoot = 2.5, dust = [], act = null, queue = 0, ringClip = null;

  var cDust = dk ? ['#FFE9B8', '#FFFFFF', '#FFC6E8', '#C9BCFF'] : ['#8C74F0', '#E28AC6', '#6B4EE6', '#B59CFF'];
  function tilt(u) { return 0.42 * (b1_ss((u - 1.2) / 0.8) - b1_ss((u - 3.9) / 1.0)); }
  function tp(p, ang) { var c = Math.cos(ang), s = Math.sin(ang), dx = p[0] - piv[0], dy = p[1] - piv[1]; return [piv[0] + dx * c - dy * s, piv[1] + dx * s + dy * c]; }
  function spawnShoot(t, big) { var x = ph ? W * (0.35 + Math.random() * 0.65) : W * (0.62 + Math.random() * 0.38), y = ph ? H * (0.38 + Math.random() * 0.3) : H * (0.03 + Math.random() * 0.45), ang = Math.PI - (0.42 + Math.random() * 0.25);
    var v = ph ? 320 : 460; shoot.push({x: x, y: y, ang: ang, t0: t, v: v, life: Math.max(1.6, W * (ph ? 0.75 : 0.62) / v), L: SL * (big ? 1.2 : 0.8 + Math.random() * 0.4)}); }
  function start(t) { act = {t0: t, lit: 0}; }
  var api = {
    step: function (dt, t, f) {
      nextShoot -= dt * f.s; if (nextShoot <= 0) { nextShoot = 5 + Math.random() * 5; spawnShoot(t); }
      shoot = shoot.filter(function (S) { return t - S.t0 < S.life; });
      for (var j = 0; j < NDP; j++) flare[j] = Math.max(0, flare[j] - dt * 0.8);
      if (act) { var u = t - act.t0, prog = u / 1.3 * (NDP - 1);
        while (act.lit <= prog && act.lit < NDP) flare[act.lit++] = 1;
        var ang = tilt(u);
        if (u > 1.75 && u < 3.7) { var lip = tp(dip[lipIdx], ang); for (var q = 0; q < 3; q++) if (Math.random() < dt * 18) dust.push({x: lip[0] + (Math.random() - 0.5) * 5, y: lip[1] + 2, vx: 10 + Math.random() * 14, vy: 30 + Math.random() * 16, t0: t, c: cDust[Math.floor(Math.random() * 4)], r: 1.8 + Math.random() * 2.6, ph: Math.random() * 6}); }
        if (u > 5) { act = null; if (queue > 0) { queue--; start(t); } } }
      dust.forEach(function (d) { d.vy += 60 * dt; d.vx *= 1 - dt * 0.4; d.x += d.vx * dt; d.y += d.vy * dt; });
      dust = dust.filter(function (d) { return t - d.t0 < 2.8; });
    },
    draw: function (ca, cb, t, f) {
      var j, u = act ? t - act.t0 : 99, ang = act ? tilt(u) : 0, pts = [];
      for (j = 0; j < NDP; j++) pts.push(ang ? tp(dip[j], ang) : dip[j]);
      ca.lineCap = 'round'; ca.strokeStyle = cLine; ca.lineWidth = 1.2; ca.beginPath(); ca.moveTo(pts[0][0], pts[0][1]); for (j = 1; j < NDP; j++) ca.lineTo(pts[j][0], pts[j][1]); ca.stroke();
      if (act) { var prog = Math.min(NDP - 1, u / 1.3 * (NDP - 1)), la = 1 - b1_cl((u - 3.8) / 1.2);
        if (la > 0) { ca.strokeStyle = rgba(cLit, 0.85 * la); ca.lineWidth = 2.2; ca.beginPath(); ca.moveTo(pts[0][0], pts[0][1]); for (j = 1; j <= Math.floor(prog); j++) ca.lineTo(pts[j][0], pts[j][1]); var fk = prog - Math.floor(prog), jj = Math.floor(prog); if (jj < NDP - 1) ca.lineTo(pts[jj][0] + (pts[jj + 1][0] - pts[jj][0]) * fk, pts[jj][1] + (pts[jj + 1][1] - pts[jj][1]) * fk); ca.stroke(); } }
      if (!gStar) { gStar = b1_glow(ca, dk ? '#FFF0D0' : '#C9A8FF', 0.8); gHead = b1_glow(ca, dk ? '#FFF6E6' : '#A58CFF', 0.9); gTail = ca.createLinearGradient(0, 0, 1, 0); gTail.addColorStop(0, dk ? 'rgba(255,245,230,0.85)' : 'rgba(140,110,240,0.7)'); gTail.addColorStop(1, dk ? 'rgba(255,245,230,0)' : 'rgba(140,110,240,0)'); }
      for (j = 0; j < NDP - 1; j++) { var p = pts[j], lit = act ? b1_cl(Math.min(1, u / 1.3 * (NDP - 1) - j + 1)) * (1 - b1_cl((u - 3.8) / 1.2)) : 0, tw0 = 0.75 + 0.25 * Math.sin(t * 1.1 + j * 1.9);
        if (flare[j] > 0 || lit > 0) b1_dot(ca, gStar, p[0], p[1], 8 + 14 * flare[j] + 4 * lit);
        ca.fillStyle = lit > 0.5 ? cLit : cDot; ca.globalAlpha = Math.min(1, tw0 + lit); ca.beginPath(); ca.arc(p[0], p[1], 2.4 + flare[j] * 1.5, 0, 7); ca.fill(); ca.globalAlpha = 1; }
      ca.save(); if (rg && (shoot.length || dust.length)) { if (!ringClip) { ringClip = new Path2D(); ringClip.rect(-10, -10, W + 20, H + 20); ringClip.addPath(new Path2D(rotEll(rg[0], rg[1], rg[2] * 2.21 + 2, rg[2] * 0.63 + 2, -16))); } ca.clip(ringClip, 'evenodd'); }
      shoot.forEach(function (S) { var a = t - S.t0, k = a / S.life, x = S.x + Math.cos(S.ang) * S.v * a, y = S.y + Math.sin(S.ang) * S.v * a, L = S.L * Math.min(1, k * 3) * (1 - 0.5 * k), al = Math.min(1, k * 8) * (1 - b1_ss((k - 0.72) / 0.28));
        ca.save(); ca.globalAlpha = al; ca.translate(x, y); ca.rotate(S.ang + Math.PI); ca.save(); ca.scale(L, 1); ca.fillStyle = gTail; ca.beginPath(); ca.moveTo(0, -2.2); ca.lineTo(1, 0); ca.lineTo(0, 2.2); ca.closePath(); ca.fill(); ca.restore(); b1_dot(ca, gHead, 0, 0, 9); ca.fillStyle = dk ? '#FFFFFF' : '#7A5EEA'; ca.beginPath(); ca.arc(0, 0, 2.6, 0, 7); ca.fill(); ca.restore(); });
      dust.forEach(function (d) { var a = t - d.t0, al = Math.min(1, a * 4) * (1 - b1_ss((a - 1.5) / 1.3)), tw1 = 0.6 + 0.4 * Math.sin(t * 9 + d.ph); ca.globalAlpha = al * tw1; b1_dot(ca, gStar, d.x, d.y, d.r * (dk ? 4 : 2.6)); ca.fillStyle = d.c; ca.beginPath(); ca.arc(d.x, d.y, d.r * 0.62, 0, 7); ca.fill(); });
      ca.globalAlpha = 1; ca.restore();
      // bright stars breathe: a round core in its own soft light
      if (!gSp) gSp = SC.map(function (c) { return b1_glow(ca, c, dk ? 0.75 : 0.6); });
      sparks.forEach(function (s) { var k = 0.5 + 0.5 * Math.sin(t * s.w + s.ph); ca.globalAlpha = 0.55 + 0.45 * k; b1_dot(ca, gSp[s.c], s.x, s.y, s.r * (dk ? 6 + 3 * k : 4.4 + 2 * k)); ca.globalAlpha = 0.75 + 0.25 * k; ca.fillStyle = dk ? '#FFFFFF' : SC[s.c]; ca.beginPath(); ca.arc(s.x, s.y, s.r, 0, 7); ca.fill(); });
      tw.forEach(function (s) { var a = Math.pow(Math.max(0, Math.sin(t * s.w + s.ph)), 6); if (a < 0.04) return; ca.globalAlpha = a * (dk ? 0.9 : 0.6); b1_dot(ca, gSp[0], s.x, s.y, s.r * 5); ca.fillStyle = dk ? '#FFFFFF' : '#9A82F2'; ca.beginPath(); ca.arc(s.x, s.y, s.r, 0, 7); ca.fill(); });
      ca.globalAlpha = 1;
    },
    finish: function (t) { if (act) queue = Math.min(queue + 1, 2); else start(t); }
  };
  return api;
};

// 5. Northern Lights

// 5. Northern Lights
function setAnim(a) { ANIM = a; }
// buildScene at any size
// ---- founder themes: made by scripts/founder-scenes.js from pack-src/founder-scenes (don't edit by hand) ----
function buildSceneAt(theme, dk, bw, bh, desk) {
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var s = SCENES[theme](bw, bh, dk, SR(seed + (desk ? 7 : 13)));
  var u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0), sh = dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', ln = dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)';
  return {W: bw, H: bh, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: '-40 -40 ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf, ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'} :
      {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'}};
}
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, setScale: setScale, UIC: UIC};
})(),
(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function circ(x, y, r) { return 'M' + PT(x - r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + 2 * n1(r) + ' 0 a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + -2 * n1(r) + ' 0 '; }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + 2 * n1(rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + -2 * n1(rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function rotp(pts, cx, cy, ang) { var a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(function (p) { return [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]; }); }
function rotEll(x, y, rx, ry, ang) { var pts = []; for (var i = 0; i < 22; i++) { var t = i / 22 * Math.PI * 2; pts.push([rx * Math.cos(t), ry * Math.sin(t)]); } return poly(rotp(pts, x, y, ang)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) { var a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16); var r = Math.round(lerp(a >> 16, b >> 16, t)), g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t)), bl = Math.round(lerp(a & 255, b & 255, t)); return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1); }
// Even, jittered spread over an area
function spread(x0, y0, w, h, cw, ch, rnd, jit) { var nx = Math.max(1, Math.round(w / cw)), ny = Math.max(1, Math.round(h / ch)), gx = w / nx, gy = h / ny, out = []; for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var sh = (j % 2) ? gx * 0.25 : -gx * 0.25; out.push({x: x0 + (i + 0.5) * gx + sh * 0.6 + (rnd() - 0.5) * gx * jit, y: y0 + (j + 0.5) * gy + (rnd() - 0.5) * gy * jit, r: rnd(), q: rnd(), k: rnd(), i: i, j: j}); } return out; }
function below(pts, bottom) { return poly(pts.concat([[pts[pts.length - 1][0], bottom], [pts[0][0], bottom]])); }
function E() { return {d: '', c: 'none'}; }
function S() { return {d: '', c: 'none', w: 1}; }
// Fills a..h, then the extra fills i..p (drawn after h, before the strokes), then strokes s and t
function Lay(blur) { return {blur: blur, a: E(), b: E(), c: E(), d: E(), e: E(), f: E(), g: E(), h: E(), i: E(), j: E(), k: E(), l: E(), m: E(), n: E(), o: E(), p: E(), s: S(), t: S()}; }
function add(L, k, d, c) { L[k].d += d; if (c) L[k].c = c; }
var ANIM = null;
var SCENES = {};

// ---- quality kit (q_): drawing helpers for redrawn scenes. A layer's raw markup is drawn after its a..p, s and t slots, in the order it is added, with as many fills as needed ----
var q_base = 'q' + (typeof self !== 'undefined' ? (self.SBqn = (self.SBqn || 0) + 1).toString(36) : '') + 'z', q_num = 0;
function q_id() { return q_base + (++q_num); }
function q_p(L, d, c, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="' + c + '"' + (x ? ' ' + x : '') + '/>'; }
function q_k(L, d, c, w, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (x ? ' ' + x : '') + '/>'; }
// what a layer holds so far, as markup (its slots, then its raw markup), leaving it empty
function q_take(L) { var o = ''; 'abcdefghijklmnop'.split('').forEach(function (k) { if (L[k].d) { o += '<path d="' + L[k].d + '" fill="' + L[k].c + '"/>'; L[k] = E(); } }); ['s', 't'].forEach(function (k) { if (L[k].d) { o += '<path d="' + L[k].d + '" fill="none" stroke="' + L[k].c + '" stroke-width="' + L[k].w + '" stroke-linecap="round" stroke-linejoin="round"/>'; L[k] = S(); } }); o += L.raw || ''; L.raw = ''; return o; }
// everything in G goes under what L holds (G: a Lay(0) of its own, drawn with the q_ helpers); q_flat(L) turns L's slots into raw markup, so what is added next lies over them
function q_flat(L) { L.raw = q_take(L); }
function q_g(L, attrs, fn) { L.raw = (L.raw || '') + '<g ' + attrs + '>'; fn(); L.raw += '</g>'; }
function q_stops(st) { return st.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join(''); }
// a gradient in scene units: returns the fill to pass to q_p (or to add, for a slot of the same layer). stops: [[0, '#hex', opacity], ...]
function q_lin(L, x1, y1, x2, y2, st) { var i = q_id(); L.raw = (L.raw || '') + '<linearGradient id="' + i + '" gradientUnits="userSpaceOnUse" x1="' + n1(x1) + '" y1="' + n1(y1) + '" x2="' + n1(x2) + '" y2="' + n1(y2) + '">' + q_stops(st) + '</linearGradient>'; return 'url(#' + i + ')'; }
function q_rad(L, x, y, r, st, ky) { var i = q_id(); L.raw = (L.raw || '') + '<radialGradient id="' + i + '" gradientUnits="userSpaceOnUse" cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + n1(r) + '"' + (ky ? ' gradientTransform="translate(0 ' + n1(y * (1 - ky)) + ') scale(1 ' + ky + ')"' : '') + '>' + q_stops(st) + '</radialGradient>'; return 'url(#' + i + ')'; }
// a soft light with no edge (use it in place of a blurred disc). ky flattens it (light on the ground)
function q_glow(L, x, y, r, c, a, ky) { q_p(L, ell(x, y, r, r * (ky || 1)), q_rad(L, x, y, r, [[0, c, a], [0.18, c, a * 0.72], [0.4, c, a * 0.36], [0.68, c, a * 0.1], [1, c, 0]], ky)); }
// the sun or the moon in the sky's own background: a sharp disc (c: 'r,g,b', or '' for none) of radius r in a glow (g: 'r,g,b', a: how strong) that fades to nothing at R
function q_clip(L, d, fn) { var i = q_id(); L.raw = (L.raw || '') + '<clipPath id="' + i + '"><path d="' + d + '"/></clipPath>'; q_g(L, 'clip-path="url(#' + i + ')"', fn); }
// a smooth curve through points (closed or open), as path data
function q_smooth(p, closed) { var n = p.length, d = 'M' + PT(p[0][0], p[0][1]); function g(i) { return closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; }
  for (var i = 0; i < (closed ? n : n - 1); i++) { var a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2); d += 'C' + PT(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6) + ' ' + PT(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6) + ' ' + PT(c[0], c[1]); } return d + (closed ? 'Z ' : ' '); }
// a leafy outline: bumps of uneven size round an ellipse (foliage, bushes, moss)
function q_moon(L, x, y, r, c, ga) { if (c.g) q_glow(L, x, y, r * 5, c.g, ga || 0.4); q_p(L, circ(x, y, r), q_rad(L, x - r * 0.25, y - r * 0.25, r * 1.3, [[0, c.f], [0.7, c.f], [1, c.s]])); var d = ''; [[-0.3, -0.34, 0.3, 0.24], [0.06, -0.42, 0.2, 0.15], [0.26, -0.16, 0.2, 0.17], [-0.44, 0.06, 0.2, 0.28], [0.44, 0.1, 0.14, 0.18], [-0.12, 0.34, 0.15, 0.1], [0.1, 0.62, 0.1, 0.06]].forEach(function (m) { d += rotEll(x + m[0] * r, y + m[1] * r, m[2] * r, m[3] * r, m[0] * 40); }); q_p(L, d, c.s, 'opacity="0.55"'); }
// ---- end of quality kit ----


// scenes_b1.js
function b2_y(base, waves, x) { var y = base; for (var k = 0; k < waves.length; k++) y += waves[k][0] * Math.sin(x / waves[k][1] + waves[k][2]); return y; }
function b2_ridge(W, base, waves, step) { var pts = []; for (var x = -60; x <= W + 60; x += step) pts.push([x, b2_y(base, waves, x)]); return pts; }
function forest_tier(x, yt, yb, wl, wr, n, u0, u1, sag, dent, rnd) { var tips = [], i, h = yb - yt; for (i = 0; i <= n; i++) { var u = lerp(u0, u1, i / n) + (i && i < n ? (rnd() - 0.5) * 0.5 * (u1 - u0) / n : 0), w = u < 0 ? wl : wr, e = 1 - (i && i < n ? rnd() * 0.12 : 0); tips.push([x + u * w * e, yb + (1 - u * u) * sag * (0.75 + rnd() * 0.5) - Math.abs(u) * h * 0.04]); }
  var d = 'M' + PT(x + (u0 + u1) * 0.02 * wr, yt) + 'Q' + PT(lerp(x, tips[0][0], 0.45), lerp(yt, tips[0][1], 0.72)) + ' ' + PT(tips[0][0], tips[0][1]); for (i = 1; i <= n; i++) { var p = tips[i - 1], q = tips[i], vx = (p[0] + q[0]) / 2, vy = Math.min(p[1], q[1]) - dent * (0.7 + rnd() * 0.5); d += 'Q' + PT(lerp(p[0], vx, 0.75), lerp(p[1], vy, 0.35)) + ' ' + PT(vx, vy) + 'Q' + PT(lerp(vx, q[0], 0.25), lerp(vy, q[1], 0.65)) + ' ' + PT(q[0], q[1]); }
  return d + 'Q' + PT(lerp(x, tips[n][0], 0.45), lerp(yt, tips[n][1], 0.72)) + ' ' + PT(x + (u0 + u1) * 0.02 * wr, yt) + 'Z '; }
// a fir on (x, y), h tall, as a list of flat parts [path, colour]. c: {trunk, trunkL, dark, mid, lit}; s: the side the light comes from (-1 left, 1 right)
function forest_fir(x, y, h, w, s, rnd, c) { var n = Math.max(8, Math.min(17, Math.round(6 + h / 36))), o = [], i, j, tw = h * 0.016 + 1.2, st = [], sum = 0;
  if (h > 200) o.push(['M' + PT(x - tw * 1.2, y - h * 0.03) + 'Q' + PT(x - tw * 1.7, y - 3) + ' ' + PT(x - tw * 3.4, y + 1.5) + 'Q' + PT(x - tw * 2, y + 4) + ' ' + PT(x - tw * 1.1, y + 2) + 'Q' + PT(x - tw * 0.4, y + 5) + ' ' + PT(x + tw * 0.5, y + 2.4) + 'Q' + PT(x + tw * 1.8, y + 5.4) + ' ' + PT(x + tw * 3.2, y + 2.6) + 'Q' + PT(x + tw * 1.8, y - 3) + ' ' + PT(x + tw * 1.2, y - h * 0.03) + 'Z', c.trunk]);
  o.push([poly([[x - tw * 1.9, y + 2], [x - tw, y - h * 0.05], [x - tw * 0.8, y - h * 0.2], [x + tw * 0.8, y - h * 0.2], [x + tw, y - h * 0.05], [x + tw * 2, y + 2]]), c.trunk], [poly([[x + s * tw * 1.8, y + 1.5], [x + s * tw * 0.95, y - h * 0.05], [x + s * tw * 0.8, y - h * 0.2], [x + s * tw * 0.2, y - h * 0.2], [x + s * tw * 0.35, y - h * 0.05], [x + s * tw * 0.8, y + 1.5]]), c.trunkL]);
  for (i = 0; i < n; i++) { var g = 0.42 + i / n * 0.95 + rnd() * 0.16; sum += g; st.push([g, sum]); }
  for (i = n - 1; i >= 0; i--) { var t = st[i][1] / sum, yb = y - h + h * 0.885 * t, th = h * 0.885 * st[i][0] / sum * 1.62, l = w / 2 * (0.05 + 0.95 * Math.pow(t, 0.86)), wl = l * (0.82 + rnd() * 0.3), wr = l * (0.82 + rnd() * 0.3), m = h > 200 ? 3 + Math.round(t * 6) : 3 + Math.round(t * 3), dn = th * 0.2, sg = th * 0.16;
    o.push([forest_tier(x, yb - th, yb, wl, wr, m, -1, 1, sg, dn, rnd), c.dark]);
    o.push([s < 0 ? forest_tier(x, yb - th * 0.96, yb - th * 0.1, wl * 0.9, wr, Math.round(m * 0.6), -1, 0.2, sg, dn, rnd) : forest_tier(x, yb - th * 0.96, yb - th * 0.1, wl, wr * 0.9, Math.round(m * 0.6), -0.2, 1, sg, dn, rnd), c.mid]);
    var d = '', k = t < 0.3 || h < 200 ? 2 : 4; for (j = 0; j < k; j++) { var u = 0.88 - j * (0.72 / k) - rnd() * 0.1, tx = s * (s < 0 ? wl : wr) * 0.9 * u, ty = th * 0.86 + (1 - u * u) * sg * 0.6, y0 = yb - th * 0.96, B = function (v, k2) { return PT(x + 2 * v * (1 - v) * 0.45 * tx + v * v * tx, y0 + 2 * v * (1 - v) * 0.72 * ty + v * v * ty + k2 * th); }, v0 = 0.46 + rnd() * 0.14;
      d += 'M' + B(v0, 0) + 'Q' + B(0.78, -0.03) + ' ' + B(0.99, 0) + 'Q' + B(0.8, 0.09 + rnd() * 0.04) + ' ' + B(v0, 0) + 'Z '; }
    o.push([d, c.lit]); }
  return o; }
// the outline of a far conifer, no two alike, and the side of it that the light falls on (s: -1 left, 1 right). Steps are relative, to keep the markup short
function forest_rel(p) { var d = 'M' + PT(p[0][0], p[0][1]) + 'l', px = n1(p[0][0]), py = n1(p[0][1]), i; for (i = 1; i < p.length; i++) { var ax = n1(p[i][0] - px), ay = n1(p[i][1] - py); px = n1(px + ax); py = n1(py + ay); d += (i > 1 && ax >= 0 ? ' ' : '') + ax + (ay < 0 ? '' : ' ') + ay; } return d + 'z'; }
function forest_far(x, y, h, w, rnd, s) { var n = h < 26 ? 3 : h < 44 ? 4 : h < 75 ? 6 : 8, l = [], r = [], g = [[x, y - h]], i; for (i = 1; i <= n; i++) { var t = i / n, yy = y - h + h * 0.96 * t; [l, r].forEach(function (a, j) { var m = j ? 1 : -1, e = w / 2 * (0.14 + 0.86 * Math.pow(t, 0.9)) * (0.72 + rnd() * 0.5), dy = (rnd() - 0.5) * h / n * 0.4; a.push([x + m * e, yy + dy], [x + m * e * 0.42, yy + dy - h / n * 0.22]); if (s === m && i < n) g.push([x + m * e * 0.84, yy + dy - h / n * 0.12], [x + m * e * 0.3, yy + dy - h / n * 0.26]); }); }
  g.push([x + s * w * 0.03, y - h * 0.2]); return {d: forest_rel([[x, y - h]].concat(r, [[x + w * 0.1, y + 3], [x - w * 0.1, y + 3]], l.reverse())), lit: s ? forest_rel(s < 0 ? g.reverse() : g) : ''}; }
// a fern: arching fronds with leaflets getting shorter to the tip. Parts [path, colour], the back fronds first
function forest_fern(x, y, r, rnd, c, n) { var o = ['', '', ''], i; n = n || 9; for (i = 0; i < n; i++) { var a = -90 + (i - (n - 1) / 2) * (150 / (n - 1)) + (rnd() - 0.5) * 10, k = Math.abs(a + 90) / 75, len = r * (0.82 + rnd() * 0.28), ar = a * Math.PI / 180, ex = Math.cos(ar) * len, ey = Math.sin(ar) * len * 0.9 + len * 0.22 * k, qx = Math.cos(ar) * len * 0.42, qy = Math.sin(ar) * len * 0.72 - len * 0.12, L = [], R = [], sp = [], m = Math.max(8, Math.round(len / 4.1)), j;
    for (j = 0; j <= m; j++) { var t = j / m, u = 1 - t, px = 2 * u * t * qx + t * t * ex, py = 2 * u * t * qy + t * t * ey, dx = 2 * u * qx + 2 * t * (ex - qx), dy = 2 * u * qy + 2 * t * (ey - qy), g = Math.hypot(dx, dy) || 1; dx /= g; dy /= g; var v = len * 0.16 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.92)), 0.8) + 0.4, f = len / m; sp.push([x + px, y + py]);
      if (t > 0.12 && j < m) { L.push([x + px - dy * v + dx * f * 0.7, y + py + dx * v + dy * f * 0.7], [x + px - dy * v * 0.22 + dx * f * 0.62, y + py + dx * v * 0.22 + dy * f * 0.62]); R.push([x + px + dy * v + dx * f * 0.7, y + py - dx * v + dy * f * 0.7], [x + px + dy * v * 0.22 + dx * f * 0.62, y + py - dx * v * 0.22 + dy * f * 0.62]); } else { L.push([x + px - dy * 0.7, y + py + dx * 0.7]); R.push([x + px + dy * 0.7, y + py - dx * 0.7]); } }
    var bk = i % 2 ? 0 : 1; o[bk] += forest_rel(L.concat(R.reverse())); if (bk) o[2] += q_smooth([sp[1], sp[Math.round(m * 0.5)], sp[m - 1]]); }
  return [[o[0], c[0]], [o[1], c[1]], [o[2], c[2], 0.9]]; }
// a doe (or a fawn) looking to the right, standing on (x, y); u: size. c: {coat, shade, belly, dark}
function forest_deer(L, x, y, u, c, fawn) { function P(p) { return p.map(function (q) { return [x + q[0] * u, y + q[1] * u]; }); }
  var ll = fawn ? 1.12 : 1; function leg(a, k) { return poly(P(a.map(function (q) { return [q[0], q[1] < -30 ? q[1] : q[1] * (q[1] < -3 ? ll * 0.94 : 1)]; }))); }
  // the two far legs, then the body, then the near legs
  q_p(L, leg([[19, -48], [27, -48], [25.5, -24], [24.6, -5], [27, 0], [22, 0], [21.6, -6], [21.4, -25]]) + leg([[-30, -50], [-18, -46], [-25, -31], [-28.5, -23], [-26, -5], [-23.4, 0], [-28.6, 0], [-29.2, -6], [-32.6, -24]]), c.shade);
  q_p(L, q_smooth(P([[-41, -60], [-34, -67], [-20, -69], [-4, -66], [12, -67], [24, -71], [32, -81], [38, -95], [42, -104], [48, -108], [55, -104], [64, -97], [67.5, -93], [64, -89.6], [55, -90], [49, -85], [45, -73], [41, -59], [35, -48], [24, -43], [6, -40.5], [-10, -42], [-21, -44], [-32, -42], [-40, -49]]), true), c.coat);
  q_p(L, q_smooth(P([[30, -46], [20, -46], [2, -45.6], [-14, -46], [-20, -44], [-10, -42], [6, -40.5], [24, -43]]), true) + q_smooth(P([[-42.6, -61], [-37, -62], [-36.6, -54], [-39, -47], [-41.6, -52]]), true) + q_smooth(P([[66, -92.6], [62, -89.8], [55, -90], [50, -86.4], [54, -92.4], [62, -92.6]]), true), c.belly);
  q_p(L, q_smooth(P([[-40, -61], [-37, -66], [-40.5, -66.6], [-46, -60], [-46.6, -52], [-44, -53]]), true), c.shade);
  q_p(L, leg([[25, -52], [37, -52], [33.6, -36], [32.4, -25], [31.4, -5], [34, 0], [28.6, 0], [28.2, -6], [28, -25], [26, -40]]) + leg([[-41, -54], [-23, -52], [-26, -40], [-33, -30], [-35, -23.5], [-31.6, -5], [-29, 0], [-34.4, 0], [-35, -6], [-39.4, -24], [-38.4, -32]]), c.coat);
  q_p(L, poly(P([[28.4, -3.4], [32, -3.4], [34, 0], [28.6, 0]])) + poly(P([[-34.8, -3.4], [-31.2, -3.4], [-29, 0], [-34.4, 0]])) + ell(x + 66.6 * u, y - 93.6 * u, 1.7 * u, 1.4 * u) + ell(x + 53.6 * u, y - 100.4 * u, 1.5 * u, 1.5 * u), c.dark);
  // ears: the far one behind, the near one turned out
  q_p(L, q_smooth(P([[44, -106], [40, -116], [42, -121], [47, -115], [48, -107]]), true), c.shade); q_p(L, q_smooth(P([[43, -104], [34, -111], [29, -111], [31, -105.6], [40, -100.6]]), true), c.coat); q_p(L, q_smooth(P([[41, -104], [35, -108.6], [32, -108.8], [34, -105.4], [39, -102.6]]), true), c.belly, 'opacity="0.7"');
  if (fawn) { var sp = ''; [[-30, -60], [-24, -64], [-22, -57], [-14, -62], [-10, -56], [-4, -61], [4, -57], [8, -62], [15, -58], [20, -63], [-32, -53], [-2, -52], [14, -52]].forEach(function (q) { sp += ell(x + q[0] * u, y + q[1] * u, 1.9 * u, 1.5 * u); }); q_p(L, sp, c.belly, 'opacity="0.9"'); } }
SCENES.forest = function (W, H, dk, rnd) {
  var ph = H > W, far = Lay(0), refl = Lay(0), mid = Lay(0), near = Lay(0), R = SR(907), q, i;
  var sky = dk ? 'linear-gradient(180deg,#07110E 0%,#0F211C 24%,#213D35 42%,#213D35 100%)' : 'linear-gradient(180deg,#B9D6CF 0%,#DCE9DA 24%,#FAF1D3 42%,#FAF1D3 100%)';
  var mx = W * (ph ? 0.72 : 0.7), my = ph ? H * 0.27 : H * 0.17, bw = [[10, 170, 0.8], [5, 60, 2.0]], gb = H * (ph ? 0.87 : 0.86);
  // the sun low in the haze, or the Moon
  if (dk) { var st = ['', '']; for (i = 0; i < (ph ? 60 : 130); i++) { var sx = R() * W, sy = Math.pow(R(), 1.2) * H * 0.36; if (Math.hypot(sx - mx, sy - my) < 44) continue; st[i % 4 ? 0 : 1] += circ(sx, sy, 0.5 + R() * (i % 4 ? 0.4 : 0.8)); } q_p(far, st[0], '#CFE6D8', 'opacity="0.55"'); q_p(far, st[1], '#F0FAF0', 'opacity="0.85"'); q_moon(far, mx, my, 23, {f: '#F4F6E8', s: '#C6D3C2', g: '#B9DCC8'}, 0.42); }
  else { q_glow(far, mx, my, ph ? 250 : 430, '#FFF3C4', 0.95); q_p(far, circ(mx, my, 34), q_rad(far, mx, my, 34, [[0, '#FFFDF0'], [0.8, '#FFFBE6'], [1, '#FFF6D2', 0.2]])); }
  // shafts of light spread out from the sun; each is a few thin wedges, so it has no hard side
  function shafts(L, list, a, len) { var g = q_rad(L, mx, my, len, [[0, dk ? '#BFE4CF' : '#FFF6D0', 0], [dk ? 0.42 : 0.12, dk ? '#BFE4CF' : '#FFF6D0', a], [0.62, dk ? '#BFE4CF' : '#FFF6D0', a * 0.7], [1, dk ? '#BFE4CF' : '#FFF6D0', 0]]), d = ''; list.forEach(function (s) { for (var z = 1; z <= 4; z++) { var a0 = (s[0] - s[1] * z / 4) * Math.PI / 180, a1 = (s[0] + s[1] * z / 4) * Math.PI / 180; q_p(L, poly([[mx, my], [mx + Math.cos(a0) * len, my + Math.sin(a0) * len], [mx + Math.cos(a1) * len, my + Math.sin(a1) * len]]), g); } }); }
  if (!dk) shafts(far, ph ? [[172, 5], [140, 7], [108, 6], [66, 5]] : [[176, 3.4], [161, 4.6], [143, 3.6], [121, 5], [96, 3.6], [64, 5], [30, 4]], 0.12, ph ? 420 : 760);
  // ridges of firs, paler with distance, each fading into the mist at its foot
  var bases = ph ? [0.375, 0.45, 0.545, 0.655, 0.755] : [0.345, 0.42, 0.51, 0.615, 0.735], hs = ph ? [[13, 12], [24, 20], [38, 32], [56, 44], [84, 54]] : [[14, 14], [28, 26], [46, 42], [68, 58], [98, 72]];
  var cl = dk ? ['#35564B', '#2A483E', '#203A31', '#172D25', '#0F2119'] : ['#BAD2C4', '#9BBFAC', '#79A993', '#558B74', '#3A6E58'], ft = dk ? ['#43695C', '#3D6154', '#365749', '#2D4B3E', '#263F33'] : ['#EFF2DF', '#E3ECD9', '#D2E2CC', '#BBD5BB', '#A2C6A3'];
  bases.forEach(function (bf, li) { var base = H * bf, wv = [[9 + li * 3, 150 + li * 46, li * 1.7 + 0.6], [4 + li, 57 + li * 5, li * 2.1]], d = '', lit = '', L = li < 2 ? far : li < 4 ? refl : mid, x = -40, sp = hs[li][0] * (li < 1 ? 0.44 : li < 2 ? 0.31 : 0.27);
    while (x < W + 40) { var cx = 0.5 + 0.5 * Math.sin(x / (90 + li * 26) + li * 2.3), gap = R() < 0.1, h = (hs[li][0] + R() * hs[li][1]) * (0.62 + 0.5 * cx), y = b2_y(base, wv, x) + 5; if (!gap) { var fx = forest_far(x, y, h, h * (0.3 + R() * 0.12), R, li < 2 || Math.abs(x - mx) < 34 ? 0 : x < mx ? 1 : -1); d += fx.d; lit += fx.lit; } x += sp * (0.55 + R() * 1.1) * (gap ? 2.2 : 1); }
    var d2 = ''; if (li > 0 && li < 4) for (x = -40; x < W + 40; x += sp * (1 + R() * 1.6)) { var c2 = 0.5 + 0.5 * Math.sin(x / (74 + li * 21) + li * 4.1 + 2); if (c2 < 0.3) continue; var h2 = (hs[li][0] + R() * hs[li][1] * 0.6) * (0.6 + 0.4 * c2), y2 = b2_y(base, wv, x) + hs[li][0] * 0.5; d2 += forest_far(x, y2, h2, h2 * (0.32 + R() * 0.12), R, 0).d; }
    d += below(b2_ridge(W, base, wv, 16), H + 40);
    q_p(L, d, q_lin(L, 0, base - hs[li][0] * 0.55, 0, base + (li < 4 ? hs[li + 1][0] * 0.75 : 46), [[0, cl[li]], [0.42, cl[li]], [1, ft[li]]]));
    if (lit) q_p(L, lit, dk ? '#4C7263' : '#9CC79B', 'opacity="' + (dk ? 0.3 : 0.42) + '"');
    if (d2) q_p(L, d2, q_lin(L, 0, base - hs[li][0] * 0.1, 0, base + hs[li][0] * 0.62, [[0, mix(cl[li], cl[li + 1], 0.36)], [0.45, mix(cl[li], cl[li + 1], 0.36), 0.85], [1, cl[li], 0]]));
    if (li === 1 || li === 3) shafts(L, ph ? [[140, 6], [106, 7]] : [[160, 3.6], [142, 4.4], [118, 5], [92, 3.4], [62, 4.6]], dk ? 0.012 : 0.07, ph ? 420 : 700); });
  // the clearing: grass that gets greener towards us, and a brook that comes out of the trees and runs past us
  var mt = H * (ph ? 0.782 : 0.77), mr = []; for (i = -60; i <= W + 60; i += 20) mr.push([i, mt + 5 * Math.sin(i / 130 + 1) + 2.5 * Math.sin(i / 37)]);
  q_p(mid, below(mr, H + 40), q_lin(mid, 0, mt - 6, 0, gb + 10, dk ? [[0, '#365443'], [0.5, '#2A4435'], [1, '#1F3428']] : [[0, '#C9DDAB'], [0.45, '#A9CB8E'], [1, '#86B377']]));
  var tf = '', tl = ''; for (i = 0; i < (ph ? 34 : 70); i++) { var gx = R() * W, gt = Math.pow(R(), 0.8), gy = mt + 10 + gt * (gb + 6 - mt); tf += tft(gx, gy, 4 + gt * 7, R); } q_k(mid, tf, dk ? '#456751' : '#6FA165', 0.9, 'opacity="0.8"');
  function tft(x, y, h, r) { var d = ''; for (var j = 0; j < 4; j++) { var b = (j - 1.5) * h * 0.28 + (r() - 0.5) * 2; var hh = h * (0.7 + r() * 0.4); d += 'M' + PT(x + (j - 1.5) * 1.4, y) + ' Q' + PT(x + (j - 1.5) * 1.4 + b * 0.3, y - hh * 0.72) + ' ' + PT(x + (j - 1.5) * 1.4 + b, y - hh) + ' '; } return d; }
  // brook: middle line and half width, from far to near
  var bk = ph ? [[0.66, mt + 5 * Math.sin(W * 0.66 / 130 + 1) + 2.5 * Math.sin(W * 0.66 / 37), 2], [0.6, mt + 12, 4], [0.5, mt + 24, 6], [0.47, mt + 38, 10], [0.52, gb + 2, 16], [0.54, gb + 26, 22], [0.5, gb + 58, 31], [0.47, H + 10, 42]] : [[0.402, mt - 3, 2.5], [0.392, mt + 8, 5], [0.345, mt + 21, 9], [0.3, mt + 38, 15], [0.31, gb - 4, 23], [0.335, gb + 22, 32], [0.33, gb + 58, 44], [0.305, H + 10, 60]];
  function brk(k, dx) { var l = bk.map(function (p) { return [p[0] * W - p[2] * k + (dx || 0), p[1]]; }), r = bk.map(function (p) { return [p[0] * W + p[2] * k * 0.96 + (dx || 0), p[1]]; }).reverse(); return q_smooth(l) + 'L' + q_smooth(r).slice(1) + 'Z '; }
  function brkX(y) { for (var j = 0; j < bk.length - 1; j++) if (y <= bk[j + 1][1]) { var t = Math.max(0, (y - bk[j][1]) / (bk[j + 1][1] - bk[j][1])); return [lerp(bk[j][0], bk[j + 1][0], t) * W, lerp(bk[j][2], bk[j + 1][2], t)]; } return [bk[7][0] * W, bk[7][2]]; }
  function water(L) { q_p(L, brk(1.22), dk ? '#13231A' : '#5F8F57'); q_p(L, brk(1.08), dk ? '#24302A' : '#8E8C68'); q_p(L, brk(1), q_lin(L, 0, mt, 0, H, dk ? [[0, '#5E8779'], [0.45, '#33534A'], [1, '#1E3732']] : [[0, '#F1F3DC'], [0.4, '#BEDCCB'], [1, '#7DB3A5']]));
    q_clip(L, brk(1), function () { var r = ''; for (var j = 0; j < (ph ? 12 : 22); j++) { var yy = mt + 16 + Math.pow(R(), 0.7) * (H - mt - 16), b = brkX(yy), rx = b[0] + (R() - 0.5) * b[1] * 1.5, rl = b[1] * (0.25 + R() * 0.4); r += 'M' + PT(rx - rl, yy) + 'q' + PT(rl * 0.5, -1.6) + ' ' + PT(rl, 0) + 't' + PT(rl, 0.4); } q_k(L, r, dk ? '#A9CCBC' : '#FFFFFF', 1.1, 'opacity="' + (dk ? 0.4 : 0.75) + '"'); }); }
  var dx0 = W * (ph ? 0.16 : 0.18), dy0 = H * (ph ? 0.845 : 0.832), du = ph ? 0.58 : 0.8, dc = dk ? {coat: '#4B4A3C', shade: '#34362C', belly: '#7B7C68', dark: '#171C16'} : {coat: '#B07F52', shade: '#8A6242', belly: '#EBD9B8', dark: '#4A362A'};
  q_p(mid, ell(dx0, dy0 + 1, 42 * du, 4 * du) + ell(dx0 + 78 * du, dy0 + 7 * du, 26 * du, 3 * du), dk ? '#0C1712' : '#4F7B4C', 'opacity="0.45"');
  var DR = Lay(0); forest_deer(DR, dx0, dy0, du, dc); forest_deer(DR, dx0 + 78 * du, dy0 + 6 * du, du * 0.6, dc, true);
  // the near bank. Everything on it goes in one list, painted from back to front; the engine gets the same list, to paint what stands in front of the mushroom ring again
  var items = [], G = Lay(0), gr = b2_ridge(W, gb, bw, 10);
  function gY(x) { return b2_y(gb, bw, x); }
  function put(x0, x1, top, y, parts, big) { items.push({x0: x0, x1: x1, top: top, y: y, parts: parts, big: big}); }
  q_p(G, below(gr, H + 10), q_lin(G, 0, gb - 8, 0, H, dk ? [[0, '#22392A'], [0.35, '#1A2D21'], [1, '#101E16']] : [[0, '#6C9F5C'], [0.35, '#54894F'], [1, '#3E6F45']]));
  var fr = ''; for (i = -6; i < W + 6; i += 7 + R() * 10) { var fh = 5 + R() * 9; fr += tft(i, gY(i) + 3, fh, R); } q_k(G, fr, dk ? '#284433' : '#6C9F5C', 1.3);
  var sh = ''; for (i = 0; i < (ph ? 9 : 22); i++) { var ux = R() * W, uy = gY(ux) + 22 + R() * (H - gb - 24), ul = 30 + R() * 80; sh += 'M' + PT(ux - ul / 2, uy) + 'q' + PT(ul * 0.5, -6 - R() * 5) + ' ' + PT(ul, 0) + 'q' + PT(-ul * 0.5, 5) + ' ' + PT(-ul, 0) + 'Z '; } q_p(G, sh, dk ? '#0E1B14' : '#35633F', 'opacity="0.35"');
  water(G);
  var cF = dk ? [['#14271C', '#20392A', '#304E3B'], ['#182F21', '#294833', '#395B45']] : [['#3B7347', '#5B9A58', '#77AF69'], ['#44804D', '#6CAA60', '#86BC73']], cT = dk ? {trunk: '#1C1A14', trunkL: '#3A372A', dark: '#0A1812', mid: '#132A1F', lit: '#1F3C2E'} : {trunk: '#5E4735', trunkL: '#7A5F46', dark: '#24513B', mid: '#33694A', lit: '#467F56'};
  var sc = dk ? '#0A140F' : '#33613E', cR = dk ? ['#1D2622', '#2D3832', '#3F4C44'] : ['#6F7A72', '#8F998C', '#B0B7A4'], cM = dk ? '#2F4F36' : '#79A855', cG = dk ? '#30503A' : '#77AC5E';
  function side(x) { return x < mx ? 1 : -1; }
  function fir(x, y, h, w, big) { var p = forest_fir(x, y, h, w, side(x), R, cT); p.unshift([ell(x - side(x) * h * 0.05, y + 1, w * 0.34, h * 0.014 + 1.5), sc]); put(x - w * 0.56, x + w * 0.56, y - h, y, p, big); }
  (ph ? [[0.415, 5, 0.52], [0.88, 8, 0.9], [0.79, 13, 0.62], [0.37, 11, 0.36]] : [[0.4, 8, 0.95], [0.427, 15, 0.62], [0.535, 9, 1.05], [0.565, 14, 0.7], [0.505, 13, 0.55], [0.715, 9, 0.98], [0.742, 15, 0.66]]).forEach(function (f) { var x = W * f[0], h = 128 * f[2]; fir(x, gY(x) + f[1], h, h * 0.5); });
  (ph ? [[-8, H - 34, 350, 150], [W + 4, H - 44, 300, 132]] : [[26, H - 30, 440, 188], [W - 118, H - 42, 386, 168], [W - 18, H - 14, 580, 236]]).forEach(function (b) { fir(b[0], b[1], b[2], b[3], 1); });
  function fern(x, y, r, k) { var p = forest_fern(x, y, r, R, cF[k ? 1 : 0], r > 34 ? 9 : 7); p.unshift([ell(x, y + 1, r * 0.5, r * 0.07), sc]); put(x - r * 1.1, x + r * 1.1, y - r, y, p); }
  (ph ? [[0.24, 10, 30], [0.68, 11, 32], [0.93, 34, 26, 1], [0.14, 44, 30, 1], [0.72, 62, 30], [0.3, 78, 26, 1]] : [[0.135, 14, 38], [0.225, 20, 32, 1], [0.462, 12, 40], [0.625, 13, 40, 1], [0.79, 16, 44], [0.4, 40, 36, 1], [0.19, 62, 42], [0.7, 66, 38, 1], [0.535, 84, 34], [0.115, 92, 34, 1], [0.86, 92, 40, 1]]).forEach(function (f) { var x = W * f[0]; fern(x, gY(x) + f[1], f[2], f[3]); });
  // rocks with moss on top, some of them in the brook's edge
  function rock(x, y, w, h) { var t = [[-0.5, 0], [-0.45, -0.46 - R() * 0.2], [-0.2, -0.84 - R() * 0.14], [0.14, -0.96], [0.37, -0.6 - R() * 0.16], [0.5, -0.1], [0.44, 0.05], [-0.44, 0.05]].map(function (p) { return [x + p[0] * w * side(x), y + p[1] * h]; }), m = [x - w * 0.03 * side(x), y - h * 0.48];
    put(x - w * 0.6, x + w * 0.6, y - h * 1.1, y + h * 0.04, [[ell(x - side(x) * w * 0.05, y + h * 0.05, w * 0.6, h * 0.13), sc], [poly(t), cR[1]], [poly([t[0], t[1], t[2], m, [x - side(x) * w * 0.12, y + h * 0.05], t[7]]), cR[0]], [poly([t[2], t[3], t[4], m]), cR[2]],
      ['M' + PT(t[1][0], t[1][1]) + 'Q' + PT(t[2][0] - side(x) * w * 0.12, t[2][1] - h * 0.06) + ' ' + PT(t[2][0], t[2][1] - h * 0.07) + 'Q' + PT(x, y - h * 1.12) + ' ' + PT(t[3][0] + side(x) * w * 0.05, t[3][1]) + 'Q' + PT(t[4][0], t[4][1] - h * 0.16) + ' ' + PT(t[4][0] + side(x) * w * 0.01, t[4][1]) + 'Q' + PT(x + side(x) * w * 0.25, y - h * 0.66) + ' ' + PT(x + side(x) * w * 0.16, y - h * 0.52) + 'Q' + PT(x + side(x) * w * 0.06, y - h * 0.74) + ' ' + PT(x - side(x) * w * 0.08, y - h * 0.5) + 'Q' + PT(x - side(x) * w * 0.2, y - h * 0.68) + ' ' + PT(x - side(x) * w * 0.28, y - h * 0.4) + 'Q' + PT(x - side(x) * w * 0.36, y - h * 0.5) + ' ' + PT(t[1][0], t[1][1]) + 'Z', cM]]); }
  (ph ? [[0.4, 22, 30, 19], [0.63, 34, 40, 25], [0.37, 60, 26, 15], [0.85, 58, 30, 18]] : [[0.268, 22, 44, 28], [0.292, 34, 24, 13], [0.378, 26, 32, 19], [0.386, 62, 58, 36], [0.262, 82, 34, 19], [0.655, 40, 50, 30], [0.672, 50, 26, 14], [0.825, 46, 34, 20]]).forEach(function (r) { var x = W * r[0]; rock(x, gY(x) + r[1], r[2], r[3]); });
  // fly agarics: red caps with white flecks, a skirt round the stem
  function agaric(x, y, s) { var h = 15 * s, w = 9.5 * s, k = -h; put(x - w, x + w, y - h - w, y, [[ell(x, y + 0.6, w * 0.7, 1.6 * s), sc], ['M' + PT(x - 1.9 * s, y - h) + 'Q' + PT(x - 1.6 * s, y - h * 0.4) + ' ' + PT(x - 2.8 * s, y) + 'Q' + PT(x, y + 1.6 * s) + ' ' + PT(x + 2.8 * s, y) + 'Q' + PT(x + 1.6 * s, y - h * 0.4) + ' ' + PT(x + 1.9 * s, y - h) + 'Z M' + PT(x - 3.4 * s, y - h * 0.62) + 'Q' + PT(x, y - h * 0.5) + ' ' + PT(x + 3.4 * s, y - h * 0.62) + 'L' + PT(x + 1.8 * s, y - h * 0.8) + 'L' + PT(x - 1.8 * s, y - h * 0.8) + 'Z', dk ? '#A69D8A' : '#F6EEDC'],
      ['M' + PT(x - w, y - h + 0.8 * s) + 'Q' + PT(x - w * 0.86, y - h - w * 0.82) + ' ' + PT(x, y - h - w * 0.86) + 'Q' + PT(x + w * 0.86, y - h - w * 0.82) + ' ' + PT(x + w, y - h + 0.8 * s) + 'Q' + PT(x, y - h + 2.8 * s) + ' ' + PT(x - w, y - h + 0.8 * s) + 'Z', dk ? '#9A4033' : '#CC4A35'], [ell(x - w * 0.42, y - h - w * 0.32, 1.5 * s, 1.1 * s) + ell(x + w * 0.08, y - h - w * 0.6, 1.5 * s, 1 * s) + ell(x + w * 0.5, y - h - w * 0.24, 1.3 * s, 1 * s) + ell(x + w * 0.04, y - h - w * 0.16, 1.2 * s, 0.8 * s) + ell(x - w * 0.7, y - h - w * 0.02, 0.9 * s, 0.7 * s), dk ? '#CFC7B4' : '#FFF6E6']]); }
  (ph ? [[0.2, 30, 0.95], [0.235, 33, 0.7], [0.78, 40, 1], [0.815, 43, 0.65]] : [[0.158, 34, 1.15], [0.17, 38, 0.75], [0.488, 34, 1.1], [0.499, 38, 0.72], [0.477, 39, 0.6], [0.742, 40, 1.2], [0.755, 44, 0.8]]).forEach(function (m) { var x = W * m[0]; agaric(x, gY(x) + m[1], m[2]); });
  // tufts of grass and small white wood sorrel, only where nothing else stands
  spread(0, gb + 10, W, H - gb - 8, ph ? 44 : 52, 26, R, 1).forEach(function (c) { var y = Math.max(c.y, gY(c.x) + 9), b = brkX(y), h = 11 + c.r * 11; if (Math.abs(c.x - b[0]) < b[1] * 1.25 + 8 || c.q > 0.62) return; if (items.some(function (o) { return !o.big && c.x > o.x0 - 4 && c.x < o.x1 + 4 && y > o.top && y - h < o.y + 2; }) || items.some(function (o) { return o.big && c.x > o.x0 && c.x < o.x1 && y < o.y + 2; })) return;
    var d = b7_blades(tft(c.x, y, h, R) + tft(c.x + 5, y + 1, h * 0.7, R), 1.7, 0.3), p = [[d, cG]]; if (c.k < 0.3) { var fl = '', ye = ''; for (var j = 0; j < 3; j++) { var fx = c.x + (j - 1) * 7 + R() * 3, fy = y - h * 0.7 - R() * 4; for (var a = 0; a < 5; a++) fl += circ(fx + Math.cos(a * 1.257) * 1.5, fy + Math.sin(a * 1.257) * 1.2, 1.15); ye += circ(fx, fy, 0.8); } p.push([fl, dk ? '#A9B8A6' : '#FFFFFF'], [ye, dk ? '#A89A5C' : '#F0CC5E']); } put(c.x - 12, c.x + 16, y - h - 4, y, p); });
  items.sort(function (a, b) { return a.y - b.y; }); items.forEach(function (o) { o.parts.forEach(function (p) { if (p[2]) q_k(G, p[0], p[1], p[2]); else q_p(G, p[0], p[1]); }); });
  near.raw = q_take(DR) + q_take(G);
  if (ANIM) { ANIM.ff = []; ANIM.birds = []; ANIM.gb = gb; ANIM.gw = bw; ANIM.cap = dk ? '#9A4033' : '#CC4A35'; ANIM.stem = dk ? '#A69D8A' : '#F6EEDC'; ANIM.front = items; }
  if (dk) spread(0, H * 0.5, W, H * 0.48, 130, 90, rnd, 1).forEach(function (c) { if (c.q < 0.45) { if (ANIM) { ANIM.ff.push({x: c.x, y: c.y}); return; } q_glow(near, c.x, c.y, 13, '#D7F58C', 0.6); q_p(near, circ(c.x, c.y, 1.6), '#F2FAC0'); } });
  else { var birds = ''; (ph ? [[0.3, 0.3], [0.38, 0.27], [0.34, 0.33]] : [[0.5, 0.2], [0.55, 0.17], [0.59, 0.225]]).forEach(function (b) { var x = W * b[0], y = H * b[1]; if (ANIM) { ANIM.birds.push({x: x, y: y}); return; } birds += 'M' + PT(x - 7, y - 3) + ' Q' + PT(x - 3, y - 5) + ' ' + PT(x, y) + ' Q' + PT(x + 3, y - 5) + ' ' + PT(x + 7, y - 3) + ' '; }); q_k(mid, birds, '#4F6358', 1.4); }
  return {sky: sky, far: far, refl: refl, mid: mid, near: near};
};


// scenes_b3.js
function b7_blades(d, w0, w1) { var tk = d.match(/[MQqLl]|-?[\d.]+/g) || [], i = 0, x = 0, y = 0, out = ''; function num() { return parseFloat(tk[i++]); }
  function blade(x0, y0, cx, cy, x1, y1) { var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, a = w0 / 2, b = w1 / 2, m = (a + b) / 2;
    out += 'M' + PT(x0 - nx * a, y0 - ny * a) + ' Q' + PT(cx - nx * m, cy - ny * m) + ' ' + PT(x1 - nx * b, y1 - ny * b) + (b > 0.05 ? ' L' + PT(x1 + nx * b, y1 + ny * b) : '') + ' Q' + PT(cx + nx * m, cy + ny * m) + ' ' + PT(x0 + nx * a, y0 + ny * a) + ' Z '; }
  while (i < tk.length) { var c = tk[i++];
    if (c === 'M') { x = num(); y = num(); }
    else if (c === 'q') { var cx = x + num(), cy = y + num(), ex = x + num(), ey = y + num(); blade(x, y, cx, cy, ex, ey); x = ex; y = ey; }
    else if (c === 'Q') { var qx = num(), qy = num(), fx = num(), fy = num(); blade(x, y, qx, qy, fx, fy); x = fx; y = fy; }
    else if (c === 'l') { var lx = x + num(), ly = y + num(); blade(x, y, (x + lx) / 2, (y + ly) / 2, lx, ly); x = lx; y = ly; }
    else if (c === 'L') { var mx = num(), my = num(); blade(x, y, (x + mx) / 2, (y + my) / 2, mx, my); x = mx; y = my; } }
  return out; }
// Stars that would sit on top of a (see-through) cloud are left out
var UIC = {"balloons":{"L":["#2F6E9E","#1E4A73","rgba(255,255,255,0.84)","#1B2B3A","#566878","#B8483A","#B8483A","#C9692E","#FFFFFF"],"D":["#2A2556","#16132F","rgba(26,22,50,0.78)","#F3EEFA","#B5ABCB","#F2A25C","#F2A25C","#F7C27A","#1D1733"]}};
var PAL = {"forest":{"L":{"bg":"#F1F5EC","sf":"#FFFFFC","ink":"#1D2B1A","mu":"#5D6E57","ln":"#D6E1CC","ac":"#2F8A4E","bf":"#FFFFFF","spine":"linear-gradient(180deg,#2F6A3C,#1E3F26)","bt":"linear-gradient(135deg,#2F8A4E,#3E9E7A)"},"D":{"bg":"#0E1710","sf":"#16241A","ink":"#E6F1E1","mu":"#9DB397","ln":"#2A4030","ac":"#5CCB7E","bf":"#07210F","spine":"linear-gradient(180deg,#1F3A26,#08110A)","bt":"linear-gradient(135deg,#5CCB7E,#3AA86A)"}}};
function hexA(c, a) { if (!/^#[0-9A-Fa-f]{6}$/.test(c)) return c; var n = parseInt(c.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
function buildScene(theme, mode, device) {
  var desk = device !== 'phone', W = desk ? 1280 : 390, H = desk ? 800 : 844, bw = desk ? W - 80 : W, bh = H, dk = mode === 'dark';
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var fn = SCENES[theme] || SCENES.balloons, s = fn(bw, bh, dk, SR(seed + (desk ? 7 : 13))), u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0);
  return {W: W, H: H, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: (-40) + ' ' + (-40) + ' ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf,
       ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'} :
       {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'}};
}


// engines_seed.js
var ENGINES = {};
// How many pixels one unit of the scene covers on this screen (the app says so before it makes an engine). The pictures an engine
// draws once and then moves about are made at least that fine: made coarser, they looked blurry on sharp and on big screens
var PXS = 2;
function setScale(s) { PXS = Math.max(1, Math.min(4, s || 2)); }
function hiK(k) { return Math.max(k || 1, PXS); }
function hash(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  // animation engines

function b2_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function b2_back(u) { u = Math.max(0, Math.min(1, u)); var c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); }
// soft round glow
function b2_canvas(w, h) { var c; if (typeof document !== 'undefined') { c = document.createElement('canvas'); c.width = w; c.height = h; } else c = new OffscreenCanvas(w, h); return c; }
// soft round glow pre-rendered once to a small sprite, then placed with drawImage
function b2_soft(c0, rgb) { var S = 128, cv = b2_canvas(S, S), c = cv.getContext('2d'), g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(0.45, 'rgba(' + rgb + ',0.45)'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, S, S); return cv; }
function b2_dot(c, g, x, y, r, a) { c.globalAlpha = a; c.drawImage(g, x - r, y - r, r * 2, r * 2); }
ENGINES.forest = function (A, v, dk) {
  var W = v.bw, H = v.bh, ph = !v.desk, birds = [], ff = [], mist = [], rings = [], gF = null, gM = null, gG = null, spot = 0;
  var spots = ph ? [0.24, 0.79] : [0.6, 0.49, 0.74];
  A.birds.forEach(function (b, i) { birds.push({x: b.x, y0: b.y, ph: hash(i + 1) * 6.28, v: 18 + hash(i + 7.3) * 16, fq: 4 + hash(i + 5.1) * 2.4}); });
  A.ff.forEach(function (p, i) { ff.push({hx: p.x, hy: p.y, ph: hash(i + 3) * 6.28, sp: 0.6 + hash(i + 4) * 0.5}); });
  for (var i = 0; i < (ph ? 4 : 6); i++) mist.push({x: hash(i + 20) * W, y: H * (0.42 + 0.34 * i / (ph ? 3 : 5)), rx: (ph ? 170 : 280) * (0.8 + hash(i + 21) * 0.5), ry: ph ? 26 : 36, v: 5 + hash(i + 22) * 5});
  function groundY(x) { return b2_y(A.gb, A.gw, x); }
  // a fly agaric that grows out of the ground: k is how far it has come up
  function mush(c, x, y, s, k) {
    if (k <= 0) return; var h = 15 * s * k, w = 9.5 * s * Math.min(1, k * 1.1), g = s * Math.min(1, k);
    c.fillStyle = dk ? 'rgba(6,14,10,0.6)' : 'rgba(40,80,50,0.6)'; c.beginPath(); c.ellipse(x, y + 0.6, w * 0.7, 1.6 * s, 0, 0, 7); c.fill();
    c.fillStyle = A.stem; c.beginPath(); c.moveTo(x - 1.9 * g, y - h); c.quadraticCurveTo(x - 1.6 * g, y - h * 0.4, x - 2.8 * g, y); c.quadraticCurveTo(x, y + 1.6 * g, x + 2.8 * g, y); c.quadraticCurveTo(x + 1.6 * g, y - h * 0.4, x + 1.9 * g, y - h); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(x - 3.4 * g, y - h * 0.62); c.quadraticCurveTo(x, y - h * 0.5, x + 3.4 * g, y - h * 0.62); c.lineTo(x + 1.8 * g, y - h * 0.8); c.lineTo(x - 1.8 * g, y - h * 0.8); c.closePath(); c.fill();
    c.fillStyle = A.cap; c.beginPath(); c.moveTo(x - w, y - h + 0.8 * g); c.quadraticCurveTo(x - w * 0.86, y - h - w * 0.82, x, y - h - w * 0.86); c.quadraticCurveTo(x + w * 0.86, y - h - w * 0.82, x + w, y - h + 0.8 * g); c.quadraticCurveTo(x, y - h + 2.8 * g, x - w, y - h + 0.8 * g); c.closePath(); c.fill();
    c.fillStyle = dk ? '#CFC7B4' : '#FFF6E6'; c.beginPath(); [[-0.42, -0.32, 1.5], [0.08, -0.6, 1.5], [0.5, -0.24, 1.3], [0.04, -0.16, 1.1], [-0.7, -0.02, 0.9]].forEach(function (q) { c.moveTo(x + q[0] * w + q[2] * g, y - h + q[1] * w); c.ellipse(x + q[0] * w, y - h + q[1] * w, q[2] * g, q[2] * 0.72 * g, 0, 0, 7); }); c.fill();
  }
  return {
    step: function (dt, t, f) {
      birds.forEach(function (b) { b.x += b.v * (1 + 0.18 * Math.sin(t * 0.31 + b.ph * 2)) * f.s * dt; if (b.x > W + 40) { b.x = -40 - Math.random() * 200; b.y0 += (Math.random() - 0.5) * 30; b.y0 = Math.max(H * 0.05, Math.min(H * 0.4, b.y0)); } });
      mist.forEach(function (m) { m.x += m.v * f.s * dt; if (m.x - m.rx > W) m.x = -m.rx; });
      rings = rings.filter(function (r) { return t - r.t0 < 13; });
    },
    draw: function (ca, cb, t, f) {
      if (!gM) { gM = b2_soft(ca, dk ? '150,200,175' : '248,250,240'); gF = b2_soft(cb, '215,245,140'); gG = b2_soft(cb, dk ? '170,255,200' : '255,245,200'); }
      mist.forEach(function (m, mi) { ca.globalAlpha = (dk ? 0.12 : 0.35) * (0.8 + 0.2 * Math.sin(t * 0.13 + mi * 2.1)); ca.drawImage(gM, m.x - m.rx, m.y - m.ry + Math.sin(t * 0.09 + mi * 1.7) * 5, m.rx * 2, m.ry * 2); });
      ca.globalAlpha = 1;
      if (birds.length) {
        ca.strokeStyle = '#4F6358'; ca.lineWidth = 1.8; ca.lineCap = 'round'; ca.beginPath();
        birds.forEach(function (b) { var x = b.x, y = b.y0 + Math.sin(t * 0.5 + b.ph) * 6, fl = Math.sin(t * b.fq + b.ph) * 3.5 * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.43 + b.ph * 3))), s = ph ? 1.3 : 1.7; ca.moveTo(x - 7 * s, y - (3 + fl) * s); ca.quadraticCurveTo(x - 3 * s, y - (5 + fl * 0.6) * s, x, y); ca.quadraticCurveTo(x + 3 * s, y - (5 + fl * 0.6) * s, x + 7 * s, y - (3 + fl) * s); });
        ca.stroke();
      }
      if (ff.length) {
        ff.forEach(function (p) { var x = p.hx + Math.sin(t * 0.27 * p.sp + p.ph) * 40 + Math.sin(t * 0.9 + p.ph * 2) * 6, y = p.hy + Math.cos(t * 0.21 * p.sp + p.ph * 1.7) * 26, b = Math.pow(0.5 + 0.5 * Math.sin(t * 0.8 * p.sp + p.ph), 2); b2_dot(cb, gF, x, y, 13, 0.2 + 0.55 * b); cb.globalAlpha = 0.35 + 0.65 * b; cb.fillStyle = '#EEF7B0'; cb.beginPath(); cb.arc(x, y, 1.8, 0, 7); cb.fill(); });
        cb.globalAlpha = 1;
      }
      rings.forEach(function (r) {
        var a = t - r.t0, fade = a > 11.8 ? 1 - (a - 11.8) / 1.2 : 1;
        if (a < 0) return;
        cb.save(); cb.globalCompositeOperation = dk ? 'lighter' : 'source-over'; cb.translate(r.x, r.y - 6); cb.scale(1, 0.42); b2_dot(cb, gG, 0, 0, r.rx * 1.25, (dk ? 0.35 : 0.3) * b2_ease(a / 1.5) * fade * (0.8 + 0.2 * Math.sin(t * 1.5))); cb.restore(); cb.globalAlpha = 1;
        r.order.forEach(function (o) {
          if (o.m) { var k = b2_back((a - o.m.d) / 0.5) * fade; mush(cb, o.m.x, o.m.y, o.m.s, k); return; }
          var it = o.it; if (!it.p) it.p = it.parts.map(function (q) { return [new Path2D(q[0]), q[1], q[2]]; });
          it.p.forEach(function (q) { if (q[2]) { cb.strokeStyle = q[1]; cb.lineWidth = q[2]; cb.lineCap = 'round'; cb.lineJoin = 'round'; cb.stroke(q[0]); } else { cb.fillStyle = q[1]; cb.fill(q[0]); } });
        });
        // a few spores drift up from each cap as it opens
        r.m.forEach(function (m, mi) { var u = (a - m.d - 0.2) / 1.9; if (u < 0 || u > 1) return; cb.fillStyle = dk ? '#E4F5C4' : '#FFF9DC'; for (var j = 0; j < 4; j++) { var v = u * (0.8 + hash(mi * 5 + j) * 0.5); if (v > 1) continue; cb.globalAlpha = Math.sin(v * Math.PI) * 0.8; cb.beginPath(); cb.arc(m.x + (hash(mi + j * 3.1) - 0.5) * 18 * m.s + Math.sin(v * 4 + j * 2) * 4, m.y - 22 * m.s - v * 26, 1 + hash(j + mi * 2.3) * 0.8, 0, 7); cb.fill(); } });
        cb.globalAlpha = 1;
      });
    },
    finish: function (t) {
      if (rings.length >= 2) rings.shift();
      var cx = W * spots[spot % spots.length]; spot++;
      var cy = groundY(cx) + (ph ? 12 : 44), rx = ph ? 54 : 84, ry = ph ? 10 : 16, n = 7, m = [];
      for (var k = 0; k < n; k++) { var th = k / n * 6.283 + 0.3, s = (ph ? 1.35 : 1.9) * (0.85 + hash(k + t) * 0.35) * (Math.sin(th) < 0 ? 0.85 : 1); m.push({x: cx + Math.cos(th) * rx, y: cy + Math.sin(th) * ry, s: s, d: 0.15 + k * 0.28}); }
      m.sort(function (a, b) { return a.y - b.y; });
      var x0 = cx - rx * 1.25 - 6, x1 = cx + rx * 1.25 + 6, top = cy - ry - (ph ? 30 : 40), bot = cy + ry, ymin = m[0].y, order = m.map(function (q) { return {y: q.y, m: q}; });
      (A.front || []).forEach(function (it) { if (it.x1 > x0 && it.x0 < x1 && it.y > ymin && it.top < bot + 26) order.push({y: it.y, it: it}); });
      order.sort(function (a, b) { return a.y - b.y; });
      rings.push({x: cx, y: cy, rx: rx, t0: t, m: m, order: order});
    }
  };
};


// engines_b3.js
function setAnim(a) { ANIM = a; }
// buildScene at any size
// ---- founder themes: made by scripts/founder-scenes.js from pack-src/founder-scenes (don't edit by hand) ----
function buildSceneAt(theme, dk, bw, bh, desk) {
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var s = SCENES[theme](bw, bh, dk, SR(seed + (desk ? 7 : 13)));
  var u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0), sh = dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', ln = dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)';
  return {W: bw, H: bh, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: '-40 -40 ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf, ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'} :
      {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'}};
}
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, setScale: setScale, UIC: UIC};
})(),
(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function circ(x, y, r) { return 'M' + PT(x - r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + 2 * n1(r) + ' 0 a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + -2 * n1(r) + ' 0 '; }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + 2 * n1(rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + -2 * n1(rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function rotp(pts, cx, cy, ang) { var a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(function (p) { return [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]; }); }
function rotEll(x, y, rx, ry, ang) { var pts = []; for (var i = 0; i < 22; i++) { var t = i / 22 * Math.PI * 2; pts.push([rx * Math.cos(t), ry * Math.sin(t)]); } return poly(rotp(pts, x, y, ang)); }
function leaf(x, y, len, w, ang) { var pts = [], i; for (i = 0; i <= 12; i++) { var t = i / 12; pts.push([t * len, w * Math.sin(Math.PI * t) * (1 - 0.35 * t)]); } for (i = 11; i > 0; i--) { var u = i / 12; pts.push([u * len, -w * 0.7 * Math.sin(Math.PI * u) * (1 - 0.35 * u)]); } return poly(rotp(pts, x, y, ang)); }
// the same leaf, wound the same way as b7_blades' blades, so a leaf and grass in one path add up instead of cutting holes in each other
function rect(x, y, w, h) { return 'M' + PT(x, y) + ' h' + n1(w) + ' v' + n1(h) + ' h' + n1(-w) + ' Z '; }
function rrect(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); return 'M' + PT(x + r, y) + ' h' + n1(w - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(r) + ' v' + n1(h - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(r) + ' h' + n1(-(w - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(-r) + ' v' + n1(-(h - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(-r) + ' Z '; }
function seg(x1, y1, x2, y2) { return 'M' + PT(x1, y1) + ' L' + PT(x2, y2) + ' '; }
function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) { var a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16); var r = Math.round(lerp(a >> 16, b >> 16, t)), g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t)), bl = Math.round(lerp(a & 255, b & 255, t)); return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1); }
// Even, jittered spread over an area
function spread(x0, y0, w, h, cw, ch, rnd, jit) { var nx = Math.max(1, Math.round(w / cw)), ny = Math.max(1, Math.round(h / ch)), gx = w / nx, gy = h / ny, out = []; for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var sh = (j % 2) ? gx * 0.25 : -gx * 0.25; out.push({x: x0 + (i + 0.5) * gx + sh * 0.6 + (rnd() - 0.5) * gx * jit, y: y0 + (j + 0.5) * gy + (rnd() - 0.5) * gy * jit, r: rnd(), q: rnd(), k: rnd(), i: i, j: j}); } return out; }
function E() { return {d: '', c: 'none'}; }
function S() { return {d: '', c: 'none', w: 1}; }
// Fills a..h, then the extra fills i..p (drawn after h, before the strokes), then strokes s and t
function Lay(blur) { return {blur: blur, a: E(), b: E(), c: E(), d: E(), e: E(), f: E(), g: E(), h: E(), i: E(), j: E(), k: E(), l: E(), m: E(), n: E(), o: E(), p: E(), s: S(), t: S()}; }
function add(L, k, d, c) { L[k].d += d; if (c) L[k].c = c; }
var ANIM = null;
var SCENES = {};

// ---- quality kit (q_): drawing helpers for redrawn scenes. A layer's raw markup is drawn after its a..p, s and t slots, in the order it is added, with as many fills as needed ----
var q_base = 'q' + (typeof self !== 'undefined' ? (self.SBqn = (self.SBqn || 0) + 1).toString(36) : '') + 'z', q_num = 0;
function q_id() { return q_base + (++q_num); }
function q_p(L, d, c, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="' + c + '"' + (x ? ' ' + x : '') + '/>'; }
function q_k(L, d, c, w, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (x ? ' ' + x : '') + '/>'; }
// what a layer holds so far, as markup (its slots, then its raw markup), leaving it empty
function q_g(L, attrs, fn) { L.raw = (L.raw || '') + '<g ' + attrs + '>'; fn(); L.raw += '</g>'; }
function q_stops(st) { return st.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join(''); }
// a gradient in scene units: returns the fill to pass to q_p (or to add, for a slot of the same layer). stops: [[0, '#hex', opacity], ...]
function q_lin(L, x1, y1, x2, y2, st) { var i = q_id(); L.raw = (L.raw || '') + '<linearGradient id="' + i + '" gradientUnits="userSpaceOnUse" x1="' + n1(x1) + '" y1="' + n1(y1) + '" x2="' + n1(x2) + '" y2="' + n1(y2) + '">' + q_stops(st) + '</linearGradient>'; return 'url(#' + i + ')'; }
function q_rad(L, x, y, r, st, ky) { var i = q_id(); L.raw = (L.raw || '') + '<radialGradient id="' + i + '" gradientUnits="userSpaceOnUse" cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + n1(r) + '"' + (ky ? ' gradientTransform="translate(0 ' + n1(y * (1 - ky)) + ') scale(1 ' + ky + ')"' : '') + '>' + q_stops(st) + '</radialGradient>'; return 'url(#' + i + ')'; }
// a soft light with no edge (use it in place of a blurred disc). ky flattens it (light on the ground)
function q_glow(L, x, y, r, c, a, ky) { q_p(L, ell(x, y, r, r * (ky || 1)), q_rad(L, x, y, r, [[0, c, a], [0.18, c, a * 0.72], [0.4, c, a * 0.36], [0.68, c, a * 0.1], [1, c, 0]], ky)); }
// the sun or the moon in the sky's own background: a sharp disc (c: 'r,g,b', or '' for none) of radius r in a glow (g: 'r,g,b', a: how strong) that fades to nothing at R
function q_clip(L, d, fn) { var i = q_id(); L.raw = (L.raw || '') + '<clipPath id="' + i + '"><path d="' + d + '"/></clipPath>'; q_g(L, 'clip-path="url(#' + i + ')"', fn); }
// a smooth curve through points (closed or open), as path data
function q_smooth(p, closed) { var n = p.length, d = 'M' + PT(p[0][0], p[0][1]); function g(i) { return closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; }
  for (var i = 0; i < (closed ? n : n - 1); i++) { var a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2); d += 'C' + PT(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6) + ' ' + PT(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6) + ' ' + PT(c[0], c[1]); } return d + (closed ? 'Z ' : ' '); }
// a leafy outline: bumps of uneven size round an ellipse (foliage, bushes, moss)
function q_blob(x, y, rx, ry, rnd, n) { n = n || Math.max(7, Math.round((rx + ry) / 5)); var p = [], a = rnd() * 6.28, i; for (i = 0; i < n; i++) { a += Math.PI * 2 / n * (0.7 + rnd() * 0.6); var k = 0.86 + rnd() * 0.24; p.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
  p.sort(function (s, t) { return Math.atan2((s[1] - y) / ry, (s[0] - x) / rx) - Math.atan2((t[1] - y) / ry, (t[0] - x) / rx); });
  var d = 'M' + PT(p[0][0], p[0][1]); for (i = 0; i < n; i++) { var q = p[(i + 1) % n], o = p[i], l = Math.hypot(q[0] - o[0], q[1] - o[1]), r = n1(l * (0.52 + rnd() * 0.14)); d += 'A' + r + ' ' + r + ' 0 0 1 ' + PT(q[0], q[1]); } return d + 'Z '; }
// a broadleaf tree standing on (x, y), h tall. o: {trunk, trunkL, dark, mid, light, w (crown width / h), lean}. Light comes from the left unless o.sun = 1
function q_rock(L, x, y, w, h, rnd, c, sh) { var t = [[-0.5, 0], [-0.44, -0.5 - rnd() * 0.2], [-0.2, -0.86 - rnd() * 0.12], [0.12, -0.94], [0.36, -0.62 - rnd() * 0.14], [0.5, -0.12], [0.46, 0.04], [-0.46, 0.05]].map(function (p) { return [x + p[0] * w, y + p[1] * h]; }), m = [x - w * 0.04 + rnd() * w * 0.08, y - h * 0.5];
  if (sh) q_p(L, ell(x + w * 0.06, y + h * 0.04, w * 0.58, h * 0.12), sh); q_p(L, poly(t), c[1]); q_p(L, poly([t[3], t[4], t[5], t[6], [x + w * 0.1, y + h * 0.05], m]), c[0]); q_p(L, poly([t[1], t[2], t[3], m, [x - w * 0.3, y - h * 0.42]]), c[2]); }
// a tuft of grass: thin bent blades. returns path data
function q_tuft(x, y, h, rnd, n) { var d = ''; for (var i = 0; i < (n || 6); i++) { var b = (rnd() - 0.5) * h * 0.9, k = h * (0.55 + rnd() * 0.45), o = (rnd() - 0.5) * h * 0.4, w = h * 0.045 + 0.5; d += 'M' + PT(x + o - w, y) + 'Q' + PT(x + o + b * 0.2 - w * 0.6, y - k * 0.6) + ' ' + PT(x + o + b, y - k) + 'Q' + PT(x + o + b * 0.2 + w * 0.8, y - k * 0.55) + ' ' + PT(x + o + w, y) + 'Z '; } return d; }
// the Moon with soft seas and a gentle limb. c: {f (face), s (seas), g (glow)}
function q_moon(L, x, y, r, c, ga) { if (c.g) q_glow(L, x, y, r * 5, c.g, ga || 0.4); q_p(L, circ(x, y, r), q_rad(L, x - r * 0.25, y - r * 0.25, r * 1.3, [[0, c.f], [0.7, c.f], [1, c.s]])); var d = ''; [[-0.3, -0.34, 0.3, 0.24], [0.06, -0.42, 0.2, 0.15], [0.26, -0.16, 0.2, 0.17], [-0.44, 0.06, 0.2, 0.28], [0.44, 0.1, 0.14, 0.18], [-0.12, 0.34, 0.15, 0.1], [0.1, 0.62, 0.1, 0.06]].forEach(function (m) { d += rotEll(x + m[0] * r, y + m[1] * r, m[2] * r, m[3] * r, m[0] * 40); }); q_p(L, d, c.s, 'opacity="0.55"'); }
// ---- end of quality kit ----


// scenes_b1.js
function b2_pct(v) { return Math.round(v * 100); }
// Polygon with a fixed winding (positive area in screen space)
function b2_qpt(p0, p1, p2, t) { var u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; }
// Maple leaf (5 lobes) from stem base, pointing along ang (deg)
function sakura_petal(x, y, l, w, a) { var r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); function n2(v) { return Math.round(v * 100) / 100; } function q(u, v) { return n2(x + u * l * c - v * w * s) + ' ' + n2(y + u * l * s + v * w * c); }
  return 'M' + q(0, 0) + 'C' + q(0.1, -0.24) + ' ' + q(0.32, -0.52) + ' ' + q(0.6, -0.52) + 'C' + q(0.84, -0.52) + ' ' + q(1, -0.36) + ' ' + q(1, -0.2) + 'C' + q(1, -0.1) + ' ' + q(0.93, -0.07) + ' ' + q(0.93, 0) + 'C' + q(0.93, 0.07) + ' ' + q(1, 0.1) + ' ' + q(1, 0.2) + 'C' + q(1, 0.36) + ' ' + q(0.84, 0.52) + ' ' + q(0.6, 0.52) + 'C' + q(0.32, 0.52) + ' ' + q(0.1, 0.24) + ' ' + q(0, 0) + 'Z'; }
// a blossom of five petals at (x, y), turned by a, squashed to k when seen from the side. Adds to o: {p (petals), q (their folds), m (heart), n (stamens)}
function sakura_bloom(o, key, x, y, r, a, k) { var i; for (i = 0; i < 5; i++) { var t = (a + i * 72) * Math.PI / 180, l = r * Math.hypot(Math.cos(t), Math.sin(t) * k), an = Math.atan2(Math.sin(t) * k, Math.cos(t)) * 180 / Math.PI; o[key] += sakura_petal(x, y, l, r * 0.76 * (0.62 + 0.38 * k), an); o.q += seg(x + Math.cos(t) * r * 0.24, y + Math.sin(t) * k * r * 0.24, x + Math.cos(t) * r * 0.46, y + Math.sin(t) * k * r * 0.46);
    var t2 = t + 0.62; if (r > 5) o.n += seg(x, y, x + Math.cos(t2) * r * 0.36, y + Math.sin(t2) * k * r * 0.36); } o.m += ell(x, y, r * 0.16, r * 0.16 * k); }
// a cherry tree on the far bank, standing on (x, y): a low fork and a broad, uneven crown. c: {trunk, dark, mid, light}
function sakura_tree(L, x, y, h, rnd, c) { var w = h * (1.15 + rnd() * 0.45), n = 5 + Math.round(rnd() * 2), i, p = [], tw = h * 0.05, d = '', m = '', l = '', f = '', ln = (rnd() - 0.5) * h * 0.2;
  q_p(L, 'M' + PT(x - tw * 1.3, y + 1) + 'Q' + PT(x - tw * 0.7, y - h * 0.12) + ' ' + PT(x - tw + ln * 0.3, y - h * 0.24) + 'L' + PT(x - w * 0.24 + ln, y - h * 0.5) + 'L' + PT(x + ln * 0.5, y - h * 0.3) + 'L' + PT(x + w * 0.22 + ln, y - h * 0.52) + 'L' + PT(x + tw + ln * 0.3, y - h * 0.2) + 'Q' + PT(x + tw * 0.7, y - h * 0.1) + ' ' + PT(x + tw * 1.4, y + 1) + 'Z', c.trunk);
  for (i = 0; i < n; i++) { var t = i / (n - 1) - 0.5 + (rnd() - 0.5) * 0.12, r = h * (0.17 + rnd() * 0.09) * (1 - Math.abs(t) * 0.5); p.push([x + ln + t * w * 0.86, y - h * (0.52 + (0.25 - t * t) * 0.85 * (0.7 + rnd() * 0.5)), r * 1.25, r]); } p.push([x + ln + (rnd() - 0.5) * w * 0.2, y - h * 0.5, w * 0.3, h * 0.13]);
  p.forEach(function (q) { d += q_blob(q[0], q[1], q[2], q[3], rnd, 8); m += q_blob(q[0] - q[2] * 0.14, q[1] - q[3] * 0.2, q[2] * 0.78, q[3] * 0.72, rnd, 7); }); p.slice(0, n).forEach(function (q) { l += q_blob(q[0] - q[2] * 0.26, q[1] - q[3] * 0.4, q[2] * 0.42, q[3] * 0.36, rnd, 6); }); for (i = 0; i < 7; i++) { var q = p[Math.floor(rnd() * p.length)]; f += circ(q[0] + (rnd() - 0.5) * q[2] * 1.5, q[1] + (rnd() - 0.3) * q[3] * 1.2, h * 0.018); }
  q_p(L, d, c.dark); q_p(L, m, c.mid); q_p(L, l + f, c.light); }
// a weeping cherry: a domed crown with strands hanging almost to the ground
function sakura_weep(L, x, y, h, rnd, c) { var w = h * 0.52, i, o = ['', '', '']; q_p(L, 'M' + PT(x - h * 0.045, y + 1) + 'Q' + PT(x - h * 0.02, y - h * 0.4) + ' ' + PT(x - h * 0.05, y - h * 0.8) + 'L' + PT(x + h * 0.04, y - h * 0.8) + 'Q' + PT(x + h * 0.02, y - h * 0.4) + ' ' + PT(x + h * 0.055, y + 1) + 'Z', c.trunk);
  // (each strand is a trail of blossom, puff over puff, thinning out to its tip: drawn as one tapered blade, they looked like spikes)
  for (i = 0; i < 30; i++) { var t = ((i * 7) % 30 + rnd()) / 15.5 - 1, sx = x + t * w * 0.9, sy = y - h * (0.9 - t * t * 0.3), ey = y - h * (0.12 + rnd() * 0.32), b = h * (0.034 + rnd() * 0.012), dr = t * w * 0.16, u = 0, z = 0;
    while (u < 1) { var pr = b * (1 - 0.62 * u) * (0.86 + 0.28 * hash(i * 17 + z)); o[i % 3] += circ(sx + dr * Math.sin(u * 1.57) + (hash(i * 31 + z) - 0.5) * b * 0.7, lerp(sy, ey, u), pr); u += pr * 1.3 / (ey - sy); z++; } }
  q_p(L, o[0], c.dark); q_p(L, o[1], c.mid); q_p(L, q_blob(x, y - h * 0.8, w * 0.96, h * 0.18, rnd, 11), c.dark); q_p(L, q_blob(x - w * 0.08, y - h * 0.84, w * 0.8, h * 0.14, rnd, 10), c.mid); q_p(L, o[2], c.light); q_p(L, q_blob(x - w * 0.22, y - h * 0.89, w * 0.42, h * 0.07, rnd, 7), c.light); }
// Mount Fuji: long concave slopes, a broken summit rim, snow running down in fingers, the right side in shade. c: {top, foot, shade, snow, snowD, rib}
function sakura_fuji(L, px, ptop, base, half, span, rnd, c) { var h = base - ptop, i, l = [], r = []; function X(t) { return half + (span - half) * (1 - Math.pow(Math.max(0, 1 - t), 1 / 2.3)); } function P(v, t) { return [px + v * X(t), ptop + t * h]; }
  for (i = 24; i >= 0; i--) { var t = Math.pow(i / 24, 1.5) * 0.985, j = i > 1 && i < 23 ? (rnd() - 0.5) * 3 : 0; l.push([px - X(t) + j, ptop + t * h]); r.unshift([px + X(t) + (rnd() - 0.5) * (i > 1 && i < 23 ? 3 : 0), ptop + t * h]); }
  var rim = [[-0.62, -0.012], [-0.3, 0.012], [0.02, 0.016], [0.3, -0.006], [0.66, 0.004]].map(function (q) { return [px + q[0] * half, ptop + q[1] * h]; }), body = poly(l.concat(rim, r));
  var gy = [ptop, ptop + h * 0.5, base]; function gr(a, b) { return q_lin(L, 0, gy[0], 0, base, [[0, a], [0.45, a], [1, b]]); }
  q_p(L, body, gr(c.top, c.foot)); q_clip(L, body, function () {
    var sh = [[px + half * 0.1, ptop - 4]]; for (i = 1; i <= 9; i++) sh.push([P(0.16 + i * 0.008 + (rnd() - 0.5) * 0.07, i / 9)[0], ptop + h * i / 9]); q_p(L, poly(sh.concat([[px + span * 1.1, base], [px + span * 1.1, ptop - 4]])), gr(c.shade, c.foot));
    // gullies in the rock
    var ra = '', rb = ''; for (i = 0; i < 38; i++) { var v = -0.97 + i * 0.052 + (rnd() - 0.5) * 0.04, t0 = 0.3 + rnd() * 0.34, t1 = t0 + 0.12 + rnd() * 0.3, a = P(v, t0), b = P(v + 0.01, t1), m = P(v + 0.012, (t0 + t1) / 2), n = P(v - 0.006, (t0 + t1) / 2); (v < 0.2 ? function (s) { ra += s; } : function (s) { rb += s; })(poly([a, m, b, n])); } q_p(L, ra, c.rib, 'opacity="0.36"'); q_p(L, rb, c.rib, 'opacity="0.6"');
    var sn = [[px - half * 1.4, ptop - 8]], N = 21; for (i = 0; i <= N; i++) { var v0 = -1.06 + 2.12 * i / N, lo = 0.21 + rnd() * 0.08, hi = lo + 0.04 + Math.pow(rnd(), 1.6) * 0.27; sn.push(P(v0 - 0.02, lo)); if (i < N) { sn.push(P(v0 + 0.026, (lo + hi) * 0.5)); sn.push(P(v0 + 0.036, hi - 0.012)); sn.push(P(v0 + 0.05, hi)); sn.push(P(v0 + 0.062, (lo + hi) * 0.5)); } } sn.push([px + half * 1.4, ptop - 8]);
    q_p(L, poly(sn), c.snow); q_clip(L, poly(sn), function () { q_p(L, poly(sh.concat([[px + span * 1.1, base], [px + span * 1.1, ptop - 4]])), c.snowD); var g = ''; for (i = 0; i < 13; i++) { var v = -0.9 + i * 0.145 + (rnd() - 0.5) * 0.06, t0 = 0.03 + rnd() * 0.1, t1 = t0 + 0.12 + rnd() * 0.16; g += poly([P(v, t0), P(v + 0.03, (t0 + t1) / 2), P(v + 0.006, t1), P(v - 0.012, (t0 + t1) / 2)]); } q_p(L, g, c.snowG); }); }); }
// a bank of cloud: lobes of very different size over a flat foot that melts away. c: [lit, shaded, foot]
function sakura_cloud(L, x, y, w, rnd, c, a) { var n = 6 + Math.round(rnd() * 3), pk = 0.3 + rnd() * 0.4, h = w * 0.17, b = '', f = '', i; for (i = 0; i < n; i++) { var u = (i + 0.2 + rnd() * 0.6) / n, e = Math.max(0.1, 1 - Math.abs(u - pk) / (u < pk ? pk : 1 - pk)), r = h * (0.2 + e * 0.42) * (0.7 + rnd() * 0.6), cx = x + (u - 0.5) * w * 0.9, cy = y - h * e * (0.3 + rnd() * 0.25); b += ell(cx, cy, r * 1.35, r); f += ell(cx - r * 0.2, cy + h * 0.07, r * 1.16, r * 0.88); }
  b += 'M' + PT(x + w * 0.6, y) + 'Q' + PT(x + w * 0.36, y - h * 0.3) + ' ' + PT(x, y - h * 0.34) + 'Q' + PT(x - w * 0.3, y - h * 0.34) + ' ' + PT(x - w * 0.56, y) + 'Z'; q_p(L, b, q_lin(L, 0, y - h, 0, y + h * 0.05, [[0, c[1], a], [0.42, c[1], a], [1, c[2], 0]])); q_p(L, f, q_lin(L, 0, y - h, 0, y, [[0, c[0], a], [0.45, c[0], a * 0.95], [0.94, c[0], 0]])); }
// a five-storey pagoda standing on (x, y), h tall. c: {roof, roofL, wall, post, rail, win, stone, metal}
function sakura_pagoda(L, x, y, h, c, lit) { var u = h / 128, i, yb = y; function pg(a, col) { q_p(L, poly(a.map(function (q) { return [x + q[0] * u, yb + q[1] * u]; })), col); } pg([[-24, 1], [-24, -4], [24, -4], [24, 1]], c.stone); pg([[4, 1], [4, -4], [24, -4], [24, 1]], c.stoneD); yb = y - 4 * u;
  for (i = 0; i < 5; i++) { var k = 1 - i * 0.12, w = 14.5 * k, sh = 10.5 - i * 0.35, e = 29 * k, rh = 7.4; pg([[-w, 0], [-w, -sh - 2], [w, -sh - 2], [w, 0]], c.wall); if (lit) pg([[-w * 0.62, -1.6], [-w * 0.62, -sh + 1], [w * 0.62, -sh + 1], [w * 0.62, -1.6]], c.win); pg([[w * 0.55, 0], [w * 0.55, -sh - 2], [w, -sh - 2], [w, 0]], c.wallD);
    [-1, -0.36, 0.36, 1].forEach(function (f) { pg([[w * f - 0.9, 0], [w * f - 0.9, -sh - 1], [w * f + 0.9, -sh - 1], [w * f + 0.9, 0]], c.post); }); pg([[-w * 0.3, -1], [-w * 0.3, -sh + 2.4], [w * 0.3, -sh + 2.4], [w * 0.3, -1]], lit ? c.win : c.door); pg([[-0.4, -1], [-0.4, -sh + 2.4], [0.4, -sh + 2.4], [0.4, -1]], c.post);
    if (i) { pg([[-w - 3, 0], [-w - 3, -3], [w + 3, -3], [w + 3, 0], [w + 2.2, 0], [w + 2.2, -2.2], [-w - 2.2, -2.2], [-w - 2.2, 0]], c.rail); pg([[-w - 3, 0.7], [-w - 3, -0.6], [w + 3, -0.6], [w + 3, 0.7]], c.rail); }
    pg([[-w * 1.35, -sh + 0.6], [-w * 1.6, -sh - 2], [w * 1.6, -sh - 2], [w * 1.35, -sh + 0.6]], c.post); yb -= sh * u;
    q_p(L, 'M' + PT(x - e * u, yb - 3.4 * u) + 'Q' + PT(x - e * 0.62 * u, yb + 0.6 * u) + ' ' + PT(x, yb + 0.6 * u) + 'Q' + PT(x + e * 0.62 * u, yb + 0.6 * u) + ' ' + PT(x + e * u, yb - 3.4 * u) + 'Q' + PT(x + e * 0.66 * u, yb - 2.8 * u) + ' ' + PT(x + w * 0.72 * u, yb - rh * u) + 'L' + PT(x - w * 0.72 * u, yb - rh * u) + 'Q' + PT(x - e * 0.66 * u, yb - 2.8 * u) + ' ' + PT(x - e * u, yb - 3.4 * u) + 'Z', c.roof);
    q_p(L, 'M' + PT(x - e * u, yb - 3.4 * u) + 'Q' + PT(x - e * 0.66 * u, yb - 2.8 * u) + ' ' + PT(x - w * 0.72 * u, yb - rh * u) + 'L' + PT(x - w * 0.1 * u, yb - rh * u) + 'Q' + PT(x - w * 0.5 * u, yb - 2 * u) + ' ' + PT(x - e * 0.7 * u, yb - 1.6 * u) + 'Z', c.roofL); yb -= (rh - 1) * u; }
  pg([[-3.4, 1], [-2.2, -2.4], [2.2, -2.4], [3.4, 1]], c.metal); pg([[-0.7, -2], [-0.5, -30], [0.5, -30], [0.7, -2]], c.metal); for (i = 0; i < 8; i++) pg([[-2.6 + i * 0.16, -5 - i * 2.3], [-2.6 + i * 0.16, -6.1 - i * 2.3], [2.6 - i * 0.16, -6.1 - i * 2.3], [2.6 - i * 0.16, -5 - i * 2.3]], c.metal); q_p(L, circ(x, yb - 27 * u, 1.3 * u), c.metal); }
// a low stone lantern on curved legs, the kind set beside water. c: {m, s, l, w, g}
function sakura_lamp(L, x, y, u, c) { function pg(a, col) { q_p(L, poly(a.map(function (q) { return [x + q[0] * u, y + q[1] * u]; })), col); } function pa(d, col) { q_p(L, d.replace(/-?[\d.]+ -?[\d.]+/g, function (s) { var q = s.split(' '); return PT(x + q[0] * u, y + q[1] * u); }), col); }
  pa('M-9 -24Q-11 -10 -13 0L-6 0Q-5 -12 1 -19L-1 -25Z', c.s); pa('M12 -24Q13 -11 15 -1L9 -1Q8 -12 3 -19L4 -25Z', c.s); pa('M-20 -24Q-27 -14 -26 1L-18 1Q-18 -12 -9 -18L-8 -25Z', c.m); pa('M20 -24Q28 -14 27 1L19 1Q18 -12 9 -18L8 -25Z', c.s); pa('M-20 -24Q-27 -14 -26 1L-23.6 1Q-24 -13 -16 -20Z', c.l);
  pg([[-23, -23], [-25, -28], [25, -28], [23, -23]], c.m); pg([[8, -23], [8, -28], [25, -28], [23, -23]], c.s); pg([[-25, -26.6], [-25, -28.6], [25, -28.6], [25, -26.6]], c.l);
  pg([[-15, -28], [-15, -49], [15, -49], [15, -28]], c.m); pg([[9, -28], [9, -49], [15, -49], [15, -28]], c.s); pg([[-10.5, -31], [-10.5, -46], [6, -46], [6, -31]], c.w); q_k(L, seg(x - 2.3 * u, y - 31 * u, x - 2.3 * u, y - 46 * u) + seg(x - 10.5 * u, y - 38.5 * u, x + 6 * u, y - 38.5 * u), c.b, n1(1.2 * u));
  pa('M-44 -48Q-42 -45 -36 -45L36 -45Q42 -45 44 -48Q26 -53 13 -67L-13 -67Q-26 -53 -44 -48Z', c.m); pa('M4 -67Q9 -54 20 -45L36 -45Q42 -45 44 -48Q26 -53 13 -67Z', c.s); pa('M-13 -67Q-26 -53 -44 -48L-36 -47.4Q-20 -52 -8 -67Z', c.l); pg([[-42, -46], [-37, -44.6], [37, -44.6], [42, -46], [38, -47.4], [-38, -47.4]], c.s);
  if (c.g) pa('M-30 -52Q-26 -48 -21 -50Q-17 -46 -12 -50Q-8 -49 -7 -56L-11 -66L-13 -67Q-22 -56 -30 -52Z', c.g); pg([[-8, -66], [-6, -70], [6, -70], [8, -66]], c.s); pa('M0 -83Q2 -79 5.4 -76Q7 -72 3.6 -70L-3.6 -70Q-7 -72 -5.4 -76Q-2 -79 0 -83Z', c.m); pa('M-1 -80Q-4 -76 -4 -73L-2.4 -73Q-2 -77 -1 -80Z', c.l); }
SCENES.sakura = function (W, H, dk, rnd) {
  var ph = H > W, hz = H * (ph ? 0.6 : 0.56), far = Lay(10), mid = Lay(0), near = Lay(0), q = SR(2203), i, x, y, t;
  var sky = dk ? 'linear-gradient(180deg,#170E26 0%,#33204A ' + b2_pct(hz / H * 0.5) + '%,#6E3F68 ' + b2_pct(hz / H * 0.84) + '%,#A05F7C ' + b2_pct(hz / H) + '%,#6E3F68 100%)' : 'linear-gradient(180deg,#BFD5EE 0%,#DDDDF0 ' + b2_pct(hz / H * 0.42) + '%,#F7E1EA ' + b2_pct(hz / H * 0.78) + '%,#FFEEE6 ' + b2_pct(hz / H) + '%,#FFEFEF 100%)';
  var mx = W * (ph ? 0.8 : 0.94), my = ph ? hz - 150 : hz * 0.56, g = mid, px = W * (ph ? 0.42 : 0.6), ptop = hz - H * (ph ? 0.18 : 0.315), half = ph ? 30 : 50, span = ph ? W * 0.98 : W * 0.6;
  if (dk) { var s1 = '', s2 = ''; for (i = 0; i < (ph ? 90 : 190); i++) { x = q() * W; y = Math.pow(q(), 1.3) * hz * 0.8; if (Math.hypot(x - mx, y - my) < 60) continue; if (q() < 0.8) s1 += circ(x, y, 0.5 + q() * 0.4); else s2 += circ(x, y, 0.9 + q() * 0.5); } q_p(g, s1, '#F5DCEE', 'opacity="0.6"'); q_p(g, s2, '#FFF4FA', 'opacity="0.9"'); q_moon(g, mx, my, ph ? 19 : 24, {f: '#FFF3EE', s: '#E6C9D2', g: '#F5B9D0'}, 0.5); }
  else { q_glow(g, mx, my, ph ? 190 : 300, '#FFF6DE', 0.95); q_p(g, circ(mx, my, ph ? 20 : 26), q_rad(g, mx, my, ph ? 20 : 26, [[0, '#FFFFFF'], [0.7, '#FFFCEF'], [1, '#FFF3D2']])); }
  var ca = dk ? 0.9 : 1; function cl(f) { return dk ? [mix('#5B3F70', '#A4688C', f), mix('#483060', '#8A5480', f), mix('#33204A', '#7E4A70', f)] : ['#FFFFFF', mix('#E9EDF8', '#F9E3EA', f), '#F9E3EA']; } (ph ? [[0.2, 0.2, 200], [0.86, 0.36, 170], [0.52, 0.5, 120]] : [[0.13, 0.36, 300], [0.33, 0.2, 210], [0.5, 0.42, 170], [0.76, 0.13, 240], [0.03, 0.62, 230], [0.97, 0.78, 260]]).forEach(function (c) { sakura_cloud(g, W * c[0], hz * c[1], c[2], q, cl(c[1]), ca); });
  // the far side of the lake is drawn once and shown again upside down as its reflection
  var id = q_id(), rid = q_id(); g.raw += '<g id="' + id + '">';
  sakura_fuji(g, px, ptop, hz + 2, half, span, SR(91), dk ? {top: '#54406C', shade: '#3F2E58', foot: '#7E4E76', rib: '#33244A', snow: '#CDBBDA', snowD: '#9682B0', snowG: '#8D79AA'} : {top: '#A9A6CB', shade: '#9391BC', foot: '#DDCADD', rib: '#8A88B6', snow: '#FFFFFF', snowD: '#C9CDE8', snowG: '#B9BEDD'});
  sakura_cloud(g, px - span * 0.34, hz - (hz - ptop) * 0.26, ph ? 150 : 300, q, cl(0.86), ca); sakura_cloud(g, px + span * 0.42, hz - (hz - ptop) * 0.32, ph ? 140 : 270, q, cl(0.8), ca);
  // wooded hills on either side
  function hill(x0, x1, top, seed, c0, c1, step) { var r = SR(seed), p = 'M' + PT(x0, hz + 2), n = Math.round((x1 - x0) / step), i; for (i = 0; i <= n; i++) { var u = i / n, hh = top * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u))), 0.8) * (0.86 + 0.14 * Math.sin(u * 9 + seed)) + (r() - 0.5) * step * 0.5; p += (i ? 'Q' + PT(x0 + (u - 0.5 / n) * (x1 - x0), hz - hh - step * (0.3 + r() * 0.4)) + ' ' : 'L') + PT(x0 + u * (x1 - x0), hz - Math.max(0, hh)); } q_p(g, p + 'L' + PT(x1, hz + 2) + 'Z', q_lin(g, 0, hz - top, 0, hz, [[0, c0], [1, c1]])); }
  var hs = ph ? 0.62 : 1; hill(-W * 0.2, W * (ph ? 0.36 : 0.3), 74 * hs, 5, dk ? '#4A3560' : '#A8AEC6', dk ? '#75486F' : '#DCCBDA', 12 * hs); hill(W * (ph ? 0.72 : 0.78), W * 1.2, 86 * hs, 8, dk ? '#4A3560' : '#A8AEC6', dk ? '#75486F' : '#DCCBDA', 12 * hs); hill(-W * 0.12, W * 0.2, 44 * hs, 12, dk ? '#3A2B4C' : '#8FA39F', dk ? '#59385C' : '#BFC0B8', 9 * hs); hill(W * 0.86, W * 1.14, 50 * hs, 14, dk ? '#3A2B4C' : '#8FA39F', dk ? '#59385C' : '#BFC0B8', 9 * hs);
  // the far bank: pines, a few houses, the pagoda, and cherry trees in loose groups
  var gx = W * (ph ? 0.2 : 0.14), gy = hz - 3, gs = ph ? 0.78 : 1.12, tC = dk ? [{trunk: '#2B1728', dark: '#8E4468', mid: '#B9618A', light: '#DE8FB0'}, {trunk: '#2B1728', dark: '#A0557A', mid: '#CB7C9F', light: '#EDAAC4'}] : [{trunk: '#6E4E52', dark: '#E798B4', mid: '#F5B9CD', light: '#FCDCE6'}, {trunk: '#6E4E52', dark: '#EFB2C6', mid: '#FACFDC', light: '#FFEDF2'}];
  var pC = dk ? ['#1F2A35', '#2C3B45'] : ['#5F7F74', '#7C9A8A']; function pine(x, h) { var d = '', l = '', n = 6, i; for (i = 0; i < n; i++) { var ty = hz - 2 - h * (1 - i / n), w = h * (0.05 + 0.03 * i) * (0.85 + q() * 0.3), b = h / n * 1.5; d += 'M' + PT(x, ty) + 'Q' + PT(x - w * 0.5, ty + b * 0.6) + ' ' + PT(x - w, ty + b) + 'Q' + PT(x, ty + b * 0.8) + ' ' + PT(x + w * (0.8 + q() * 0.3), ty + b * 0.96) + 'Q' + PT(x + w * 0.5, ty + b * 0.6) + ' ' + PT(x, ty) + 'Z'; l += 'M' + PT(x, ty + b * 0.1) + 'Q' + PT(x - w * 0.5, ty + b * 0.6) + ' ' + PT(x - w, ty + b) + 'Q' + PT(x - w * 0.4, ty + b * 0.84) + ' ' + PT(x, ty + b * 0.1) + 'Z'; } q_p(g, d, pC[0]); q_p(g, l, pC[1]); }
  (ph ? [[0.02, 40], [0.09, 52], [0.31, 46], [0.93, 44]] : [[0.045, 62], [0.075, 78], [0.098, 58], [0.185, 72], [0.207, 56], [0.955, 74], [0.98, 60], [0.905, 50], [0.415, 34], [0.43, 40]]).forEach(function (p) { pine(W * p[0], p[1]); });
  function house(x, w, h) { var y = hz - 2; q_p(g, rect(x - w / 2, y - h, w, h), dk ? '#6E5566' : '#F1E6DC'); q_p(g, rect(x + w * 0.2, y - h, w * 0.3, h), dk ? '#57424F' : '#DCCDC6'); q_p(g, poly([[x - w * 0.64, y - h + 1], [x - w * 0.4, y - h * 1.75], [x + w * 0.4, y - h * 1.75], [x + w * 0.64, y - h + 1]]), dk ? '#2C2338' : '#737A92'); q_p(g, poly([[x - w * 0.64, y - h + 1], [x - w * 0.4, y - h * 1.75], [x - w * 0.1, y - h * 1.75], [x - w * 0.24, y - h + 1]]), dk ? '#3E3350' : '#8D94AB'); q_p(g, rect(x - w * 0.34, y - h * 0.72, w * 0.2, h * 0.4) + rect(x - w * 0.02, y - h * 0.72, w * 0.16, h * 0.72), dk ? '#FFD28A' : '#8A6A5E'); }
  (ph ? [[0.77, 24, 11], [0.86, 19, 9]] : [[0.775, 34, 15], [0.812, 26, 12], [0.862, 32, 14], [0.285, 28, 13]]).forEach(function (h) { house(W * h[0], h[1], h[2]); });
  sakura_pagoda(g, gx, gy, 132 * gs, dk ? {roof: '#33263F', roofL: '#4C3B5A', wall: '#8A5A62', wallD: '#6A4350', post: '#8E3F46', rail: '#A34B50', win: '#FFCB82', door: '#5E3440', stone: '#75657A', stoneD: '#5C4E62', metal: '#B08A5E'} : {roof: '#6C7088', roofL: '#8A8FA6', wall: '#F6E9E2', wallD: '#E0CBC8', post: '#BC5852', rail: '#CC6A60', win: '#FFCB82', door: '#8F5550', stone: '#C4BAC0', stoneD: '#A89EA8', metal: '#A98A55'}, dk);
  q = SR(6124); var sp = [], k = 0, wp = ph ? 0.6 : 0.335; for (x = -14; x < W + 20; x += (ph ? 17 : 26) + q() * q() * (ph ? 60 : 110)) { if (Math.abs(x - gx) < (ph ? 26 : 40) || Math.abs(x - W * wp) < 34) continue; sp.push([x, (ph ? 22 : 30) + q() * (ph ? 16 : 26)]); }
  sp.sort(function () { return q() - 0.5; }).forEach(function (s, i) { var ty = hz - 1.5 + (i % 3) * 0.8; sakura_tree(g, s[0], ty, s[1], q, tC[q() < 0.55 ? 0 : 1]); }); sakura_weep(g, W * wp, hz, ph ? 48 : 68, q, tC[0]);
  // the bank itself, a low stone wall with grass on top
  var bk = 'M' + PT(-60, hz - 2), bs = ''; for (x = -60; x < W + 60; x += 7) { bk += 'L' + PT(x, hz - 3.4 - q() * 1.8); if (q() < 0.7) bs += rrect(x, hz - 0.5, 3.5 + q() * 4, 3, 1.2); } q_p(g, bk + 'L' + PT(W + 60, hz + 3) + 'L' + PT(-60, hz + 3) + 'Z', dk ? '#3E3A3C' : '#A5AF8C'); q_p(g, rect(-60, hz - 0.6, W + 120, 4), dk ? '#4B3E50' : '#B3A9B6'); q_p(g, bs, dk ? '#6A5A6E' : '#D3CAD4');
  if (dk) { for (x = W * 0.03; x < W; x += (ph ? 44 : 62) + q() * 46) { q_k(g, seg(x, hz - 1, x, hz - 13), '#2B1728', 1); q_p(g, rrect(x - 2, hz - 18, 4, 6, 1.6), '#FFD9A0'); q_glow(g, x, hz - 15, 26, '#FFB877', 0.5); } }
  else for (x = W * 0.03; x < W; x += (ph ? 44 : 62) + q() * 46) { q_k(g, seg(x, hz - 1, x, hz - 13), '#8A6A6A', 0.9); q_p(g, rrect(x - 2, hz - 18, 4, 6, 1.6), '#FFF6EE'); q_p(g, rect(x - 2, hz - 14.6, 4, 1.2), '#E88CA6'); }
  g.raw += '</g>'; var rt = hz + 3.4, wb = dk ? ['#7E4A6C', '#4B2C50', '#231433'] : ['#F6E0E6', '#DFD3E8', '#BFC6E2'];
  q_p(g, rect(-60, rt, W + 120, H - rt + 60), q_lin(g, 0, rt, 0, H, [[0, wb[0]], [0.4, wb[1]], [1, wb[2]]]));
  q_clip(g, rect(-60, rt, W + 120, H), function () { g.raw += '<use href="#' + id + '" transform="matrix(1 0 0 -0.72 0 ' + n1(rt + rt * 0.72) + ')" opacity="' + (dk ? 0.5 : 0.55) + '"/>'; });
  q_p(g, rect(-60, rt, W + 120, H - rt + 60), q_lin(g, 0, rt, 0, rt + (hz - ptop) * 0.86, [[0, wb[1], 0.05], [0.6, wb[1], 0.4], [1, wb[1], 0.72]]));
  // still water: broken bands of light, closer and thinner toward the far bank
  function lens(x, y, w, h) { return 'M' + PT(x - w, y) + 'Q' + PT(x, y - h) + ' ' + PT(x + w, y) + 'Q' + PT(x, y + h) + ' ' + PT(x - w, y) + 'Z'; }
  var w1 = '', w2 = ''; for (i = 0; i < (ph ? 60 : 130); i++) { t = Math.pow(q(), 1.5); y = rt + 3 + t * (H - rt); var lw = (10 + q() * 34) * (0.5 + t * 1.5), lx = q() * W; if (i % 2) w1 += lens(lx, y, lw, 0.7 + t * 1.6); else w2 += lens(lx, y, lw, 0.7 + t * 2); } q_p(g, w1, dk ? '#D79AC0' : '#FFFFFF', 'opacity="' + (dk ? 0.22 : 0.6) + '"'); q_p(g, w2, dk ? '#1C0F2B' : '#A9A5CE', 'opacity="' + (dk ? 0.3 : 0.26) + '"');
  var gl = ''; for (y = rt + 5; y < H - 10; y += 5 + q() * 9) { t = (y - rt) / (H - rt); if (q() < 0.8) gl += lens(mx + (q() - 0.5) * (12 + 40 * t), y, (7 + q() * 24) * (0.5 + t), 0.9 + t * 1.3); } q_p(g, gl, dk ? '#FFDCE8' : '#FFF8E4', 'opacity="' + (dk ? 0.5 : 0.75) + '"');
  // petals on the water, thin everywhere and gathered into rafts near the bank
  var fp = ['', '', ''];
  function dots(n) { for (var i = 0; i < n; i++) { var t = Math.pow(q(), 0.8), y = rt + 8 + t * (H - rt - 8), s = 1.6 + t * 3; fp[i % 3] += ell(q() * W, y, s, s * 0.4); } } dots(ph ? 50 : 120);
  function raft2(cx, cy, rx, ry, n) { for (var i = 0; i < n; i++) { var a = q() * 6.28, r = Math.pow(q(), 0.7), s = 2 + 3.2 * (cy - hz) / (H - hz); fp[i % 3] += ell(cx + Math.cos(a) * r * rx, cy + Math.sin(a) * r * ry + Math.cos(a) * r * ry * 0.4, s * (0.7 + q() * 0.6), s * 0.4); } }
  (ph ? [[0.62, 0.95, 90, 9, 46], [0.2, 0.86, 60, 5, 20], [0.8, 0.72, 50, 3, 16]] : [[0.62, 0.95, 170, 13, 90], [0.4, 0.86, 120, 7, 44], [0.72, 0.8, 90, 5, 30], [0.08, 0.96, 120, 9, 50], [0.24, 0.72, 90, 4, 26]]).forEach(function (r) { raft2(W * r[0], H * r[1], r[2], r[3], r[4]); });
  var bx = W * (ph ? 0.655 : 0.15), by = H * (ph ? 0.865 : 0.9), bu = ph ? 0.72 : 1.15, bC = dk ? {o: '#5A3D44', d: '#3C2832', l: '#7E5A5C', i: '#2E1E2A'} : {o: '#A97C5E', d: '#855C48', l: '#CDA17C', i: '#6B4A3E'};
  bp('M-80 4Q0 10 84 4L101 18Q60 13.4 0 13Q-60 13.4 -96 16Z', bC.d, 'opacity="' + (dk ? 0.5 : 0.3) + '"', g);
  q_p(g, fp[0], dk ? '#C97FA3' : '#F6B6CA'); q_p(g, fp[1], dk ? '#E3A3BF' : '#FCD3DF'); q_p(g, fp[2], dk ? '#A9628A' : '#EE9FB9');
  // a flat-bottomed boat tied to a post
  function bp(d, c, x, L) { q_p(L || near, d.replace(/-?[\d.]+ -?[\d.]+/g, function (s) { var z = s.split(' '); return PT(bx + z[0] * bu, by + z[1] * bu); }), c, x); }
  bp('M-98 -17Q-60 -7 0 -6Q60 -7 104 -21L84 5Q0 11 -80 5Z', bC.o); bp('M-98 -17Q-60 -7 0 -6Q60 -7 104 -21Q60 -14 0 -13Q-56 -13 -98 -17Z', bC.i); bp('M-98 -17Q-60 -7 0 -6Q60 -7 104 -21L102 -17Q60 -3 0 -2.6Q-60 -3 -96.4 -13.6Z', bC.l); bp('M-88 -4Q0 6 94 -7L92 -5Q0 8 -87 -2Z', bC.d); bp('M-80 5Q0 11 84 5L86 2.4Q0 8 -82 2.4Z', bC.d); bp('M-46 -9.6L-40 -14L-30 -13.4L-36 -8.4Z', bC.l); bp('M36 -8L30 -13L40 -13.4L47 -9Z', bC.l);
  bp('M-60 -13L58 -22L59 -20.4L-58 -11Z', dk ? '#8E7060' : '#D9B98C'); bp('M-84 -10L-60 -14.6L-57 -10.4L-80 -5.6Z', dk ? '#8E7060' : '#D9B98C'); var bpt = ''; for (i = 0; i < 12; i++) bpt += ell(bx + (-20 + q() * 60) * bu, by + (-10 + q() * 3) * bu, 2.2 * bu, 1 * bu); q_p(near, bpt, dk ? '#D98FB0' : '#FAC6D5');
  var pst = bx + 124 * bu; q_p(near, rect(pst - 3.4 * bu, by - 34 * bu, 7 * bu, 42 * bu), bC.o); q_p(near, rect(pst + 0.6 * bu, by - 34 * bu, 3 * bu, 42 * bu), bC.d); q_p(near, ell(pst, by - 34 * bu, 3.5 * bu, 1.3 * bu), bC.l); q_p(near, ell(pst, by + 8 * bu, 8 * bu, 1.8 * bu), dk ? '#1C0F2B' : '#9C97C0', 'opacity="0.5"'); q_p(near, rect(pst - 3 * bu, by + 8.6 * bu, 6 * bu, 15 * bu), bC.d, 'opacity="0.22"'); q_k(near, 'M' + PT(bx + 101 * bu, by - 18 * bu) + 'Q' + PT(bx + 113 * bu, by - 8 * bu) + ' ' + PT(pst, by - 22 * bu) + 'M' + PT(pst - 3.6 * bu, by - 23 * bu) + 'L' + PT(pst + 3.6 * bu, by - 22 * bu), dk ? '#B39A86' : '#B5966A', n1(1.3 * bu));
  // the near bank with its lantern: grass over a stony edge
  var lxp = W * (ph ? 0.13 : 0.9), lb = ph ? H - 74 : H - 26, ls = ph ? 0.82 : 1.12, e0 = ph ? -30 : W * 0.735, e1 = ph ? W * 0.46 : W + 30, ed = [], N = 14; for (i = 0; i <= N; i++) { t = i / N; var up = ph ? 1 - Math.pow(t, 2.6) : 1 - Math.pow(1 - t, 2.8); ed.push([lerp(e0, e1, t), H + 8 - (H + 8 - lb + 16 * ls) * up + (q() - 0.5) * 4]); }
  q_glow(near, lerp(e0, e1, 0.5), H, (e1 - e0) * 0.62, dk ? '#150B22' : '#9A97C4', dk ? 0.6 : 0.4, 0.3); q_p(near, q_smooth(ed) + 'L' + PT(e1, H + 40) + 'L' + PT(e0, H + 40) + 'Z', q_lin(near, 0, lb - 20 * ls, 0, H, dk ? [[0, '#4C4A46'], [1, '#2A2230']] : [[0, '#B9C795'], [1, '#8EA271']]));
  var rk = dk ? ['#3C3142', '#5A4C60', '#7A6A80'] : ['#9A92A2', '#BDB5C2', '#DDD6DE'], ld = 0;
  function lant(g, m) { if (g && dk) { q_glow(near, lxp, lb - 38 * ls, 130 * ls, '#FFB46E', 0.6); q_glow(near, lxp, lb + 4, 120 * ls, '#FFB46E', 0.4, 0.22); }
    if (m) { q_p(near, ell(lxp + 6 * ls, lb + 1, 38 * ls, 5 * ls), dk ? 'rgba(14,6,20,0.5)' : 'rgba(70,84,60,0.36)'); sakura_lamp(near, lxp, lb, ls, dk ? {m: '#6C6074', s: '#4A4054', l: '#9A8BA0', w: '#FFD894', b: '#8E6446', g: '#56604E'} : {m: '#BDB7BF', s: '#968F9E', l: '#DEDAE0', w: '#6F6876', b: '#A9A2AE', g: '#9DB077'}); } }
  for (i = 0; i < N; i++) { t = (i + 0.2 + q() * 0.6) / N; if (ph ? t < 0.1 : t > 0.9) continue; var a = ed[i], b = ed[i + 1], rx2 = (a[0] + b[0]) / 2, ry2 = (a[1] + b[1]) / 2, sz = (ph ? 13 : 19) * (0.6 + q() * 0.8); if (ry2 > H + 2) continue; if (ph && !ld && ry2 + 5 > lb + 2) { ld = 1; lant(1, 1); } q_rock(near, rx2, ry2 + 5, sz * 1.5, sz * 0.7, q, rk); }
  if (!ld) lant(1, 0);
  function onBank(x) { var j = 0; while (j < N - 1 && ed[j + 1][0] < x) j++; return lerp(ed[j][1], ed[j + 1][1], Math.max(0, Math.min(1, (x - ed[j][0]) / (ed[j + 1][0] - ed[j][0])))); }
  var gt = ['', '']; for (i = 0; i < (ph ? 26 : 54); i++) { x = lerp(e0 + 10, e1 - 14, q()); y = onBank(x) + 8 + q() * q() * 60; if (y > H + 6 || (y < lb + 18 && Math.abs(x - lxp) < 42 * ls)) continue; gt[i % 2] += q_tuft(x, y, 9 + q() * 9, q, 5); } q_p(near, gt[0], dk ? '#3A3B3C' : '#7E9762'); q_p(near, gt[1], dk ? '#5E5E54' : '#A9BE82'); if (!ld) lant(0, 1);
  var bpet = ['', '']; for (i = 0; i < (ph ? 26 : 60); i++) { x = lerp(e0 + 6, e1 - 6, q()); y = onBank(x) + 6 + q() * 40; if (y < H && !(Math.abs(x - lxp) < 28 * ls && y < lb + 3)) bpet[i % 2] += sakura_petal(x, y, 4 + q() * 3, 3, q() * 360); } q_p(near, bpet[0], dk ? '#D98FB0' : '#F7B9CC'); q_p(near, bpet[1], dk ? '#B56A8F' : '#FDDDE6');
  // the flowering branch: bark, twigs, then clusters of blossoms on short stalks
  var P = ph ? [[W + 34, H * 0.79], [W * 0.66, H * 0.655], [W * 0.13, H * 0.705]] : [[W + 34, H * 0.05], [W * 0.82, H * 0.3], [W * 0.5, H * 0.35]], w0 = ph ? 15 : 22, f = {bk: '', bs: '', bl: '', st: '', a: '', b: '', c: '', q: '', m: '', n: '', bd: '', lf: ''}, budL = [], flw = [];
  q = SR(771);
  function limb(p0, p1, p2, a, b, N) { var L = [], R = [], M = [], T = [], i; for (i = 0; i <= N; i++) { var t = i / N, p = b2_qpt(p0, p1, p2, t), v = b2_qpt(p0, p1, p2, Math.min(1, t + 0.02)), u = b2_qpt(p0, p1, p2, Math.max(0, t - 0.02)), dx = v[0] - u[0], dy = v[1] - u[1], m = Math.hypot(dx, dy) || 1, w = lerp(a, b, t) / 2 * (0.88 + q() * 0.3), nx = -dy / m, ny = dx / m; if (ny < 0) { nx = -nx; ny = -ny; } L.push([p[0] - nx * w, p[1] - ny * w]); R.unshift([p[0] + nx * w, p[1] + ny * w]); M.unshift([p[0] + nx * w * 0.1, p[1] + ny * w * 0.1]); T.push([p[0] - nx * w * 0.45, p[1] - ny * w * 0.45]); }
    f.bk += q_smooth(L.concat(R), 1); f.bs += poly(R.concat(M.slice().reverse())); if (a > 5) f.bl += q_smooth(T); }
  // (spread round the twig, each a different pink from the next: thrown down at random they ran together into one ragged patch)
  function cluster(x, y, s, n) { var a0 = 0, k0 = 0; for (var i = 0; i < n; i++) { var a = q() * 6.28, d = s * (0.62 + q() * 0.5); if (!i) a0 = a; else a = a0 + (i + (a / 6.28 - 0.5) * 0.4) * 6.28 / n; var fx = x + Math.cos(a) * d, fy = y + Math.sin(a) * d * 0.8 + s * 0.35, r = s * (0.62 + q() * 0.28), kk = q(); if (!i) k0 = kk; else kk = (k0 + i * 0.36) % 1; f.st += 'M' + PT(x, y) + 'Q' + PT((x + fx) / 2, y + s * 0.1) + ' ' + PT(fx, fy); sakura_bloom(f, kk < 0.34 ? 'a' : kk < 0.74 ? 'b' : 'c', fx, fy, r, q() * 72, q() < 0.62 ? 0.86 + q() * 0.14 : 0.46 + q() * 0.2); flw.push([fx, fy]); }
    if (q() < 0.5) { var bx2 = x + (q() - 0.5) * s * 1.6, by2 = y + s * (1.1 + q() * 0.5); f.st += seg(x, y, bx2, by2); f.bd += leaf(bx2, by2 - s * 0.1, s * 0.6, s * 0.22, 90 + (q() - 0.5) * 50); } }
  limb(P[0], P[1], P[2], w0, 3, 20); var bs2 = ph ? 9 : 12.5; [0.1, 0.2, 0.31, 0.41, 0.53, 0.62, 0.74, 0.84, 0.93].forEach(function (t, k) { var o = b2_qpt(P[0], P[1], P[2], t), up = k % 2 ? -1 : 1, len = (ph ? 62 : 118) * (1 - t * 0.42) * (0.72 + q() * 0.5), e = [o[0] - len * (0.55 + q() * 0.25), o[1] - up * len * (0.5 + q() * 0.3)], m = [o[0] - len * 0.12, o[1] - up * len * 0.44]; limb(o, m, e, lerp(w0 * 0.42, 3, t), 1.4, 7);
    if (len > (ph ? 40 : 70)) { var o2 = b2_qpt(o, m, e, 0.55), e2 = [o2[0] - len * 0.34, o2[1] + up * len * 0.1]; limb(o2, [o2[0] - len * 0.16, o2[1] - up * len * 0.04], e2, 2.6, 1.2, 4); cluster(e2[0], e2[1], bs2 * 0.86, 3); }
    [0.42, 0.72, 1].forEach(function (z, i) { if (i < 2 && q() < 0.2) return; var p = b2_qpt(o, m, e, z); cluster(p[0], p[1], bs2 * (0.82 + q() * 0.24), 2 + Math.round(q() * 2)); }); });
  for (t = 0.06; t < 0.98; t += 0.075 + q() * 0.05) { var p = b2_qpt(P[0], P[1], P[2], t), sd = q() < 0.5 ? -1 : 1, lw2 = lerp(w0, 3, t) / 2; cluster(p[0], p[1] + sd * lw2, bs2 * (0.85 + q() * 0.3), 2 + Math.round(q() * 2)); if (q() < 0.75) { var bdx = p[0] - 8 - q() * 10, bdy = p[1] - sd * (lw2 + bs2 * (0.7 + q() * 0.4)); budL.push({x: bdx, y: bdy, t: t}); f.st += 'M' + PT(p[0], p[1] - sd * lw2 * 0.8) + 'Q' + PT(bdx, p[1] - sd * lw2) + ' ' + PT(bdx, bdy); } }
  cluster(P[2][0], P[2][1], bs2 * 0.9, 3);
  budL.forEach(function (b) { f.bd += leaf(b.x, b.y - 1, 7.5, 2.8, b.y > b2_qpt(P[0], P[1], P[2], b.t)[1] ? 90 : -100); });
  var col = dk ? {bk: '#4A2C38', bs: '#2C1826', bl: '#7C5560', st: '#7F5A56', a: '#E58FB2', b: '#F4B4CC', c: '#FBD3E1', q: '#C96C94', m: '#C34D7C', n: '#F7DDB0', bd: '#CE5A88'} : {bk: '#7B5650', bs: '#5A3B3A', bl: '#A98076', st: '#9A7A5E', a: '#F5A9C1', b: '#FCCBDA', c: '#FFE6ED', q: '#EE96B2', m: '#DB5F87', n: '#FFF3CF', bd: '#E0668F'}, parts = [['bk'], ['bs'], ['bl', 1.6], ['st', 1.1], ['bd'], ['a'], ['b'], ['c'], ['q', 0.8], ['n', 0.8], ['m']];
  if (ANIM) { ANIM.branch = {piv: P[0], P: P, w0: w0, parts: parts.map(function (z) { return {d: f[z[0]], c: col[z[0]], w: z[1]}; }), buds: budL, flw: flw, c: col, r: bs2 * 0.86}; ANIM.petals = []; ANIM.hz = hz; ANIM.pc = dk ? 'rgba(250,180,208,0.88)' : '#F8B4C9'; ANIM.rc = dk ? 'rgba(255,215,235,' : 'rgba(255,255,255,'; }
  else parts.forEach(function (z) { if (z[1]) q_k(near, f[z[0]], col[z[0]], z[1]); else q_p(near, f[z[0]], col[z[0]]); });
  var pt = ''; spread(0, 0, W, H, ph ? 70 : 90, ph ? 80 : 90, rnd, 1).forEach(function (c) { if (c.q < 0.45) { if (ANIM) ANIM.petals.push({x: c.x, y: c.y, L: 7 + c.r * 4, w: 5 + c.r * 2.4, a: c.k * 360}); else if (c.y < hz - 6) pt += sakura_petal(c.x, c.y, 7 + c.r * 4, 5 + c.r * 2.4, c.k * 360); } }); q_p(near, pt, dk ? '#EFA9C6' : '#F8B4C9');
  return {sky: sky, far: far, mid: mid, near: near, band: {top: hz + 2, bg: dk ? 'linear-gradient(180deg,#7E4A6C,#231433)' : 'linear-gradient(180deg,#F6E0E6,#BFC6E2)'}};
};

// one tier of a fir: a skirt of drooping boughs, the middle ones hanging lower because they point at us. u0..u1: which part of the skirt (-1 left edge, 1 right edge)
function b7_blades(d, w0, w1) { var tk = d.match(/[MQqLl]|-?[\d.]+/g) || [], i = 0, x = 0, y = 0, out = ''; function num() { return parseFloat(tk[i++]); }
  function blade(x0, y0, cx, cy, x1, y1) { var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, a = w0 / 2, b = w1 / 2, m = (a + b) / 2;
    out += 'M' + PT(x0 - nx * a, y0 - ny * a) + ' Q' + PT(cx - nx * m, cy - ny * m) + ' ' + PT(x1 - nx * b, y1 - ny * b) + (b > 0.05 ? ' L' + PT(x1 + nx * b, y1 + ny * b) : '') + ' Q' + PT(cx + nx * m, cy + ny * m) + ' ' + PT(x0 + nx * a, y0 + ny * a) + ' Z '; }
  while (i < tk.length) { var c = tk[i++];
    if (c === 'M') { x = num(); y = num(); }
    else if (c === 'q') { var cx = x + num(), cy = y + num(), ex = x + num(), ey = y + num(); blade(x, y, cx, cy, ex, ey); x = ex; y = ey; }
    else if (c === 'Q') { var qx = num(), qy = num(), fx = num(), fy = num(); blade(x, y, qx, qy, fx, fy); x = fx; y = fy; }
    else if (c === 'l') { var lx = x + num(), ly = y + num(); blade(x, y, (x + lx) / 2, (y + ly) / 2, lx, ly); x = lx; y = ly; }
    else if (c === 'L') { var mx = num(), my = num(); blade(x, y, (x + mx) / 2, (y + my) / 2, mx, my); x = mx; y = my; } }
  return out; }
// Stars that would sit on top of a (see-through) cloud are left out
var UIC = {"balloons":{"L":["#2F6E9E","#1E4A73","rgba(255,255,255,0.84)","#1B2B3A","#566878","#B8483A","#B8483A","#C9692E","#FFFFFF"],"D":["#2A2556","#16132F","rgba(26,22,50,0.78)","#F3EEFA","#B5ABCB","#F2A25C","#F2A25C","#F7C27A","#1D1733"]}};
var PAL = {"sakura":{"L":{"bg":"#FFF4F7","sf":"#FFFFFF","ink":"#3B1D2B","mu":"#8C6474","ln":"#F5D6E1","ac":"#C9427A","bf":"#FFFFFF","spine":"linear-gradient(180deg,#A8456F,#6E2A4B)","bt":"linear-gradient(135deg,#C9427A,#E8688A)"},"D":{"bg":"#1D0F16","sf":"#2B1621","ink":"#FCE9F1","mu":"#C99AAF","ln":"#4A2637","ac":"#FF86B5","bf":"#2E0918","spine":"linear-gradient(180deg,#5A2240,#13080E)","bt":"linear-gradient(135deg,#FF86B5,#FF9E9E)"}}};
function hexA(c, a) { if (!/^#[0-9A-Fa-f]{6}$/.test(c)) return c; var n = parseInt(c.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
function buildScene(theme, mode, device) {
  var desk = device !== 'phone', W = desk ? 1280 : 390, H = desk ? 800 : 844, bw = desk ? W - 80 : W, bh = H, dk = mode === 'dark';
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var fn = SCENES[theme] || SCENES.balloons, s = fn(bw, bh, dk, SR(seed + (desk ? 7 : 13))), u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0);
  return {W: W, H: H, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: (-40) + ' ' + (-40) + ' ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf,
       ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'} :
       {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'}};
}


// engines_seed.js
var ENGINES = {};
// How many pixels one unit of the scene covers on this screen (the app says so before it makes an engine). The pictures an engine
// draws once and then moves about are made at least that fine: made coarser, they looked blurry on sharp and on big screens
var PXS = 2;
function setScale(s) { PXS = Math.max(1, Math.min(4, s || 2)); }
function hiK(k) { return Math.max(k || 1, PXS); }
function hash(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  // animation engines

function b2_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function b2_back(u) { u = Math.max(0, Math.min(1, u)); var c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); }
// soft round glow
function b2_canvas(w, h) { var c; if (typeof document !== 'undefined') { c = document.createElement('canvas'); c.width = w; c.height = h; } else c = new OffscreenCanvas(w, h); return c; }
// soft round glow pre-rendered once to a small sprite, then placed with drawImage
function b2_soft(c0, rgb) { var S = 128, cv = b2_canvas(S, S), c = cv.getContext('2d'), g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(0.45, 'rgba(' + rgb + ',0.45)'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, S, S); return cv; }
function b2_dot(c, g, x, y, r, a) { c.globalAlpha = a; c.drawImage(g, x - r, y - r, r * 2, r * 2); }
function b2_wrap(p, W, H, m) { if (p.x > W + m) p.x -= W + 2 * m; else if (p.x < -m) p.x += W + 2 * m; }

// Winter: blowing snow, curling chimney smoke; finish = the snowman tips his hat and waves
ENGINES.sakura = function (A, v, dk) {
  var W = v.bw, H = v.bh, B = A.branch, hz = A.hz, piv = B.piv, petals = [], gP = null, ph = !v.desk;
  var parts = B.parts.filter(function (p) { return p.d; }).map(function (p) { return {p: new Path2D(p.d), c: p.c, w: p.w}; }), sway = 0, amp = 7 / Math.max(200, Math.hypot(piv[0] - W * 0.5, piv[1] - H * 0.5));
  var buds = B.buds.slice().sort(function (a, b) { return a.t - b.t; }).map(function (b) { return {x: b.x, y: b.y, tB: -1, tE: -1}; }), br = B.r * 1.25; var bloom = {p: '', q: '', m: '', n: ''}; sakura_bloom(bloom, 'p', 0, 0, 10, 18, 1); ['p', 'q', 'm', 'n'].forEach(function (k) { bloom[k] = new Path2D(bloom[k]); });
  function land(i, y) { var l = hz + 14 + hash(i + 40) * (H - hz - 24); return y > l - 10 ? Math.min(H + 40, y + 60 + hash(i + 41) * 120) : l; }
  A.petals.forEach(function (p, i) { petals.push({x: p.x, y: p.y, a: p.a * Math.PI / 180, L: p.L, p: new Path2D(sakura_petal(-p.L / 2, 0, p.L, p.w, 0)), vy: 11 + p.L * 0.5, spin: (hash(i) - 0.5) * 1.6, ph: hash(i + 2) * 6.28, fr: 1 + hash(i + 3) * 1.4, land: land(i, p.y), fl: -1, n: i, age: 9, vx: 0, lc: 1}); });
  var bird = null, bs = ph ? 1.6 : 2.1, perch = b2_qpt(B.P[0], B.P[1], B.P[2], ph ? 0.5 : 0.62), pw = lerp(B.w0, 3, ph ? 0.5 : 0.62) / 2;
  perch = [perch[0], perch[1] - pw - 7 * bs];
  var cBody = dk ? '#7E9450' : '#9DB65A', cBelly = dk ? '#C9C0A8' : '#EFE9D6', cWing = dk ? '#566B3A' : '#6E8A3E', cWD = dk ? '#3E4E2C' : '#4F682E', cThr = dk ? '#C6B45A' : '#E9D66C';
  // a Japanese white-eye: olive back, yellow throat, a white ring round the eye, a thin beak
  function drawBird(c, x, y, a, flying, t) {
    function B2(d, col) { c.fillStyle = col; c.beginPath(); d(); c.fill(); }
    c.save(); c.translate(x, y); c.scale(bs, bs); c.rotate(a); c.lineCap = 'round';
    if (!flying) { c.strokeStyle = dk ? '#3A2C2C' : '#5A4844'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-1.4, 5); c.lineTo(-2, 7.4); c.moveTo(2, 5); c.lineTo(1.6, 7.4); c.moveTo(-3.4, 7.4); c.lineTo(-0.8, 7.4); c.moveTo(0.4, 7.4); c.lineTo(3, 7.4); c.stroke(); }
    B2(function () { c.moveTo(6, -1.6); c.lineTo(17, 1.2); c.lineTo(16.6, 2.4); c.lineTo(15, 3.4); c.lineTo(5, 2.6); }, cWD);
    if (flying) { c.save(); c.translate(0.5, -2.4); c.rotate(-0.5 + Math.sin(t * 16 + 0.5) * 0.9); B2(function () { c.moveTo(-2, 0); c.quadraticCurveTo(4, -5, 13, -3.4); c.quadraticCurveTo(8, 1.6, 1.4, 2.4); }, cWD); c.restore(); }
    B2(function () { c.moveTo(-10.6, -5); c.quadraticCurveTo(-8.6, -9.4, -4, -8.2); c.quadraticCurveTo(3, -6.6, 8, -1.4); c.quadraticCurveTo(8.4, 2, 4, 4.4); c.quadraticCurveTo(-2, 7, -6.4, 3.4); c.quadraticCurveTo(-9.8, 0.4, -10.6, -5); }, cBody);
    B2(function () { c.moveTo(-9.6, -2.2); c.quadraticCurveTo(-6, -0.4, -2, 1.6); c.quadraticCurveTo(3, 3.4, 6.4, 2.6); c.quadraticCurveTo(2, 6, -2.4, 5.4); c.quadraticCurveTo(-8, 3.8, -9.6, -2.2); }, cBelly);
    B2(function () { c.moveTo(-10.4, -4.4); c.quadraticCurveTo(-7, -3, -5.6, 0.4); c.quadraticCurveTo(-7.6, 1.2, -8.6, 0); c.quadraticCurveTo(-10, -2, -10.4, -4.4); }, cThr);
    B2(function () { c.arc(-7.4, -5, 1.75, 0, 7); }, '#FFFFFF'); B2(function () { c.arc(-7.5, -5, 1.1, 0, 7); }, '#221A1C'); B2(function () { c.arc(-7.9, -5.4, 0.35, 0, 7); }, '#FFFFFF');
    B2(function () { c.moveTo(-10.2, -5.6); c.quadraticCurveTo(-12.4, -5.2, -14, -3.9); c.quadraticCurveTo(-12, -4, -10.2, -4.1); }, dk ? '#2A2426' : '#4A4446');
    c.save(); c.translate(-1, -2.4); if (flying) c.rotate(-0.4 + Math.sin(t * 16) * 0.9);
    B2(function () { c.moveTo(-2, 0.4); c.quadraticCurveTo(3, -4.4, 12.6, 1.4); c.quadraticCurveTo(7, 5, 1, 4); c.quadraticCurveTo(-2, 3, -2, 0.4); }, cWing); B2(function () { c.moveTo(3, 2.4); c.quadraticCurveTo(8, 1, 12.6, 1.4); c.quadraticCurveTo(7.4, 4.6, 3, 4); }, cWD); c.restore();
    c.restore();
  }
  function birdPos(a) {
    var sx = perch[0] + 280, sy = perch[1] - 190, ex = perch[0] - 320, ey = perch[1] - 240, e;
    if (a < 1.3) { e = b2_ease(a / 1.3); return [lerp(sx, perch[0], e), lerp(sy, perch[1], e) - Math.sin(Math.PI * e) * 40, true, 0.15 * (1 - e)]; }
    if (a < bird.stay) { var h = Math.max(0, Math.sin((a - 1.3) * 3.2)) * (a > 2.4 && a < 3.4 ? 1 : 0); return [perch[0], perch[1] - h * 5, false, Math.sin(a * 1.7) * 0.12]; }
    e = b2_ease((a - bird.stay) / 1.4); return [lerp(perch[0], ex, e), lerp(perch[1], ey, e) + Math.sin(Math.PI * e) * 20, true, -0.2 * e];
  }
  function toWorld(x, y) { var dx = x - piv[0], dy = y - piv[1], c = Math.cos(sway), s = Math.sin(sway); return [piv[0] + dx * c - dy * s, piv[1] + dx * s + dy * c]; }
  function respawn(p, from) {
    var q = from || (Math.random() < 0.6 ? B.flw[Math.floor(Math.random() * B.flw.length)] : null);
    if (q) { var w = toWorld(q[0], q[1]); p.x = w[0]; p.y = w[1]; } else { p.x = Math.random() * W; p.y = -20; }
    p.fl = -1; p.age = q ? 0 : 9; p.land = land(p.n + Math.floor(Math.random() * 50), p.y);
  }
  return {
    step: function (dt, t, f) {
      sway = (Math.sin(t * 0.5 * f.s) * 0.7 + Math.sin(t * 0.83 * f.s + 1) * 0.3) * amp * f.a;
      var breeze = 6 + 5 * Math.sin(t * 0.3);
      petals.forEach(function (p) {
        p.age += dt;
        if (p.fl >= 0) { p.fl += dt; p.x += lerp(p.vx, -2, b2_ease(p.fl / 1.5)) * f.s * dt; if (p.fl > 6) respawn(p); return; }
        p.vx = -breeze + Math.sin(t * 1.1 + p.ph) * 12;
        p.y += p.vy * f.s * dt; p.x += p.vx * f.s * dt; p.a += p.spin * f.s * dt;
        if (p.y >= p.land) { if (p.land < H) { p.fl = 0; p.lc = Math.cos(t * p.fr + p.ph); } else respawn(p); }
        b2_wrap(p, W, H, 30);
      });
      buds.forEach(function (b) { if (b.tE >= 0 && t > b.tE + 1.2) { b.tB = -1; b.tE = -1; } });
    },
    draw: function (ca, cb, t, f) {
      // rings spread out on the water where a petal has just landed
      ca.lineWidth = 1.4; petals.forEach(function (p) {
        if (p.fl < 0 || p.fl > 3) return; var k = 0.45 + 0.8 * Math.max(0, (p.y - hz) / (H - hz));
        for (var r = 0; r < 3; r++) { var u = (p.fl - r * 0.4) / 2.2; if (u <= 0 || u >= 1) continue; var rx = (3 + 36 * b2_ease(u)) * k;
          ca.strokeStyle = A.rc + (0.75 * (1 - u) * (1 - r * 0.25)) + ')'; ca.beginPath(); ca.ellipse(p.x, p.y + 1, rx, rx * 0.3, 0, 0, 7); ca.stroke(); }
      });
      ca.fillStyle = A.pc;
      petals.forEach(function (p) {
        var fa = (p.fl >= 0 ? Math.max(0, 1 - Math.max(0, p.fl - 3.5) / 2.5) : 1) * Math.min(1, p.age / 0.6); if (fa <= 0) return; ca.globalAlpha = fa;
        ca.save(); ca.translate(p.x, p.y + (p.fl >= 0 ? Math.sin(p.fl * 2.4 + p.ph) * 0.6 * Math.exp(-p.fl * 0.5) : 0)); ca.rotate(p.a); ca.scale(1, p.fl >= 0 ? lerp(p.lc, 0.55, b2_ease(p.fl / 0.5)) : Math.cos(t * p.fr + p.ph)); ca.fill(p.p); ca.restore();
      });
      ca.globalAlpha = 1;
      cb.save(); cb.translate(piv[0], piv[1]); cb.rotate(sway); cb.translate(-piv[0], -piv[1]);
      cb.lineCap = 'round'; parts.forEach(function (p) { if (p.w) { cb.strokeStyle = p.c; cb.lineWidth = p.w; cb.stroke(p.p); } else { cb.fillStyle = p.c; cb.fill(p.p); } });
      buds.forEach(function (b) {
        if (b.tB < 0 || t < b.tB) return;
        var a = t - b.tB, k = b.tE >= 0 && t > b.tE ? 1 - b2_ease((t - b.tE) / 1.2) : b2_back(a / 0.55); if (k <= 0) return;
        if (a < 1.4) { if (!gP) gP = b2_soft(cb, dk ? '255,160,210' : '255,255,255'); cb.save(); cb.globalCompositeOperation = dk ? 'lighter' : 'source-over'; b2_dot(cb, gP, b.x, b.y, br * (1.5 + a * 2.2), (dk ? 0.55 : 0.8) * (1 - a / 1.4)); cb.restore(); cb.globalAlpha = 1; }
        cb.save(); cb.translate(b.x, b.y); cb.rotate(a < 9 ? 0.35 * (1 - b2_ease(a / 1.2)) : 0); cb.scale(br * k / 10, br * k / 10); cb.fillStyle = B.c.c; cb.fill(bloom.p); cb.strokeStyle = B.c.q; cb.lineWidth = 0.8; cb.stroke(bloom.q); cb.strokeStyle = B.c.n; cb.stroke(bloom.n); cb.fillStyle = B.c.m; cb.fill(bloom.m); cb.restore();
      });
      if (bird) { var ba = t - bird.t0; if (ba > bird.stay + 1.4) bird = null; else { var bp = birdPos(ba); drawBird(cb, bp[0], bp[1], bp[3], bp[2], t); } }
      cb.restore();
    },
    finish: function (t) {
      if (bird && t - bird.t0 < bird.stay) bird.stay = Math.min(bird.stay + 2.5, t - bird.t0 + 3.5); else bird = {t0: t, stay: 4.4};
      var n = 0, order = buds.map(function (b, i) { return i; }).sort(function (i, j) { return Math.hypot(buds[i].x - perch[0], buds[i].y - perch[1]) - Math.hypot(buds[j].x - perch[0], buds[j].y - perch[1]); });
      order.forEach(function (i) {
        var b = buds[i];
        if (b.tB < 0) { b.tB = t + 1.35 + n * 0.28; b.tE = b.tB + 9; n++; var ps = petals.filter(function (p) { return p.y < -12 || p.y > H + 12 || p.x < -20 || p.x > W + 20 || p.fl > 5.4; }).slice(0, 2); ps.forEach(function (p) { respawn(p, [b.x, b.y]); p.y += 2; }); }
        else { b.tE = Math.max(b.tE, t + 8); }
      });
    }
  };
};

// Evergreen: birds and drifting mist by day, fireflies at night

// Evergreen: birds and drifting mist by day, fireflies at night
function setAnim(a) { ANIM = a; }
// buildScene at any size
// ---- founder themes: made by scripts/founder-scenes.js from pack-src/founder-scenes (don't edit by hand) ----
function buildSceneAt(theme, dk, bw, bh, desk) {
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var s = SCENES[theme](bw, bh, dk, SR(seed + (desk ? 7 : 13)));
  var u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0), sh = dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', ln = dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)';
  return {W: bw, H: bh, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: '-40 -40 ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf, ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'} :
      {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'}};
}
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, setScale: setScale, UIC: UIC};
})(),
(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function circ(x, y, r) { return 'M' + PT(x - r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + 2 * n1(r) + ' 0 a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + -2 * n1(r) + ' 0 '; }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + 2 * n1(rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + -2 * n1(rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function pline(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' '; }
function rotp(pts, cx, cy, ang) { var a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(function (p) { return [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]; }); }
function rotEll(x, y, rx, ry, ang) { var pts = []; for (var i = 0; i < 22; i++) { var t = i / 22 * Math.PI * 2; pts.push([rx * Math.cos(t), ry * Math.sin(t)]); } return poly(rotp(pts, x, y, ang)); }
function leaf(x, y, len, w, ang) { var pts = [], i; for (i = 0; i <= 12; i++) { var t = i / 12; pts.push([t * len, w * Math.sin(Math.PI * t) * (1 - 0.35 * t)]); } for (i = 11; i > 0; i--) { var u = i / 12; pts.push([u * len, -w * 0.7 * Math.sin(Math.PI * u) * (1 - 0.35 * u)]); } return poly(rotp(pts, x, y, ang)); }
// the same leaf, wound the same way as b7_blades' blades, so a leaf and grass in one path add up instead of cutting holes in each other
function rect(x, y, w, h) { return 'M' + PT(x, y) + ' h' + n1(w) + ' v' + n1(h) + ' h' + n1(-w) + ' Z '; }
function seg(x1, y1, x2, y2) { return 'M' + PT(x1, y1) + ' L' + PT(x2, y2) + ' '; }
function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) { var a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16); var r = Math.round(lerp(a >> 16, b >> 16, t)), g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t)), bl = Math.round(lerp(a & 255, b & 255, t)); return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1); }
// Even, jittered spread over an area
function spread(x0, y0, w, h, cw, ch, rnd, jit) { var nx = Math.max(1, Math.round(w / cw)), ny = Math.max(1, Math.round(h / ch)), gx = w / nx, gy = h / ny, out = []; for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var sh = (j % 2) ? gx * 0.25 : -gx * 0.25; out.push({x: x0 + (i + 0.5) * gx + sh * 0.6 + (rnd() - 0.5) * gx * jit, y: y0 + (j + 0.5) * gy + (rnd() - 0.5) * gy * jit, r: rnd(), q: rnd(), k: rnd(), i: i, j: j}); } return out; }
function ridge(W, base, waves, step, sharp) { var pts = []; for (var x = -60; x <= W + 60; x += step) { var y = base; for (var k = 0; k < waves.length; k++) { var w = waves[k], v = Math.sin(x / w[1] + w[2]); y += sharp ? w[0] * Math.abs(v) : w[0] * v; } pts.push([x, y]); } return pts; }
function below(pts, bottom) { return poly(pts.concat([[pts[pts.length - 1][0], bottom], [pts[0][0], bottom]])); }
function E() { return {d: '', c: 'none'}; }
function S() { return {d: '', c: 'none', w: 1}; }
// Fills a..h, then the extra fills i..p (drawn after h, before the strokes), then strokes s and t
function Lay(blur) { return {blur: blur, a: E(), b: E(), c: E(), d: E(), e: E(), f: E(), g: E(), h: E(), i: E(), j: E(), k: E(), l: E(), m: E(), n: E(), o: E(), p: E(), s: S(), t: S()}; }
function add(L, k, d, c) { L[k].d += d; if (c) L[k].c = c; }
function stk(L, k, d, c, w) { L[k].d += d; if (c) L[k].c = c; if (w) L[k].w = w; }

var ANIM = null;
var SCENES = {};

// ---- quality kit (q_): drawing helpers for redrawn scenes. A layer's raw markup is drawn after its a..p, s and t slots, in the order it is added, with as many fills as needed ----
var q_base = 'q' + (typeof self !== 'undefined' ? (self.SBqn = (self.SBqn || 0) + 1).toString(36) : '') + 'z', q_num = 0;
function q_id() { return q_base + (++q_num); }
function q_p(L, d, c, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="' + c + '"' + (x ? ' ' + x : '') + '/>'; }
function q_k(L, d, c, w, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (x ? ' ' + x : '') + '/>'; }
// what a layer holds so far, as markup (its slots, then its raw markup), leaving it empty
function q_take(L) { var o = ''; 'abcdefghijklmnop'.split('').forEach(function (k) { if (L[k].d) { o += '<path d="' + L[k].d + '" fill="' + L[k].c + '"/>'; L[k] = E(); } }); ['s', 't'].forEach(function (k) { if (L[k].d) { o += '<path d="' + L[k].d + '" fill="none" stroke="' + L[k].c + '" stroke-width="' + L[k].w + '" stroke-linecap="round" stroke-linejoin="round"/>'; L[k] = S(); } }); o += L.raw || ''; L.raw = ''; return o; }
// everything in G goes under what L holds (G: a Lay(0) of its own, drawn with the q_ helpers); q_flat(L) turns L's slots into raw markup, so what is added next lies over them
function q_under(L, G) { L.raw = q_take(G) + q_take(L); }
function q_flat(L) { L.raw = q_take(L); }
function q_g(L, attrs, fn) { L.raw = (L.raw || '') + '<g ' + attrs + '>'; fn(); L.raw += '</g>'; }
function q_stops(st) { return st.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join(''); }
// a gradient in scene units: returns the fill to pass to q_p (or to add, for a slot of the same layer). stops: [[0, '#hex', opacity], ...]
function q_lin(L, x1, y1, x2, y2, st) { var i = q_id(); L.raw = (L.raw || '') + '<linearGradient id="' + i + '" gradientUnits="userSpaceOnUse" x1="' + n1(x1) + '" y1="' + n1(y1) + '" x2="' + n1(x2) + '" y2="' + n1(y2) + '">' + q_stops(st) + '</linearGradient>'; return 'url(#' + i + ')'; }
function q_rad(L, x, y, r, st, ky) { var i = q_id(); L.raw = (L.raw || '') + '<radialGradient id="' + i + '" gradientUnits="userSpaceOnUse" cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + n1(r) + '"' + (ky ? ' gradientTransform="translate(0 ' + n1(y * (1 - ky)) + ') scale(1 ' + ky + ')"' : '') + '>' + q_stops(st) + '</radialGradient>'; return 'url(#' + i + ')'; }
// a soft light with no edge (use it in place of a blurred disc). ky flattens it (light on the ground)
function q_glow(L, x, y, r, c, a, ky) { q_p(L, ell(x, y, r, r * (ky || 1)), q_rad(L, x, y, r, [[0, c, a], [0.18, c, a * 0.72], [0.4, c, a * 0.36], [0.68, c, a * 0.1], [1, c, 0]], ky)); }
// the sun or the moon in the sky's own background: a sharp disc (c: 'r,g,b', or '' for none) of radius r in a glow (g: 'r,g,b', a: how strong) that fades to nothing at R
function q_clip(L, d, fn) { var i = q_id(); L.raw = (L.raw || '') + '<clipPath id="' + i + '"><path d="' + d + '"/></clipPath>'; q_g(L, 'clip-path="url(#' + i + ')"', fn); }
// a smooth curve through points (closed or open), as path data
function q_smooth(p, closed) { var n = p.length, d = 'M' + PT(p[0][0], p[0][1]); function g(i) { return closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; }
  for (var i = 0; i < (closed ? n : n - 1); i++) { var a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2); d += 'C' + PT(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6) + ' ' + PT(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6) + ' ' + PT(c[0], c[1]); } return d + (closed ? 'Z ' : ' '); }
// a leafy outline: bumps of uneven size round an ellipse (foliage, bushes, moss)
function q_blob(x, y, rx, ry, rnd, n) { n = n || Math.max(7, Math.round((rx + ry) / 5)); var p = [], a = rnd() * 6.28, i; for (i = 0; i < n; i++) { a += Math.PI * 2 / n * (0.7 + rnd() * 0.6); var k = 0.86 + rnd() * 0.24; p.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
  p.sort(function (s, t) { return Math.atan2((s[1] - y) / ry, (s[0] - x) / rx) - Math.atan2((t[1] - y) / ry, (t[0] - x) / rx); });
  var d = 'M' + PT(p[0][0], p[0][1]); for (i = 0; i < n; i++) { var q = p[(i + 1) % n], o = p[i], l = Math.hypot(q[0] - o[0], q[1] - o[1]), r = n1(l * (0.52 + rnd() * 0.14)); d += 'A' + r + ' ' + r + ' 0 0 1 ' + PT(q[0], q[1]); } return d + 'Z '; }
// a broadleaf tree standing on (x, y), h tall. o: {trunk, trunkL, dark, mid, light, w (crown width / h), lean}. Light comes from the left unless o.sun = 1
function q_rock(L, x, y, w, h, rnd, c, sh) { var t = [[-0.5, 0], [-0.44, -0.5 - rnd() * 0.2], [-0.2, -0.86 - rnd() * 0.12], [0.12, -0.94], [0.36, -0.62 - rnd() * 0.14], [0.5, -0.12], [0.46, 0.04], [-0.46, 0.05]].map(function (p) { return [x + p[0] * w, y + p[1] * h]; }), m = [x - w * 0.04 + rnd() * w * 0.08, y - h * 0.5];
  if (sh) q_p(L, ell(x + w * 0.06, y + h * 0.04, w * 0.58, h * 0.12), sh); q_p(L, poly(t), c[1]); q_p(L, poly([t[3], t[4], t[5], t[6], [x + w * 0.1, y + h * 0.05], m]), c[0]); q_p(L, poly([t[1], t[2], t[3], m, [x - w * 0.3, y - h * 0.42]]), c[2]); }
// a tuft of grass: thin bent blades. returns path data
function q_tuft(x, y, h, rnd, n) { var d = ''; for (var i = 0; i < (n || 6); i++) { var b = (rnd() - 0.5) * h * 0.9, k = h * (0.55 + rnd() * 0.45), o = (rnd() - 0.5) * h * 0.4, w = h * 0.045 + 0.5; d += 'M' + PT(x + o - w, y) + 'Q' + PT(x + o + b * 0.2 - w * 0.6, y - k * 0.6) + ' ' + PT(x + o + b, y - k) + 'Q' + PT(x + o + b * 0.2 + w * 0.8, y - k * 0.55) + ' ' + PT(x + o + w, y) + 'Z '; } return d; }
// the Moon with soft seas and a gentle limb. c: {f (face), s (seas), g (glow)}
function q_moon(L, x, y, r, c, ga) { if (c.g) q_glow(L, x, y, r * 5, c.g, ga || 0.4); q_p(L, circ(x, y, r), q_rad(L, x - r * 0.25, y - r * 0.25, r * 1.3, [[0, c.f], [0.7, c.f], [1, c.s]])); var d = ''; [[-0.3, -0.34, 0.3, 0.24], [0.06, -0.42, 0.2, 0.15], [0.26, -0.16, 0.2, 0.17], [-0.44, 0.06, 0.2, 0.28], [0.44, 0.1, 0.14, 0.18], [-0.12, 0.34, 0.15, 0.1], [0.1, 0.62, 0.1, 0.06]].forEach(function (m) { d += rotEll(x + m[0] * r, y + m[1] * r, m[2] * r, m[3] * r, m[0] * 40); }); q_p(L, d, c.s, 'opacity="0.55"'); }
// ---- end of quality kit ----


// scenes_b1.js
function b7_blades(d, w0, w1) { var tk = d.match(/[MQqLl]|-?[\d.]+/g) || [], i = 0, x = 0, y = 0, out = ''; function num() { return parseFloat(tk[i++]); }
  function blade(x0, y0, cx, cy, x1, y1) { var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, a = w0 / 2, b = w1 / 2, m = (a + b) / 2;
    out += 'M' + PT(x0 - nx * a, y0 - ny * a) + ' Q' + PT(cx - nx * m, cy - ny * m) + ' ' + PT(x1 - nx * b, y1 - ny * b) + (b > 0.05 ? ' L' + PT(x1 + nx * b, y1 + ny * b) : '') + ' Q' + PT(cx + nx * m, cy + ny * m) + ' ' + PT(x0 + nx * a, y0 + ny * a) + ' Z '; }
  while (i < tk.length) { var c = tk[i++];
    if (c === 'M') { x = num(); y = num(); }
    else if (c === 'q') { var cx = x + num(), cy = y + num(), ex = x + num(), ey = y + num(); blade(x, y, cx, cy, ex, ey); x = ex; y = ey; }
    else if (c === 'Q') { var qx = num(), qy = num(), fx = num(), fy = num(); blade(x, y, qx, qy, fx, fy); x = fx; y = fy; }
    else if (c === 'l') { var lx = x + num(), ly = y + num(); blade(x, y, (x + lx) / 2, (y + ly) / 2, lx, ly); x = lx; y = ly; }
    else if (c === 'L') { var mx = num(), my = num(); blade(x, y, (x + mx) / 2, (y + my) / 2, mx, my); x = mx; y = my; } }
  return out; }
// Stars that would sit on top of a (see-through) cloud are left out
function japan_area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }
function japan_pg(p) { return poly(japan_area(p) < 0 ? p.slice().reverse() : p); }
function japan_spline(c, n) { var out = [], i, k; for (i = 0; i < c.length - 1; i++) { var p0 = c[Math.max(0, i - 1)], p1 = c[i], p2 = c[i + 1], p3 = c[Math.min(c.length - 1, i + 2)];
  for (k = 0; k < n; k++) { var t = k / n, t2 = t * t, t3 = t2 * t; out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } }
  out.push(c[c.length - 1]); return out; }
// where a curve (a list of points) crosses height y
function japan_xAt(p, y) { for (var i = 0; i < p.length - 1; i++) { var a = p[i], b = p[i + 1]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return p[p.length - 1][0]; }
// a curve's height at x (the curve runs left to right)
function japan_yAt(p, x) { for (var i = 0; i < p.length - 1; i++) { var a = p[i], b = p[i + 1]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return p[x < p[0][0] ? 0 : p.length - 1][1]; }
// a tapering, gently curved limb from (x0, y0) to (x1, y1), w0 to w1 wide
function japan_limb(x0, y0, x1, y1, w0, w1, bend) { var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, A = [], B = [];
  for (var i = 0; i <= 10; i++) { var t = i / 10, b = Math.sin(Math.PI * t) * bend, cx = x0 + dx * t + nx * b, cy = y0 + dy * t + ny * b, w = (w0 + (w1 - w0) * t) / 2; A.push([cx + nx * w, cy + ny * w]); B.unshift([cx - nx * w, cy - ny * w]); }
  return japan_pg(A.concat(B)); }
// one roof of the pagoda
function japan_pgRoof(x, y, w, rw, s) { var p = [], k, u;
  p.push([x - rw / 2 - 3 * s, y - 11 * s]);
  for (k = 0; k <= 10; k++) { u = k / 10; p.push([x - rw / 2 + u * (rw - w) / 2, y - 6 * s * Math.pow(1 - u, 2.2)]); }
  for (k = 0; k <= 10; k++) { u = k / 10; p.push([x + w / 2 + u * (rw - w) / 2, y - 6 * s * Math.pow(u, 2.2)]); }
  p.push([x + rw / 2 + 3 * s, y - 11 * s]);
  for (k = 10; k >= 0; k--) { u = k / 10; p.push([x + w * 0.36 + u * (rw / 2 - w * 0.36), y - 9 * s - 13 * s * Math.pow(1 - u, 1.5)]); }
  for (k = 0; k <= 10; k++) { u = k / 10; p.push([x - w * 0.36 - u * (rw / 2 - w * 0.36), y - 9 * s - 13 * s * Math.pow(1 - u, 1.5)]); }
  return japan_pg(p); }

// a cherry tree in full bloom: its trunk stands on (x, gy), the crown is centred on (cx, cy) and reaches rx, ry. small: fewer parts
function japan_sakura(L, x, gy, cx, cy, rx, ry, rnd, C, small, sh) { var w = Math.max(1.6, ry * 0.13), fk = cy + ry * 0.66, ln = (cx - x) / Math.max(1, gy - fk) * w * 2.2 + Math.sin(Math.PI * Math.min(0.5, w * 2.2 / Math.max(1, gy - fk + ry * 0.1))) * w * 0.7, dp = '', md = '', lt = '', d1 = '', d2 = '', i, n = small ? 7 : 9; // ln: how far over the trunk stands where the roots end
  var cl = [[-0.6, 0.12, 0.38, 0.44], [0.6, 0.08, 0.4, 0.46], [-0.28, -0.34, 0.42, 0.5], [0.3, -0.38, 0.4, 0.46], [0.02, 0.16, 0.44, 0.42], [-0.86, 0.38, 0.22, 0.27], [0.88, 0.33, 0.2, 0.25], [0.04, -0.66, 0.27, 0.28]].map(function (q) { return [cx + (q[0] + (rnd() - 0.5) * 0.12) * rx, cy + (q[1] + (rnd() - 0.5) * 0.12) * ry, q[2] * rx * (0.9 + rnd() * 0.22), q[3] * ry * (0.9 + rnd() * 0.22)]; });
  if (x > 3) q_p(L, ell(x + rx * 0.12, gy + 1, rx * (sh || 0.62), Math.max(1.6, ry * 0.09)), C.shadow);
  q_p(L, 'M' + PT(x - w * 1.9, gy + 1.5) + 'Q' + PT(x - w * 0.8, gy - w * 0.6) + ' ' + PT(x - w * 0.75 + ln, gy - w * 2.6) + 'L' + PT(x + w * 0.85 + ln, gy - w * 2.6) + 'Q' + PT(x + w * 0.9, gy - w * 0.5) + ' ' + PT(x + w * 2.1, gy + 1.5) + 'Z ' + japan_limb(x, gy - w * 0.4, cx, fk - ry * 0.1, w * 1.9, w * 1.2, w * 0.7) + japan_limb(cx, fk, cx - rx * 0.56, cy + ry * 0.16, w * 1.1, w * 0.4, ry * 0.07) + japan_limb(cx - w * 0.2, fk, cx + rx * 0.5, cy + ry * 0.08, w * 1.1, w * 0.4, -ry * 0.08) + japan_limb(cx, fk, cx + rx * 0.06, cy - ry * 0.3, w * 0.9, w * 0.4, ry * 0.04), C.trunk);
  // light down the left side, along the bend of the trunk
  var tdx = cx - x, tdy = fk - ry * 0.1 - gy + w * 0.4, tl = Math.hypot(tdx, tdy) || 1; q_k(L, 'M' + PT(x - w * 0.5, gy - w * 0.6) + 'Q' + PT((x + cx) / 2 - tdy / tl * w * 1.4 - w * 0.5, (gy + fk) / 2 - ry * 0.1 + tdx / tl * w * 1.4) + ' ' + PT(cx - w * 0.3, fk), C.trunkL, n1(w * 0.45));
  cl.forEach(function (q) { dp += q_blob(q[0], q[1], q[2], q[3], rnd, n); md += q_blob(q[0] - q[2] * 0.08, q[1] - q[3] * 0.17, q[2] * 0.86, q[3] * 0.78, rnd, n); });
  cl.forEach(function (q, j) { if (j === 4 && !small) return; lt += q_blob(q[0] - q[2] * 0.24, q[1] - q[3] * 0.38, q[2] * 0.52, q[3] * 0.42, rnd, n - 2); for (i = 0; i < (small ? 4 : 11); i++) { var a = rnd() * 6.28, r = Math.sqrt(rnd()), e = 'M' + PT(q[0] + Math.cos(a) * q[2] * r * 0.94, q[1] + Math.sin(a) * q[3] * r * 0.94) + 'h.1'; if (Math.sin(a) * r > 0.2 || rnd() < 0.3) d2 += e; else d1 += e; } });
  q_p(L, dp, C.b0); q_k(L, japan_limbs(cx, fk, cy, rx, ry), C.trunk, n1(Math.max(0.7, w * 0.3)), 'opacity="0.55"'); q_p(L, md, C.b1); q_p(L, lt, C.b2); q_k(L, d2, C.b0, n1(Math.max(1, ry * 0.045)), 'opacity="0.8"'); q_k(L, d1, C.b3, n1(Math.max(1, ry * 0.055))); }
// twigs that show through the lower side of a crown
function japan_limbs(cx, fk, cy, rx, ry) { return 'M' + PT(cx, fk) + 'Q' + PT(cx - rx * 0.24, cy + ry * 0.5) + ' ' + PT(cx - rx * 0.62, cy + ry * 0.36) + 'M' + PT(cx, fk) + 'Q' + PT(cx + rx * 0.24, cy + ry * 0.5) + ' ' + PT(cx + rx * 0.64, cy + ry * 0.3); }
// a clipped garden bush resting on (x, y). fl: a colour for its flowers
function japan_bush(L, x, y, r, rnd, C, fl) { var d = '', m = '', l = '', f = '', i, parts = [[0, 0, 1, 1], [-0.95, 0.24, 0.62, 0.7], [0.92, 0.3, 0.6, 0.64]]; q_p(L, ell(x + r * 0.2, y, r * 1.75, r * 0.2), C.shadow);
  parts.forEach(function (q, j) { var cx = x + q[0] * r, ry = r * 0.62 * q[3], cy = y - ry * 0.96, rx = r * 0.98 * q[2]; if (j === 2 && r < 9) return; d += q_blob(cx, cy, rx, ry, rnd, 9); m += q_blob(cx - rx * 0.1, cy - ry * 0.18, rx * 0.84, ry * 0.76, rnd, 9); l += q_blob(cx - rx * 0.26, cy - ry * 0.42, rx * 0.5, ry * 0.4, rnd, 7); for (i = 0; i < r * 0.7; i++) { var a = rnd() * 6.28, k = Math.sqrt(rnd()) * 0.92; f += 'M' + PT(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k) + 'h.1'; } });
  q_p(L, d, C.u0); q_p(L, m, C.u1); q_p(L, l, C.u2); q_k(L, f, fl || C.u2, n1(fl ? Math.max(1.4, r * 0.15) : Math.max(1, r * 0.08)), fl ? '' : 'opacity="0.7"'); if (fl) { f = ''; for (i = 0; i < r * 0.7; i++) { var a = rnd() * 6.28, k = Math.sqrt(rnd()) * 0.9; f += 'M' + PT(x + Math.cos(a) * r * k, y - r * 0.6 + Math.sin(a) * r * 0.55 * k) + 'h.1'; } q_k(L, f, C.b2, n1(Math.max(1.2, r * 0.11))); } }
// a cedar with drooping, uneven tiers
function japan_sugi(L, x, y, h, rnd, C) { var n = 8, l = [], r = [], lt = '', i, k = h / n; for (i = 0; i < n; i++) { var t = i / n, y0 = y - h * 0.05 - t * h * 0.88, w = h * 0.2 * Math.pow(1 - t, 0.75) * (0.8 + rnd() * 0.35), v = h * 0.2 * Math.pow(1 - t, 0.75) * (0.8 + rnd() * 0.35); l.push([x - w, y0 + k * 0.16], [x - w * 0.46, y0 - k * 0.42]); r.unshift([x + v * 0.46, y0 - k * 0.42], [x + v, y0 + k * 0.2]); lt += 'M' + PT(x - w * 0.94, y0 + k * 0.1) + 'Q' + PT(x - w * 0.44, y0 - k * 0.36) + ' ' + PT(x - w * 0.02, y0 - k * 1.1) + 'Q' + PT(x - w * 0.16, y0 - k * 0.14) + ' ' + PT(x - w * 0.94, y0 + k * 0.1) + 'Z '; }
  q_p(L, poly(l.concat([[x, y - h]], r)), C.f1); q_p(L, lt, C.f2); }
// a carved stone lantern standing on (x, y)
function japan_ishi(L, x, y, s, C, dk) { function P(a, b) { return PT(x + a * s, y + b * s); } function g(a) { return 'M' + a.map(function (q) { return P(q[0], q[1]); }).join('L') + 'Z '; }
  q_p(L, ell(x + 3 * s, y, 14 * s, 2.6 * s), C.shadow); q_p(L, g([[-10, 0.6], [10, 0.6], [9, -3.4], [-9, -3.4]]) + g([[-6.6, -3.4], [6.6, -3.4], [4.6, -6.6], [-4.6, -6.6]]) + g([[-3.3, -6], [3.3, -6], [2.7, -20], [-2.7, -20]]) + g([[-3.9, -12.2], [3.9, -12.2], [3.9, -14], [-3.9, -14]]) + g([[-3.4, -20], [-8, -24], [-8, -26.4], [8, -26.4], [8, -24], [3.4, -20]]) + g([[-5.4, -26.4], [5.4, -26.4], [5.8, -37.6], [-5.8, -37.6]]) + 'M' + P(-14.4, -40.6) + 'Q' + P(-7, -37.6) + ' ' + P(0, -37.2) + 'Q' + P(7, -37.6) + ' ' + P(14.4, -40.6) + 'Q' + P(12, -42.4) + ' ' + P(9, -43) + 'Q' + P(4.6, -45) + ' ' + P(3, -48.6) + 'L' + P(-3, -48.6) + 'Q' + P(-4.6, -45) + ' ' + P(-9, -43) + 'Q' + P(-12, -42.4) + ' ' + P(-14.4, -40.6) + 'Z M' + P(-2.4, -48.4) + 'Q' + P(-3.4, -52.6) + ' ' + P(0, -55) + 'Q' + P(3.4, -52.6) + ' ' + P(2.4, -48.4) + 'Z', C.s1);
  q_p(L, g([[3, 0.6], [10, 0.6], [9, -3.4], [3, -3.4]]) + g([[1.4, -3.4], [6.6, -3.4], [4.6, -6.6], [1.4, -6.6]]) + g([[0.8, -6], [3.3, -6], [2.7, -20], [0.8, -20]]) + g([[1, -20], [3.4, -20], [8, -24], [8, -26.4], [2, -26.4]]) + g([[3.2, -26.4], [5.4, -26.4], [5.8, -37.6], [3.2, -37.6]]) + 'M' + P(0, -37.2) + 'Q' + P(7, -37.6) + ' ' + P(14.4, -40.6) + 'L' + P(12, -42) + 'Q' + P(6, -39.8) + ' ' + P(0, -39.6) + 'Z M' + P(2, -48.6) + 'L' + P(3, -48.6) + 'Q' + P(4.6, -45) + ' ' + P(9, -43) + 'L' + P(5, -42.6) + 'Z M' + P(0.6, -48.4) + 'L' + P(2.4, -48.4) + 'Q' + P(3.4, -52.6) + ' ' + P(0, -55) + 'Q' + P(1.6, -51) + ' ' + P(0.6, -48.4) + 'Z', C.s0);
  q_k(L, 'M' + P(-9, -42.4) + 'Q' + P(-4.4, -44.4) + ' ' + P(-2.8, -48) + 'M' + P(-7.4, -25.8) + 'L' + P(3, -25.8) + 'M' + P(-8.6, -2.8) + 'L' + P(4, -2.8), C.s2, n1(Math.max(0.6, s * 0.9))); q_p(L, g([[-2.9, -28], [2.9, -28], [2.9, -35.4], [-2.9, -35.4]]), dk ? '#FFD084' : '#4A4440'); q_k(L, 'M' + P(0, -28) + 'L' + P(0, -35.4) + 'M' + P(-2.9, -31.7) + 'L' + P(2.9, -31.7), dk ? '#8A5A3A' : C.s0, n1(Math.max(0.4, s * 0.55))); q_k(L, 'M' + P(-9.4, 0) + 'Q' + P(-6, -1.8) + ' ' + P(-2.6, 0) + 'M' + P(-10, -41.4) + 'L' + P(-6, -40.2), C.u2, n1(Math.max(0.6, s)), 'opacity="0.8"'); }
// a blossoming branch, len long, pointing right and a little down from (0, 0): path data for the scene (still picture) and for the motion
function japan_branch(len, seed, S, lite) { var on = function (u) { return [len * u, len * (0.2 * u - 0.06 * Math.sin(Math.PI * u))]; }, W = '', LT = '', fl = ['', '', ''], ce = '', lf = '', bd = '', st = '', wood = [], i, k;
  function limb(p, w0, w1) { var a = [], b = [], c = [], n = p.length - 1, sp = japan_spline(p, lite ? 3 : 5), m = sp.length; wood.push(sp); sp.forEach(function (q, j) { var r = sp[Math.min(m - 1, j + 1)], o = sp[Math.max(0, j - 1)], dx = r[0] - o[0], dy = r[1] - o[1], l = Math.hypot(dx, dy) || 1, u = j / (m - 1), w = (w0 + (w1 - w0) * u) / 2 * (0.9 + hash(seed + j * 1.9 + n) * 0.24); a.push([q[0] - dy / l * w, q[1] + dx / l * w]); b.unshift([q[0] + dy / l * w, q[1] - dx / l * w]); c.push([q[0] + dy / l * w * 0.5, q[1] - dx / l * w * 0.5]); }); W += q_smooth(a) + 'L' + q_smooth(b).slice(1) + 'Z '; if (w0 > 5 * S) LT += pline(c.slice(0, Math.floor(m * 0.8))); }
  var M = [0, 0.12, 0.26, 0.4, 0.55, 0.7, 0.85, 1].map(function (u, j) { var p = on(u); return [p[0], p[1] + (hash(seed + j) - 0.5) * 5 * S]; });
  limb(M, 17 * S, 2.4 * S); limb([on(0.33), [len * 0.42, len * 0.13], [len * 0.52, len * 0.24], [len * 0.63, len * 0.31]], 7 * S, 1.6 * S); limb([on(0.58), [len * 0.68, len * 0.05], [len * 0.77, len * 0.035], [len * 0.88, len * 0.05]], 5 * S, 1.4 * S); limb([on(0.19), [len * 0.23, len * 0.12], [len * 0.3, len * 0.21], [len * 0.33, len * 0.26]], 5 * S, 1.4 * S); limb([on(0.74), [len * 0.8, len * 0.17], [len * 0.84, len * 0.25]], 4 * S, 1.3 * S); limb([[len * 0.5, len * 0.21], [len * 0.49, len * 0.27], [len * 0.45, len * 0.31]], 3 * S, 1.2 * S);
  [[0, 0.6, 5], [0, 0.78, 6], [0, 0.91, 7], [0, 1, 8], [1, 0.4, 6], [1, 0.72, 7], [1, 1, 9], [2, 0.45, 6], [2, 0.75, 6], [2, 1, 8], [3, 0.55, 5], [3, 1, 8], [4, 0.5, 5], [4, 1, 7], [5, 1, 6], [0, 0.24, 4]].forEach(function (q, n) { var wp = wood[q[0]][Math.round(q[1] * (wood[q[0]].length - 1))], cx = wp[0], cy = wp[1] + 3 * S; var nf = lite ? q[2] - 2 : q[2]; for (k = 0; k < nf; k++) { var a = hash(seed + n * 9 + k * 1.7) * 6.28, d = Math.sqrt(hash(seed + n * 5 + k * 3.3)) * 17 * S, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.75, r = (lite ? 7 : 6) * S + hash(seed + k + n * 2.3) * 3.6 * S, a0 = hash(seed + n + k * 4.1) * 6.28, sq = 0.72 + hash(seed + n * 3 + k) * 0.28;
      if (k === nf - 1) { bd += ell(x, y + r * 0.7, r * 0.3, r * 0.42); st += seg(cx, cy, x, y + r * 0.4); continue; }
      if (lite) { for (i = 0; i < 5; i++) { b = a0 + i * 1.2566; fl[(k + n) % 3] += 'M' + PT(x, y) + 'Q' + PT(x + Math.cos(b - 0.75) * r * 1.2, y + Math.sin(b - 0.75) * r * 1.2 * sq) + ' ' + PT(x + Math.cos(b) * r * 0.94, y + Math.sin(b) * r * 0.94 * sq) + 'Q' + PT(x + Math.cos(b + 0.75) * r * 1.2, y + Math.sin(b + 0.75) * r * 1.2 * sq) + ' ' + PT(x, y); } ce += 'M' + PT(x, y) + 'h.1'; continue; }
      for (i = 0; i < 5; i++) { var b = a0 + i * 1.2566, f = function (g, h2) { return PT(x + Math.cos(b + g) * r * h2, y + Math.sin(b + g) * r * h2 * sq); }; fl[(k + n) % 3] += 'M' + PT(x, y) + 'C' + f(-0.62, 0.5) + ' ' + f(-0.5, 1.06) + ' ' + f(-0.14, 1.04) + 'L' + f(0, 0.86) + 'L' + f(0.14, 1.04) + 'C' + f(0.5, 1.06) + ' ' + f(0.62, 0.5) + ' ' + PT(x, y) + 'Z '; }
      ce += circ(x, y, r * 0.19); for (i = 0; i < 5; i++) st += seg(x + Math.cos(a0 + 0.6 + i * 1.2566) * r * 0.2, y + Math.sin(a0 + 0.6 + i * 1.2566) * r * 0.2 * sq, x + Math.cos(a0 + 0.6 + i * 1.2566) * r * 0.42, y + Math.sin(a0 + 0.6 + i * 1.2566) * r * 0.42 * sq); }
    for (k = 0; k < (lite ? 1 : 2); k++) { var la = hash(seed + n * 7 + k) * 6.28; lf += leaf(cx + Math.cos(la) * 9 * S, cy + Math.sin(la) * 7 * S, 11 * S, 3 * S, la * 57.3); } });
  return {wood: W, light: LT, fl: fl, ce: ce, lf: lf, bd: bd, st: st}; }

// the town below the mountain. One painter draws it with a pen: on a canvas (o) for the moving scene, as shapes in a layer (L) for the still
function japan_pen(o, L, q0) {
  // shapes are written small: in whole tenths (or quarters, q0 = 4) of a unit, each point as the step from the last one
  q0 = q0 || 10;
  var c0 = null, w0 = 0, buf = '', open = false, G = {}, B = null, R = function (v) { return Math.round(v * q0); }, start = function () { if (!open) L.raw = (L.raw || '') + '<g transform="scale(' + 1 / q0 + ')" stroke-linecap="round" stroke-linejoin="round">'; open = true; }, put = function () { if (!buf) return; start(); L.raw += '<path d="' + buf + '" ' + (w0 ? 'fill="none" stroke="' + c0 + (w0 > 1 ? '" stroke-width="' + w0 : '') : 'fill="' + c0) + '"/>'; buf = ''; };
  var add2 = function (c, w, d) { var w1 = w; w = Math.max(1, Math.round(w * q0)); if (!w1) w = 0; if (B) { var k = c + '|' + w; if (B[k]) B[k][2] += d; else B.o.push(B[k] = [c, w, d]); return; } if (c !== c0 || w !== w0) { put(); c0 = c; w0 = w; } buf += d; }, N = function (v) { return v < 0 ? '' + v : ' ' + v; };
  var run = function (p, z) { var x = R(p[0][0]), y = R(p[0][1]), d = 'M' + x + N(y), n = 0; for (var i = 1; i < p.length; i++) { var a = R(p[i][0]), b = R(p[i][1]); if (a === x && b === y) continue; if (b === y) { d += 'h' + (a - x); n = 1; } else if (a === x) { d += 'v' + (b - y); n = 1; } else { d += (n === 2 ? N(a - x) : 'l' + (a - x)) + N(b - y); n = 2; } x = a; y = b; } return d + (z ? 'z' : n ? '' : 'h1'); };
  var oval = function (x, y, a, b) { return 'M' + R(x - a) + N(R(y)) + 'a' + R(a) + ' ' + R(b) + ' 0 1 1 ' + 2 * R(a) + ' 0a' + R(a) + ' ' + R(b) + ' 0 1 1-' + R(2 * a) + ' 0z'; }, end = function () { put(); if (open) L.raw += '</g>'; open = false; };
  if (L) return {svg: true, len: function () { return L.raw.length + buf.length; }, f: function (p, c) { add2(c, 0, run(japan_area(p) < 0 ? p.slice().reverse() : p, 1)); }, l: function (p, c, w) { add2(c, w, run(p)); }, m: function (a, c, w) { a.forEach(function (p) { add2(c, w, run(p)); }); }, e: function (x, y, rx, ry, c) { if (rx >= 0.1 && ry >= 0.1) add2(c, 0, oval(x, y, rx, ry)); },
    glow: function (x, y, r, c, a, ky) { if (B) { B.g.push([x, y, r, c, a, ky]); return; } put(); start(); if (!G[c]) { G[c] = q_id(); L.raw += '<radialGradient id="' + G[c] + '">' + q_stops([[0, c, 1], [0.18, c, 0.72], [0.4, c, 0.36], [0.68, c, 0.1], [1, c, 0]]) + '</radialGradient>'; } L.raw += '<path d="' + oval(x, y, r, r * (ky || 1)) + '" fill="url(#' + G[c] + ')" opacity="' + a.toFixed(2) + '"/>'; }, clip: function (p, fn) { end(); q_clip(L, japan_pg(p), function () { fn(); end(); }); }, end: end,
    group: function (fn) { var t = this; put(); B = {o: [], g: []}; fn(); var b = B; B = null; b.g.forEach(function (q) { t.glow(q[0], q[1], q[2], q[3], q[4], q[5]); }); b.o.forEach(function (q) { c0 = q[0]; w0 = q[1]; buf = q[2]; put(); }); },
    stamp: function (k, x, y, s, fn) { put(); start(); if (!G[k]) { var T = {raw: ''}, q = japan_pen(null, T, 6); q.stamp = null; fn(q); q.end(); G[k] = q_id(); L.raw += '<defs><g id="' + G[k] + '">' + T.raw + '</g></defs>'; } L.raw += '<use href="#' + G[k] + '" transform="translate(' + R(x) + ' ' + R(y) + ') scale(' + n1(s * q0) + ')"/>'; }};
  return {f: function (p, c) { japan_poly(o, p, c); }, l: function (p, c, w) { japan_path(o, p, c, w); }, e: function (x, y, rx, ry, c) { o.fillStyle = c; o.beginPath(); o.ellipse(x, y, rx, ry, 0, 0, 7); o.fill(); },
    m: function (a, c, w) { o.strokeStyle = c; o.lineWidth = w; o.beginPath(); a.forEach(function (p) { o.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) o.lineTo(p[i][0], p[i][1]); }); o.stroke(); },
    glow: function (x, y, r, c, a, ky) { var g = o.createRadialGradient(0, 0, 0, 0, 0, r), n = parseInt(c.slice(1), 16), q = 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ','; [[0, 1], [0.18, 0.72], [0.4, 0.36], [0.68, 0.1], [1, 0]].forEach(function (s) { g.addColorStop(s[0], q + (a * s[1]).toFixed(3) + ')'); }); o.save(); o.translate(x, y); o.scale(1, ky || 1); o.fillStyle = g; o.beginPath(); o.arc(0, 0, r, 0, 7); o.fill(); o.restore(); },
    clip: function (p, fn) { o.save(); japan_poly(o, p); o.clip(); fn(); o.restore(); }, end: function () {}}; }
// writes a layer's finished shapes shorter: every point as the step from the one before, in tenths
function japan_tight(L) { var num = {M: 2, L: 2, T: 2, H: 1, V: 1, Q: 4, S: 4, C: 6, A: 7, Z: 0};
  L.raw = (L.raw || '').replace(/ d="([^"]{60,})"/g, function (m, d) { var t = d.match(/[A-Za-z]|-?\d*\.?\d+/g), o = '', x = 0, y = 0, x0 = 0, y0 = 0, i = 0, c = '', was = '', dot = false, k;
    var put = function (v) { var s = String(v / 10).replace(/^(-?)0\./, '$1.'), a = s.charAt(0); o += (a === '-' || /[a-zA-Z]$/.test(o) || (a === '.' && dot) ? '' : ' ') + s; dot = s.indexOf('.') >= 0; };
    while (i < t.length) { if (/[A-Za-z]/.test(t[i])) c = t[i++]; var C = c.toUpperCase(), n = num[C], abs = c === C, l = C.toLowerCase(), g = []; if (C === 'Z') { o += 'z'; was = 'z'; dot = false; x = x0; y = y0; continue; }
      for (k = 0; k < n; k++) g.push(Math.round(+t[i++] * 10)); if (!o) { o = was = 'M'; } else { if (l === 'm' || (l !== was && !(was === 'm' && l === 'l'))) { o += l; dot = false; } was = l === 'l' && was === 'm' ? 'm' : l; }
      if (C === 'H') { k = abs ? g[0] - x : g[0]; put(k); x += k; } else if (C === 'V') { k = abs ? g[0] - y : g[0]; put(k); y += k; }
      else { if (C === 'A') { put(g[0]); put(g[1]); o += ' ' + g[2] / 10 + ' ' + g[3] / 10 + ' ' + g[4] / 10; dot = false; g = g.slice(5); } for (k = 0; k < g.length; k += 2) { if (abs) { g[k] -= x; g[k + 1] -= y; } put(g[k]); put(g[k + 1]); } x += g[g.length - 2]; y += g[g.length - 1]; }
      if (C === 'M') { x0 = x; y0 = y; c = abs ? 'L' : 'l'; } }
    return ' d="' + o + '"'; }); }
// the view of the ground: P puts a place (X across, Y up, Z away) in the picture; sizes shrink with distance
function japan_view(T, H, S, ph) { var yv = H * (ph ? 0.488 : 0.466), h0 = H * (ph ? 0.2227 : 0.25), xm = ph ? -141 : -128, xv = T.bridgeX + (ph ? 160 : 118) * S;
  return {xm: xm, xv: xv, S: S, P: function (X, Y, Z) { var s = 480 / Z; return [xv + X * s * S, yv + h0 * s - Y * s * S]; }, z: function (y) { return 480 * h0 / (y - yv); }, x: function (x, y) { return (x - xv) * h0 / ((y - yv) * S); }, y: function (s) { return yv + h0 * s; }, u: function (Z) { return 480 / Z * S; }}; }
// stone setts between x0 and x1, from za (near) to zb (far): worn stones in rows that close up with distance
function japan_setts(p, V, K, x0, x1, za, zb, w, c, r) { var P = V.P, y = P(0, 0, za)[1], yb = P(0, 0, zb)[1], row = 0, sm = [], A = [], B = [], z = za; if (p.svg) w *= 1.45;
  p.f([P(x0, 0, za), P(x1, 0, za), P(x1, 0, zb), P(x0, 0, zb)], K(c[0]));
  while (y > yb + 0.6) { var s = V.u(z), y2 = Math.max(yb, y - Math.max(p.svg ? 3.1 : 2.2, (p.svg ? 5.2 : 3.7) * s)), z2 = V.z(y2), a = x0, b; if (y2 - yb < 1.2) { y2 = yb; z2 = zb; }
    if (y2 > yb) sm.push([P(x0, 0, z2), P(x1, 0, z2)]);
    for (b = x0 + (row % 2 ? 0.55 : 1) * w; a < x1; b += w * (0.86 + r() * 0.28)) { if (b > x1 - w * 0.4) b = x1; var t = r(); if (t < 0.44 && !(p.svg && t > 0.15 && t < 0.35)) (t < 0.24 ? A : B).push([P(a, 0, z), P(b, 0, z), P(b, 0, z2), P(a, 0, z2)]); if (b < x1) sm.push([P(b, 0, z), P(b, 0, z2)]); a = b; }
    y = y2; z = z2; row++; }
  A.forEach(function (q) { p.f(q, K(c[1])); }); B.forEach(function (q) { p.f(q, K(c[2])); }); p.m(sm, K(c[3]), 0.55 * Math.max(0.7, V.S)); }
// a paved footpath through places given in the picture: edging stones and slabs. w: half its width on the ground at the start and the end, or a function of the place along it (0..1). m 1: only the edging, 2: only the slabs, so paths that meet run into one another without a seam
function japan_way(p, V, K, pts, w0, w1, seed, m) { var r = japan_rs(seed), P = V.P, g = japan_spline(pts, 10).map(function (q) { var z = V.z(q[1]); return [V.x(q[0], q[1]), z]; }), A = [], N = [], L = [0], i, k;
  for (i = 1; i < g.length; i++) L.push(L[i - 1] + Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]));
  var at = function (l) { for (var j = 1; j < g.length - 1 && L[j] < l; j++); var t = Math.max(0, Math.min(1, (l - L[j - 1]) / (L[j] - L[j - 1] || 1))), a = g[j - 1], b = g[j], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, -(b[1] - a[1]) / d, (b[0] - a[0]) / d]; };
  var end = L[L.length - 1], wd = function (l) { return typeof w0 === 'function' ? w0(l / end) : w0 + (w1 - w0) * Math.min(1, l / (end * 0.4)); }, pt = function (l, f, m) { var q = at(l), w = wd(l) + (m || 0); return P(q[0] + q[2] * w * f, 0, q[1] + q[3] * w * f); };
  var rib = function (m, dy) { var a = [], b = []; for (var l = 0; l <= end + 0.01; l += end / 40) { a.push(pt(l, 1, m)); b.unshift(pt(l, -1, m)); } return a.concat(b).map(function (q) { return [q[0], q[1] + dy]; }); };
  if (m !== 2) { p.f(rib(1.9, 0.7 * V.S), K('#8F9A72')); p.f(rib(1.5, 0), K('#AFA697')); } if (m === 1) { p.end(); return; } p.f(rib(-0.5, 0), K('#DAD1C2'));
  var sm = [], T = [[], []], l = 0, n = 0; if (m === 2) for (i = 0; i < 40; i++) [1, -1].forEach(function (f) { sm.push([pt(end * i / 40, f, -0.5), pt(end * (i + 1) / 40, f, -0.5)]); }); while (l < end - 3) { var l2 = Math.min(end, l + 7.5 + r() * 4), f = n % 2 ? -0.2 + r() * 0.5 : 0.35 - r() * 0.4, one = r() < 0.28; if (end - l2 < 4) l2 = end;
    if (l2 < end) sm.push([pt(l2, 1, -0.5), pt(l2, -1, -0.5)]); if (!one) sm.push([pt(l, f, -0.5), pt(l2, f, -0.5)]);
    [[1, one ? -1 : f], one ? 0 : [f, -1]].forEach(function (q) { var t = r(); if (q && t < 0.5) T[t < 0.3 ? 0 : 1].push([pt(l, q[0], -0.5), pt((l + l2) / 2, q[0], -0.5), pt(l2, q[0], -0.5), pt(l2, q[1], -0.5), pt((l + l2) / 2, q[1], -0.5), pt(l, q[1], -0.5)]); }); l = l2; n++; }
  T[0].forEach(function (q) { p.f(q, K('#EAE4D8')); }); T[1].forEach(function (q) { p.f(q, K('#CCC2B2')); }); p.m(sm, K('#A99E8D'), 0.7 * V.S); p.end(); }

// how much detail a size deserves: 2 near, 1 farther off, 0 far away
function japan_near(p, u) { if (p.svg) u *= 0.86; return u > 0.6 ? 2 : u > 0.42 ? 1 : 0; }
// one face of a house. Q(u, v, out): u along the face, v up, out from the wall. b: what it is
function japan_face(p, Q, w, h, b, K, r, u, on, dk) { var g = b.g, dt = japan_near(p, u), WD = b.wood, k, i;
  var R = function (a, c, d, e, col, o1) { p.f([Q(a, c, o1), Q(d, c, o1), Q(d, e, o1), Q(a, e, o1)], col); }, bars = function (a, c, d, e, st, col, wd) { var m = []; if (p.svg) st *= 1.6; for (var x = a + st; x < d - st * 0.3; x += st) m.push([Q(x, c), Q(x, e)]); p.m(m, col, wd * u); };
  var glow = function (v) { return on > v; }, G1 = '#FFCB7C', G2 = '#9A6032';
  var lat = function (a, c, d, e, st) { var l = glow(r() * 1.9 + 0.1); R(a, c, d, e, l ? G1 : K('#46332B')); if (dt) bars(a, c, d, e, st, l ? G2 : K('#94704F'), 0.5); };
  var shoji = function (a, c, d, e) { var l = glow(r() * 1.9 + 0.1); R(a - 0.5, c - 0.5, d + 0.5, e + 0.5, K(WD, 0.1)); R(a, c, d, e, l ? '#FFD793' : K('#FBF4E2', 0.04)); if (dt) { bars(a, c, d, e, (d - a) / Math.max(2, Math.round((d - a) / 2)), l ? G2 : K('#8A7462'), 0.35); p.l([Q(a, (c + e) / 2), Q(d, (c + e) / 2)], l ? G2 : K('#8A7462'), 0.35 * u); } };
  var noren = function (a, d, e, l) { var c = b.cloth, n = Math.max(2, Math.round((d - a) / 2.6)), s = (d - a) / n; for (var j = 0; j < n; j++) R(a + j * s + 0.12, e - l + (j % 2 ? 0.2 : 0), a + (j + 1) * s - 0.12, e, K(c, j % 2 ? 0.08 : 0), 0.8); if (dt > 1) { var q = Q((a + d) / 2, e - l * 0.5, 0.8); p.e(q[0], q[1], 0.9 * u, 0.9 * u, K(c === '#F1EADC' ? '#3A4F7E' : '#F4EEE2')); } };
  var shade = function (v, d) { R(0, v - d, w, v, dk ? 'rgba(6,6,26,0.32)' : 'rgba(38,24,34,0.26)'); };
  if (p.svg && !dt && b.kind !== 'store') { R(0, 0, w, h, K(b.kind === 'shop' ? WD : b.wall)); if (h > g) { R(0, g + 0.4, w, h, K(b.up)); lat(w * 0.14, g + 4, w * 0.86, h - 2.6, 9); R(-0.8, g - 1.4, w + 0.8, g + 2.6, K(b.roof)); } if (b.kind !== 'plain') { lat(w * 0.08, g * 0.2, w * 0.42, g * 0.74, 9); R(w * 0.5, 0, w * 0.86, g * 0.74, glow(r() * 0.5) ? '#F2AE5E' : K('#2C2021')); if (b.kind === 'shop') { R(w * 0.5, g * 0.42, w * 0.86, g * 0.76, K(b.cloth)); var ql = Q(w * 0.46, g * 0.6, 3); if (u > 0.36) p.e(ql[0], ql[1], 1.5 * u, 2 * u, on ? '#FFB86A' : K('#D8402E')); } } return; }
  if (b.kind === 'store') { R(0, 0, w, h, K('#F4F0E6')); R(0, 0, w, h * 0.3, K('#474D62')); if (dt) { var m = [], s2 = 2.6; for (k = 0; k < w - 0.1; k += s2) { var e2 = Math.min(w, k + s2); m.push([Q(k, 0), Q(e2, h * 0.3)], [Q(k, h * 0.3), Q(e2, 0)]); } p.m(m, K('#D8D4CA'), 0.35 * u); } p.l([Q(0, h * 0.3), Q(w, h * 0.3)], K('#2F3446'), 0.7 * u); lat(w / 2 - 2.4, h * 0.56, w / 2 + 2.4, h * 0.8, 1.2); shade(h, 2.6); return; }
  if (b.kind === 'plain') { R(0, 0, w, h, K(b.wall)); R(0, 0, w, g * 0.34, K(WD, 0.05)); p.m([[Q(w * 0.5, 0), Q(w * 0.5, h)]], K(WD, 0.1), 0.6 * u); if (h > g) { p.l([Q(0, g), Q(w, g)], K(WD, 0.1), 0.7 * u); shoji(w * 0.3 - 2, g + 4.4, w * 0.3 + 2, h - 3); } else shoji(w * 0.7 - 2, g * 0.5, w * 0.7 + 2, g * 0.8); shade(h, 2.6); return; }
  if (b.kind === 'tea') { var lt = on > 0.2; R(0, 0, w, h, K(WD)); R(1.4, 0, w - 1.4, h * 0.84, lt ? '#E3924A' : K('#3A2B2A')); R(1.4, h * 0.2, w - 1.4, h * 0.62, lt ? '#F8C47C' : K('#4A3832')); R(1.4, 0, w - 1.4, h * 0.2, lt ? '#A8683A' : K('#7A563E')); p.l([Q(1.4, h * 0.2), Q(w - 1.4, h * 0.2)], lt ? '#F6C98C' : K('#A07A58'), 0.5 * u);
    for (k = 0; k <= 3; k++) R(k * (w - 1.5) / 3, 0, k * (w - 1.5) / 3 + 1.5, h, K(WD)); R(0, h * 0.84, w, h, K(WD, 0.12)); noren(w * 0.36, w * 0.64, h * 0.84, h * 0.36); shade(h, 2.6); [0.17, 0.83].forEach(function (f) { var q = Q(w * f, h * 0.7, 2); japan_lamp(p, q[0], q[1], 1.6 * u, K, on, true, b.lamps); }); return; }
  var nb = Math.max(2, Math.round(w / 11)), bw = w / nb, door = nb < 3 ? Math.floor(r() * 2) : 1 + Math.floor(r() * (nb - 2)), sh = b.kind === 'shop';
  R(0, 0, w, g, K(sh ? WD : b.wall)); if (!sh) R(0, 0, w, g * 0.3, K(WD, 0.05));
  for (k = 0; k < nb; k++) { var a = k * bw + 0.9, d = a + bw - 1.8, t = g * 0.77;
    if (k === door || (sh && nb > 3 && k === door + 1)) { R(a, 0, d, t, glow(r() * 0.5) ? '#F2AE5E' : K('#2C2021')); if (sh || r() < 0.6) noren(a, d, t, g * 0.36); else bars(a, 0, d, t, 1.6, K('#7A5A42'), 0.5); }
    else if (sh) { lat(a, 1.6, d, t, 1.45); R(a, 0.4, d, g * 0.17, K(WD, 0.12)); } else if (r() < 0.75) shoji(a + 0.8, g * 0.36, d - 0.8, t - 0.4); else lat(a + 0.6, g * 0.36, d - 0.6, t - 0.4, 1.4); }
  R(0, 0, w, 0.9, K('#A79F92')); R(0, g * 0.8, w, g * 0.9, K(WD, 0.12)); for (k = 0; k <= nb; k++) R(Math.max(0, k * bw - 0.6), 0, Math.min(w, k * bw + 0.6), g, K(WD, 0.18));
  if (h > g) { R(0, g, w, h, K(b.up)); var nw = Math.max(1, Math.round(w / 20)); for (k = 0; k < nw; k++) { var c0 = (k + 0.5) * w / nw, hw = w / nw * 0.34; if (b.up === WD) lat(c0 - hw, g + 4, c0 + hw, h - 2.6, 1.45); else { R(c0 - hw - 0.5, g + 3.6, c0 + hw + 0.5, h - 2.2, K(WD, 0.1)); lat(c0 - hw, g + 4, c0 + hw, h - 2.6, 1.45); } }
    R(0, g, 1, h, K(WD, 0.1)); R(w - 1, g, w, h, K(WD, 0.1)); shade(h, 2.6); shade(g - 0.4, 3);
    p.f([Q(-0.8, g + 2.7), Q(w + 0.8, g + 2.7), Q(w + 0.8, g - 0.1, 4.4), Q(-0.8, g - 0.1, 4.4)], K(b.roof)); if (dt) { var tl = []; for (k = 1.8; k < w; k += dt > 1 ? 1.9 : 3) tl.push([Q(k, g + 2.6), Q(k, g, 4.3)]); p.m(tl, dk ? 'rgba(6,6,20,0.3)' : 'rgba(20,24,44,0.24)', 0.4 * u); }
    p.l([Q(-0.8, g - 0.3, 4.4), Q(w + 0.8, g - 0.3, 4.4)], K('#2E3044'), 0.8 * u);
    if (sh && dt && b.sign) { var sg = w * (door < nb / 2 ? 0.62 : 0.3); R(sg - 5, g + 0.9, sg + 5, g + 5.1, K('#5A3E30'), 3); R(sg - 4.3, g + 1.5, sg + 4.3, g + 4.5, K(b.sign), 3); } }
  else shade(h, 3);
  if (sh && dt) (b.two ? [door - 0.12, door + (nb > 3 ? 2.12 : 1.12)] : [door + (r() < 0.5 ? -0.12 : 1.12)]).forEach(function (f) { var q = Q(Math.max(1, Math.min(w - 1, f * bw)), g * 0.68, 3); japan_lamp(p, q[0], q[1], 1.75 * u, K, on, r() < 0.7, b.lamps); }); }
// a paper lantern on its cord, r wide
function japan_lamp(p, x, y, r, K, on, red, list) { p.l([[x, y - r * 2], [x, y - r]], K('#2A2228'), 0.3 * r); if (on > 0.3) { p.glow(x, y, r * 4.4, '#FFA95A', 0.5); p.e(x, y, r * 0.86, r * 1.16, red ? '#FF8A52' : '#FFD690'); p.e(x, y + r * 0.1, r * 0.5, r * 0.7, red ? '#FFC98A' : '#FFF0C8'); if (list) list.push([x, y, r]); } else { p.e(x, y, r * 0.86, r * 1.16, K(red ? '#D8402E' : '#F6EDE0')); p.e(x - r * 0.26, y - r * 0.2, r * 0.22, r * 0.6, red ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.7)'); }
  p.m([[[x - r * 0.42, y - r * 1.1], [x + r * 0.42, y - r * 1.1]], [[x - r * 0.42, y + r * 1.1], [x + r * 0.42, y + r * 1.1]]], K('#2A2228'), 0.34 * r); }

// a house on its plot x0..x1, z0..z1. face: the street it looks on ('s' towards us, 'e' to the right); ridge: the way its roof runs
function japan_home(p, V, K, b, on, dk) { var P = V.P, r = japan_rs(b.seed * 7919 + 13), x0 = b.x0, x1 = b.x1, z0 = b.z0, z1 = b.z1, g = b.g, h = b.h, u = V.u(z0), dt = japan_near(p, u), east = x1 < 0, side = east || x0 > 0, sx = east ? x1 : x0, sd = east ? 1 : -1, i, t;
  var F = function (a, v, o) { return P(x0 + a, v, z0 - (o || 0)); }, G = function (a, v, o) { return P(sx + sd * (o || 0), v, z0 + a); }, KS = function (c, q) { return K(c, (q || 0) + (east ? 0.2 : 0.06)); };
  var mk = function (kind) { return {g: g, wood: b.wood, wall: b.wall, up: b.up, roof: b.roof, cloth: b.cloth, sign: b.sign, two: b.two, lamps: b.lamps, kind: kind}; }, kd = b.kind;
  var face = function (Q, w, k, T) { if (p.group) p.group(function () { japan_face(p, Q, w, h, k, T, r, Q === G && kd !== 'tea' ? u * 0.72 : u, on, dk); }); else japan_face(p, Q, w, h, k, T, r, u, on, dk); };
  if (side) face(G, z1 - z0, mk(kd === 'store' ? 'store' : b.face === 'e' || b.both ? kd : 'plain'), KS);
  face(F, x1 - x0, mk(kd === 'store' ? 'store' : b.face === 's' || b.both ? kd : 'plain'), K);
  japan_top(p, V, K, {x0: x0, x1: x1, z0: z0, z1: z1, h: h, rise: b.rise, ridge: b.ridge, hip: b.hip, roof: b.roof, wall: kd === 'store' ? '#F4F0E6' : b.wall, o: b.o || 3, dt: dt, thick: kd === 'store' ? 1.3 : 1}, dk); }
// a tiled roof over x0..x1, z0..z1, its walls h high
function japan_top(p, V, K, b, dk) { var P = V.P, x0 = b.x0, x1 = b.x1, z0 = b.z0, z1 = b.z1, h = b.h, o = b.o, og = b.hip ? o : 1.9, he = h - 0.5, hr = h + b.rise, u = V.u(z0), xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, i, n = b.dt > 1 && !p.svg ? 5 : 3, RD = K('#2C3044'), east = x1 < 0, side = east || x0 > 0, sx = east ? x1 : x0, sg = east ? 1 : -1, tl = dk ? 'rgba(6,6,20,0.3)' : 'rgba(20,24,44,0.24)';
  var Y = function (t) { return he + (hr - he) * Math.pow(t, 1.3); }, vis = function (q) { return japan_area(q) > 0; };
  // a slope from the eave a..b up to the ridge c..d (points on the ground plan)
  var slope = function (a, b2, c, d, tone, nt) { var at = function (f, t) { var ex = a[0] + (b2[0] - a[0]) * f, ez = a[1] + (b2[1] - a[1]) * f, rx = c[0] + (d[0] - c[0]) * f, rz = c[1] + (d[1] - c[1]) * f, lift = b.hip ? 1.6 * Math.pow(Math.abs(2 * f - 1), 4) * (1 - t) : 0; return P(ex + (rx - ex) * t, Y(t) + lift, ez + (rz - ez) * t); }, q = [], m = [], j;
    if (b.hip) for (j = 0; j <= 8; j++) q.push(at(j / 8, 0)); else q.push(at(0, 0), at(1, 0)); for (j = 1; j <= n; j++) q.push(at(1, j / n)); for (j = n; j > 0; j--) q.push(at(0, j / n));
    p.f(q, K(b.roof, tone)); for (j = 1; j < nt; j++) m.push(p.svg ? [at(j / nt, 0.02), at(j / nt, 0.98)] : [at(j / nt, 0.02), at(j / nt, 0.5), at(j / nt, 0.98)]); if (b.dt) p.m(m, tl, 0.42 * u);
    q = []; m = []; for (j = 0; j <= 8; j += b.hip ? 1 : 8) q.push(at(j / 8, 0)); p.l(q, RD, 0.95 * b.thick * u); if (b.dt > 1 && !(p.svg && !b.hip)) { for (j = 0; j < nt; j++) { var e = at((j + 0.5) / nt, 0); m.push([[e[0], e[1] - 0.35 * u], [e[0] + 0.05, e[1] - 0.35 * u]]); } p.m(m, dk ? K('#98A2C4') : japan_mix(b.roof, '#FFFFFF', 0.34), 0.8 * u); } };
  var wx = x1 - x0 + 2 * og, wz = z1 - z0 + 2 * og, st = (b.dt > 1 ? 1.9 : 3.2) * (p.svg ? 1.6 : 1);
  if (b.hip) { var rx = Math.max(1.5, wx / 2 - (z1 - z0) * 0.42), A = [[x0 - o, z0 - o], [x1 + o, z0 - o], [x1 + o, z1 + o], [x0 - o, z1 + o]], r0 = [xm - rx, zm], r1 = [xm + rx, zm];
    if (vis([P(x1, he, z0), P(x1, he, z1), P(xm + rx, hr, zm)].reverse())) slope(A[1], A[2], r1, r1, 0.3, Math.round(wz / st)); if (vis([P(x0, he, z1), P(x0, he, z0), P(xm - rx, hr, zm)].reverse())) slope(A[3], A[0], r0, r0, 0.02, Math.round(wz / st)); slope(A[0], A[1], r0, r1, 0.08, Math.round(wx / st));
    [[A[0], r0], [A[1], r1]].forEach(function (q) { var m = []; for (i = 0; i <= 6; i++) { var t = i / 6; m.push(P(q[0][0] + (q[1][0] - q[0][0]) * t, Y(t) + 1.6 * (1 - t) + 0.4, q[0][1] + (q[1][1] - q[0][1]) * t)); } p.l(m, RD, 1.2 * u); });
    var R0 = P(r0[0], hr + 0.6, zm), R1 = P(r1[0], hr + 0.6, zm); }
  else if (b.ridge === 'z') { var wl = K(b.wall); p.f([P(x0, h - 0.4, z0), P(x1, h - 0.4, z0), P(xm, hr - 1, z0)], wl); if (b.dt) p.l([P(x0 + 2, h + 0.4, z0), P(x1 - 2, h + 0.4, z0)], K('#6E4A36'), 0.7 * u);
    p.f([P(x0, h - 0.4, z0), P(x0 - o, he, z0 - og), P(xm, hr, z0 - og), P(x1 + o, he, z0 - og), P(x1, h - 0.4, z0), P(xm, hr - 1.6, z0)], K('#4A3C40', 0.1));
    var L1 = [[x0 - o, z1 + og], [x0 - o, z0 - og], [xm, z1 + og], [xm, z0 - og]], L2 = [[x1 + o, z0 - og], [x1 + o, z1 + og], [xm, z0 - og], [xm, z1 + og]], sh = [[L1, 0.02], [L2, 0.2]]; if (!east) sh.reverse();
    sh.forEach(function (q) { var a = q[0]; if (vis([P(a[0][0], he, a[0][1]), P(a[1][0], he, a[1][1]), P(a[3][0], hr, a[3][1]), P(a[2][0], hr, a[2][1])].reverse())) slope(a[0], a[1], a[2], a[3], q[1], Math.round(wz / st)); });
    var bg = []; for (i = 0; i <= 5; i++) bg.push(P(x0 - o + (xm - x0 + o) * i / 5, Y(i / 5), z0 - og)); for (i = 4; i >= 0; i--) bg.push(P(x1 + o - (x1 + o - xm) * i / 5 * 1, Y(i / 5), z0 - og)); p.l(bg, RD, 1.25 * u);
    R0 = P(xm, hr + 0.4, z0 - og); R1 = P(xm, hr + 0.4, z1 + og); }
  else { var xe = sx + sg * og; if (side) { p.f([P(sx, h - 0.4, z0), P(sx, hr - 1, zm), P(sx, h - 0.4, z1)], K(b.wall, east ? 0.22 : 0.06)); p.f([P(sx, hr - 1, zm), P(xe, hr, zm), P(xe, he, z1 + o), P(sx, h - 0.4, z1)], K('#4A3C40', 0.2)); }
    slope([x0 - og, z0 - o], [x1 + og, z0 - o], [x0 - og, zm], [x1 + og, zm], 0, Math.round(wx / st));
    if (side) { bg = []; for (i = 0; i <= 5; i++) bg.push(P(xe, Y(i / 5), z0 - o + (zm - z0 + o) * i / 5)); for (i = 4; i >= 0; i--) bg.push(P(xe, Y(i / 5), z1 + o - (z1 + o - zm) * i / 5)); p.l(bg, RD, 1.1 * u); }
    R0 = P(x0 - og, hr + 0.4, zm); R1 = P(x1 + og, hr + 0.4, zm); }
  p.l([R0, R1], RD, 1.8 * b.thick * u); if (b.dt) { p.l([[R0[0], R0[1] - 0.6 * u], [R1[0], R1[1] - 0.6 * u]], K('#6B748C'), 0.5 * u); [R0, R1].forEach(function (q) { p.f([[q[0] - 0.9 * u, q[1] + 0.7 * u], [q[0] + 0.9 * u, q[1] + 0.7 * u], [q[0] + 0.7 * u, q[1] - 1.7 * u], [q[0] - 0.7 * u, q[1] - 1.7 * u]], RD); }); } }

// a street tree: 'round', 'pink' (cherry), 'pine' (flat clouds of needles on a bent trunk) or 'shrub'
function japan_street(p, K, x, y, r, kind, dk) { if (p.stamp) return p.stamp(kind + K('#808080'), x, y, r / 12, function (q) { japan_street(q, K, 0, 0, 12, kind, dk); }); var sh = dk ? 'rgba(6,6,26,0.28)' : 'rgba(40,50,60,0.2)'; p.e(x + r * 0.45, y, r * (kind === 'shrub' ? 1.2 : 1), r * 0.2, sh);
  if (kind === 'shrub') { [[0, 0.5, 0.9, 0.62], [-0.7, 0.34, 0.6, 0.42], [0.72, 0.36, 0.56, 0.42]].forEach(function (q) { p.e(x + q[0] * r, y - q[1] * r, q[2] * r, q[3] * r, K('#4E8152')); }); [[-0.15, 0.68, 0.6, 0.36], [-0.78, 0.44, 0.36, 0.22], [0.62, 0.48, 0.32, 0.2]].forEach(function (q) { p.e(x + q[0] * r, y - q[1] * r, q[2] * r, q[3] * r, K('#6BA25F')); }); return; }
  if (kind === 'pine') { p.l([[x, y], [x + r * 0.08, y - r * 0.5], [x - r * 0.16, y - r * 1.05], [x + r * 0.08, y - r * 1.7], [x + r * 0.02, y - r * 2.1]], K('#6A4838'), r * 0.17); p.m([[[x + r * 0.05, y - r * 0.6], [x + r * 0.62, y - r * 0.92]], [[x - r * 0.14, y - r * 1.05], [x - r * 0.66, y - r * 1.28]]], K('#6A4838'), r * 0.1);
    var c = [[0.66, 1.0, 0.52, 0.2], [-0.68, 1.36, 0.56, 0.21], [0.36, 1.66, 0.6, 0.22], [-0.2, 2.02, 0.54, 0.21], [0.06, 2.34, 0.34, 0.17]]; c.forEach(function (q) { p.e(x + q[0] * r, y - q[1] * r, q[2] * r, q[3] * r, K('#2F6149')); p.e(x + (q[0] - q[2] * 0.42) * r, y - (q[1] + 0.05) * r, q[2] * 0.46 * r, q[3] * 0.92 * r, K('#2F6149')); }); c.forEach(function (q) { p.e(x + (q[0] - 0.06) * r, y - (q[1] + q[3] * 0.4) * r, q[2] * 0.76 * r, q[3] * 0.56 * r, K('#4F8A5E')); p.e(x + (q[0] - 0.2) * r, y - (q[1] + q[3] * 0.62) * r, q[2] * 0.36 * r, q[3] * 0.28 * r, K('#76AC72')); }); return; }
  var C = kind === 'pink' ? ['#E08FAC', '#F3ADC3', '#FCD6E2'] : ['#437850', '#5C9A5E', '#86BC72'], f = [[-0.62, 0.86, 0.46], [0.62, 0.84, 0.48], [0, 0.98, 0.62], [-0.3, 1.34, 0.46], [0.32, 1.3, 0.48]];
  p.f([[x - r * 0.11, y], [x - r * 0.05, y - r * 0.7], [x + r * 0.05, y - r * 0.7], [x + r * 0.12, y]], K('#5F4336')); f.forEach(function (q) { p.e(x + q[0] * r, y - q[1] * r, q[2] * r, q[2] * r * 0.9, K(C[0])); }); f.forEach(function (q) { p.e(x + (q[0] - q[2] * 0.2) * r, y - (q[1] + q[2] * 0.2) * r, q[2] * r * 0.76, q[2] * r * 0.66, K(C[1])); }); f.forEach(function (q, i) { if (i !== 2) p.e(x + (q[0] - q[2] * 0.36) * r, y - (q[1] + q[2] * 0.42) * r, q[2] * r * 0.34, q[2] * r * 0.24, K(C[2])); }); }
// a small townsperson, u: size of one step on the ground. b: robe, sash, what they carry ('umb' an umbrella, 'hat' a straw hat), d: the way they walk
function japan_folk(p, K, x, y, u, b, dk) { var q = function (a) { return a.map(function (t) { return [x + t[0] * u * b.d, y - t[1] * u]; }); }; p.e(x + 1.6 * u, y, 3.6 * u, 0.8 * u, dk ? 'rgba(6,6,26,0.34)' : 'rgba(50,40,60,0.26)');
  p.f(q([[-1.5, 0], [-0.4, 0], [-0.5, 1.6], [-1.4, 1.6]]), K('#3A3038')); p.f(q([[0.5, 0.3], [1.7, 0.3], [1.3, 1.8], [0.5, 1.8]]), K('#3A3038')); p.f(q([[-1.9, 1.1], [2, 1.1], [1.5, 5.4], [1.4, 8.3], [-1.2, 8.3], [-1.5, 5.4]]), K(b.c)); p.f(q([[-1.5, 5], [1.5, 5], [1.45, 6.3], [-1.4, 6.3]]), K(b.o)); p.f(q([[-0.7, 8], [0.6, 8], [1.9, 5], [0.5, 4.5]]), K(b.c, 0.14));
  p.e(x + 0.1 * u * b.d, y - 9.5 * u, 1.35 * u, 1.45 * u, K('#EFC9A8')); p.e(x - 0.25 * u * b.d, y - 9.9 * u, 1.35 * u, 1.15 * u, K('#2B2430')); if (b.k === 'bun' || b.k === 'umb') p.e(x - 0.9 * u * b.d, y - 11 * u, 0.75 * u, 0.65 * u, K('#2B2430'));
  if (b.k === 'hat') p.f(q([[-3, 9.7], [3.1, 9.7], [0.1, 12.4]]), K('#D9B878'));
  if (b.k === 'umb') { p.l(q([[1.7, 5.2], [1.1, 13.2]]), K('#5A4034'), 0.4 * u); var a = [], i; for (i = 0; i <= 8; i++) { var t = Math.PI * i / 8; a.push([1.1 - Math.cos(t) * 5.4, 11.4 + Math.sin(t) * 3.6]); } p.f(q(a), K('#D8442F')); p.m([q([[-4.3, 11.4], [1.1, 15]]), q([[-1.6, 11.4], [1.1, 15]]), q([[1.4, 11.4], [1.1, 15]]), q([[4.2, 11.4], [1.1, 15]])].slice(1), K('#F3A08A'), 0.35 * u); p.f(q([[1.4, 11.4], [6.5, 11.4], [5.3, 13.8], [3, 14.8], [1.1, 15]]), dk ? 'rgba(10,6,30,0.2)' : 'rgba(110,20,20,0.2)'); } }
// a lamp post for the street: a paper box under a little roof
function japan_post(p, K, x, y, u, on, dk, list) { p.e(x + 1.6 * u, y, 2.6 * u, 0.6 * u, dk ? 'rgba(6,6,26,0.3)' : 'rgba(40,40,60,0.24)'); p.l([[x, y], [x, y - 10.4 * u]], K('#4A3830'), 0.9 * u); p.l([[x - 1.5 * u, y - 10.4 * u], [x + 1.5 * u, y - 10.4 * u]], K('#4A3830'), 0.7 * u);
  if (on > 0.2) { p.glow(x, y - 13 * u, 11 * u, '#FFB060', 0.5); if (list) list.push([x, y - 13 * u, 2 * u]); } p.f([[x - 1.6 * u, y - 10.6 * u], [x + 1.6 * u, y - 10.6 * u], [x + 1.9 * u, y - 15 * u], [x - 1.9 * u, y - 15 * u]], on > 0.2 ? '#FFDC9C' : K('#FBF3E2')); p.m([[[x, y - 10.8 * u], [x, y - 15 * u]], [[x - 1.7 * u, y - 12.8 * u], [x + 1.7 * u, y - 12.8 * u]]], on > 0.2 ? '#B0703A' : K('#7A5E4C'), 0.3 * u); p.f([[x - 2.9 * u, y - 14.8 * u], [x + 2.9 * u, y - 14.8 * u], [x + 0.6 * u, y - 17 * u], [x - 0.6 * u, y - 17 * u]], K('#3A3440')); }
// the plan of the town. part: 'back' (behind the carp pole), 'front' or 'all'; on: how many lights are lit, 0 to 1
function japan_town(p, T, dk, W, H, S, ph, part, on, out) {
  var V = japan_view(T, H, S, ph), P = V.P, xm = V.xm, XL = xm - 22, XR = xm + 22, HL = XL - 5, HR = XR + 5, items = [], casts = [], pools = [], r = japan_rs(4099), K0 = japan_tone(dk, 0), KZ = function (z) { var h = Math.max(0, Math.min(0.36, (0.88 - 480 / z) * 0.85)); return japan_tone(dk, p.svg ? Math.round(h * 9) / 9 : h); };
  var bank = function (x) { return japan_yAt(T.Urev, x); }, xl = W * (ph ? 0.33 : 0.362), XE = function (z) { return V.x(W + 46, P(0, 0, z)[1]); }, i, k, x, z, bx = T.bridgeX, by = T.bridgeY, ZA = 446, C1 = [558, 597], C2 = [774, 828], FR = [410, 445], ZT = 990, lamps = out ? out.lamps : null, xq = 0;
  var put = function (z, X, fn) { var y = P(0, 0, z)[1]; items.push({z: z, a: Math.abs(X), y: y, f: fn, n: items.length}); };
  var pick = function (a) { return a[Math.floor(r() * a.length) % a.length]; };
  var home = function (x0, x1, z0, z1, o) { var fl = o.fl || (r() < 0.45 ? 2 : 1), g = 16.5 + r() * 1.6, wood = pick(['#6B4836', '#5E4032', '#7A523A', '#64483C']), b = {x0: x0, x1: x1, z0: z0, z1: z1, g: g, h: o.kind === 'store' ? 25 : fl === 2 ? g + 11.5 + r() * 1.5 : g + 1, wood: wood, wall: pick(['#F3ECDD', '#EFE5D3', '#EADFC8', '#F4EEE4']), up: r() < 0.35 ? wood : pick(['#F4EDE0', '#F1E6D2']), roof: pick(['#59627A', '#535C74', '#636B80', '#6A6872']), cloth: o.cloth || pick(['#2F4C7C', '#2F4C7C', '#B5432F', '#F1EADC', '#4F7A5E', '#5C4869']), sign: r() < 0.7 ? '#D9B47A' : 0, two: o.two, kind: o.kind || 'home', face: o.face || 's', both: o.both, ridge: o.ridge || 'x', hip: o.hip, seed: items.length * 7 + Math.round(z0), rise: o.rise || (o.ridge === 'z' ? (x1 - x0) * 0.27 : (z1 - z0) * 0.3), o: o.o};
    casts.push([[x1, z0], [x1 + b.h * 0.5, z0 + 7], [x1 + b.h * 0.5, z1 + 7], [x0 + b.h * 0.5, z1 + 7], [x0, z1]]); if (b.kind === 'shop' || r() < 0.3) { var w = o.face === 'e' ? 0 : x1 - x0, n = Math.max(1, Math.round(w / 26)); if (o.face === 'e' || o.both) pools.push([x1 + 12, (z0 + z1) / 2, 30, 0.8]); for (var j = 0; j < n && w; j++) pools.push([x0 + (j + 0.5) * w / n, z0 - 10, 26, 0.75]); }
    put(z0, Math.min(Math.abs(x0), Math.abs(x1)), function () { japan_home(p, V, KZ(z0), b, on, dk); }); return b; };
  var tree = function (X, z, h, kind) { put(z, X, function () { var q = P(X, 0, z); japan_street(p, KZ(p.svg ? (z < 640 ? 540 : 860) : z), q[0], q[1], h * V.u(z), kind, dk); }); };
  var lamp = function (X, z) { pools.push([X, z, 34, 0.85]); put(z, X, function () { var q = P(X, 0, z); japan_post(p, KZ(z), q[0], q[1], V.u(z), on, dk, z < 430 ? lamps : null); }); };
  var folk = function (X, z, b) { put(z, X, function () { var q = P(X, 0, z); japan_folk(p, KZ(z), q[0], q[1], V.u(z), b, dk); }); };
  // a low plastered wall with a tiled top, along the street (x0..x1 at z) or away from us (x at za..zb)
  var wall = function (x0, x1, z, gate) { put(z, x0, function () { var K = KZ(z), u = V.u(z), h = 8, R = function (a, b, c, d, col) { p.f([P(a, b, z), P(c, b, z), P(c, d, z), P(a, d, z)], col); }; R(x0, 0, x1, h, K('#EFE6D4')); R(x0, 0, x1, 1.6, K('#A9A093')); p.f([P(x0 - 0.8, h - 0.4, z - 1.8), P(x1 + 0.8, h - 0.4, z - 1.8), P(x1 + 0.8, h + 2.4, z + 0.8), P(x0 - 0.8, h + 2.4, z + 0.8)], K('#59627A')); p.l([P(x0 - 0.8, h - 0.4, z - 1.8), P(x1 + 0.8, h - 0.4, z - 1.8)], K('#2C3044'), 0.7 * u); p.l([P(x0 - 0.8, h + 2.6, z + 0.8), P(x1 + 0.8, h + 2.6, z + 0.8)], K('#2C3044'), 0.9 * u);
      if (gate) { var g = (x0 + x1) / 2; R(g - 6, 0, g + 6, 11, K('#6B4836')); R(g - 4.6, 0, g + 4.6, 10, K('#4A352B')); p.l([P(g, 0, z), P(g, 10, z)], K('#8E6A4C'), 0.5 * u); p.f([P(g - 8.6, 10.6, z - 3), P(g + 8.6, 10.6, z - 3), P(g + 7, 15.4, z + 1), P(g - 7, 15.4, z + 1)], K('#535C74')); p.l([P(g - 8.6, 10.6, z - 3), P(g + 8.6, 10.6, z - 3)], K('#2C3044'), 0.8 * u); p.l([P(g - 7, 15.6, z + 1), P(g + 7, 15.6, z + 1)], K('#2C3044'), 1.3 * u); } }); };
  var wallZ = function (X, za, zb) { for (var a = za; a < zb - 1; a += 33) (function (a, b) { put(a, X, function () { var K = KZ(a); p.f([P(X, 0, a), P(X, 0, b), P(X, 8, b), P(X, 8, a)], K('#EFE6D4', 0.2)); p.f([P(X - 1.4, 0, a), P(X, 0, a), P(X, 8, a), P(X - 1.4, 8, a)], K('#EFE6D4')); p.f([P(X - 3, 7.4, a), P(X - 1, 10, a), P(X - 1, 10, b), P(X - 3, 7.4, b)], K('#646D85')); p.f([P(X + 1.4, 7.4, a), P(X - 1, 10, a), P(X - 1, 10, b), P(X + 1.4, 7.4, b)], K('#4D566D')); p.l([P(X - 1, 10.2, a), P(X - 1, 10.2, b)], K('#2C3044'), 0.8 * V.u(a)); }); })(a, Math.min(zb, a + 33)); };

  // ---- the houses. Left of the main street the shops look onto it; the others stand in rows along the cross streets
  home(HL - 50, HL, ZA, ZA + 37, {fl: 2, kind: 'shop', both: 1, two: 1, cloth: '#2F4C7C'}); home(HL - 98, HL - 53, ZA, ZA + 35, {fl: 1, kind: 'shop', cloth: '#B5432F'});
  var a = HL - 101, end = V.x(xl, P(0, 0, ZA)[1]), n = 0; while (a > end + 20) { if (n % 3 === 0) { wall(a - 27, a, ZA + 4, true); tree(a - 17, ZA + 22, 13, n ? 'pine' : 'pink'); tree(a - 5, ZA + 14, 7, 'shrub'); a -= 30; } else { var w = 42 + r() * 10; home(a - w, a, ZA + (n % 2) * 2, ZA + 36, {kind: n % 3 === 1 ? 'home' : 'shop', fl: n % 3 === 1 ? 2 : 1}); a -= w + 3; } n++; }
  var aEnd = a;
  home(HL - 38, HL, ZA + 40, ZA + 73, {fl: 1, kind: 'shop', face: 'e', ridge: 'z'}); home(HL - 38, HL, ZA + 76, C1[0] - 2, {fl: 2, kind: 'shop', face: 'e', ridge: 'z'});
  home(HL - 44, HL, C1[1] + 3, C1[1] + 40, {fl: 2, kind: 'shop', both: 1}); [[43, 81, 1], [84, 126, 2], [129, 172, 1]].forEach(function (q) { home(HL - 38, HL, C1[1] + q[0], C1[1] + q[1], {fl: q[2], kind: 'shop', face: 'e', ridge: 'z'}); });
  [[3, 42, 2], [45, 86, 1], [89, 128, 2]].forEach(function (q) { home(HL - 40, HL, C2[1] + q[0], C2[1] + q[1], {fl: q[2], kind: 'shop', face: 'e', ridge: 'z'}); });
  // left end of the first cross street: a house, then the garden under the wood with a little red gate
  if (!ph) home(HL - 90, HL - 47, C1[1] + 3, C1[1] + 37, {fl: 1, kind: 'home'});
  // right of the main street: the square with its well, two shops behind it, then the rows
  home(HR, HR + 44, 514, 549, {fl: 2, kind: 'shop', cloth: '#4F7A5E'}); home(HR + 47, HR + 88, 516, 549, {fl: 1, kind: 'shop', cloth: '#F1EADC'});
  var lanes = [], q0 = 96; while (q0 < XE(C1[0])) { lanes.push(q0); q0 += 232; }
  var row = function (z0, d, start, stop, seedG, gaps) { var a = start, n = 0; while (a < stop) { var ln = lanes.filter(function (l) { return a < l + 11 && a + 30 > l - 11; })[0]; if (ln != null) { a = ln + 13; continue; } var nx = lanes.filter(function (l) { return l - 11 > a; })[0], room = (nx == null ? stop + 60 : nx - 13) - a, w = Math.min(38 + r() * 14, room); if (room - w < 26) w = room > 62 ? room / 2 : room; if (w > 58) w = 54;
      if (gaps && (n + seedG) % 5 === 3) { w = Math.min(room, 34); wall(a, a + w, z0 + 3, true); tree(a + w * 0.32, z0 + 24, 12, (n + seedG) % 2 ? 'pine' : 'pink'); tree(a + w * 0.8, z0 + 16, 6.5, 'shrub'); } else home(a, a + w, z0 + (n % 2) * 1.5, z0 + d, {kind: r() < 0.09 ? 'store' : r() < 0.6 ? 'shop' : 'home', hip: r() < 0.14}); a += w + 3; n++; } };
  row(C1[1] + 3, 36, HR, XE(600), 0, true);
  // a garden wall and trees on the right of the main street keep it open to the eye
  wallZ(HR, C1[1] + 44, C2[0] - 6); [[16, 668, 13, 'pink'], [34, 700, 9, 'shrub'], [14, 726, 14, 'pine'], [44, 742, 12, 'round']].forEach(function (q) { tree(HR + q[0], q[1], q[2], q[3]); });
  for (x = HR + 66, k = 0; x < XE(700); x += 27 + r() * 30, k++) if (!lanes.some(function (l) { return Math.abs(x - l) < 20; })) tree(x, 668 + r() * 66, k % 4 === 1 ? 8 : 7 + r() * 3, k % 4 === 1 ? 'pine' : k % 7 === 3 ? 'pink' : 'shrub');
  row(C2[1] + 4, 36, HR, XE(832), 2, true); row(958, 34, xm + 78, XE(960), 1, true);
  for (x = HR + 20, k = 0; x < XE(910); x += 34 + r() * 40, k++) tree(x, 894 + r() * 40, 7 + r() * 3, k % 3 === 1 ? 'pine' : 'shrub');
  // houses on the quay behind the bridge, set back from the water
  for (x = P(HR + 96, 0, 456)[0], k = 0; x < W * (ph ? 1.1 : 0.9); k++) { var w2 = 42 + r() * 12, yb = Math.min(V.y(1.045), bank(x + w2 * S) - 15 * S), zq = V.z(yb), Xq = V.x(x, yb); if (zq > C1[0] - 34) break; if (k === 2) { tree(Xq + 12, zq + 8, 13, 'pine'); x += 26 * V.u(zq); continue; } home(Xq, Xq + w2, zq, Math.min(C1[0] - 3, zq + 34), {kind: k % 3 === 1 ? 'home' : 'shop', fl: k % 2 ? 1 : 2}); x += (w2 + 5) * V.u(zq); xq = x; }

  // ---- the ground, its paving, and the light that falls on it
  if (part !== 'front') {
    var gx = P(HL - 200, 0, C1[1])[0]; p.f([[Math.max(xl, gx), V.y(0.79)], P(HL, 0, C1[1] + 60), P(HL, 0, 420), [xl, V.y(1.09)]], dk ? '#27364D' : '#98C084');
    var X1 = V.x(Math.max(xl + 40 * S, W * (ph ? 0.4 : 0.418)), P(0, 0, 575)[1]), stone = ['#D3CABA', '#DED6C8', '#C7BDAC', '#B4A997'], main = ['#DBD3C4', '#E8E1D5', '#CEC4B4', '#ADA292'];
    var qz = [], qt = []; for (x = P(HR + 84, 0, 440)[0]; x <= W + 46; x += 12) { qz.push([x, bank(x) - 4.5 * S]); qt.unshift([x, Math.max(V.y(0.855), Math.min(V.y(1.05), bank(x) - 14 * S))]); }
    japan_setts(p, V, KZ(800), XR, XE(C2[0]), C2[0], C2[1], 15, stone, r); lanes.forEach(function (l) { japan_setts(p, V, KZ(680), l - 10, l + 10, C1[1], C2[0], 7, stone, r); });
    p.f(qz.concat(qt), K0(stone[0])); p.clip(qz.concat(qt), function () { japan_setts(p, V, K0, HR + 50, XE(C1[0]), 400, C1[0], 13, stone, r); });
    lanes.forEach(function (l) { var y = P(l, 0, 466)[1]; for (i = 0; i < 4; i++) y = Math.min(V.y(1.03), bank(P(l, 0, V.z(y))[0]) - 5 * S); if (V.z(y) < C1[0] - 4) japan_setts(p, V, KZ(540), l - 10, l + 10, V.z(y), C1[0], 7, stone, r); });
    japan_setts(p, V, KZ(577), X1, XE(C1[0]), C1[0], C1[1], 13, stone, r);
    // the footpaths: from the stone stairs past the tea house to the square, a bend from the end of the front street into it, and one from the other end of the bridge
    var e0 = P(aEnd - 6, 0, 427.5), wn = T.way[ph ? 2 : 3], ease = function (u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, bend = ph ? null : [[e0[0] + 3 * S, e0[1]], [e0[0] - 2 * S, e0[1]], [e0[0] - 8 * S, e0[1] + 0.4 * S], [e0[0] - 21 * S, e0[1] + 9 * S], [e0[0] - 26 * S, e0[1] + 28 * S], [e0[0] - 13 * S, (e0[1] + wn[1]) / 2 + 15 * S], [wn[0] - 4 * S, wn[1] - 1 * S]];
    var ways = function (m) { if (bend) japan_way(p, V, K0, bend, function (u) { return lerp(17, 5.2, ease(u / 0.27)); }, 0, 33, m); japan_way(p, V, K0, T.way, function (u) { return ph ? lerp(5.4, 4.2, u) : lerp(5.6, 10, ease((u - 0.86) / 0.14)); }, 0, 61, m); japan_way(p, V, K0, T.wayR, function (u) { return lerp(6, 8.4, u); }, 0, 87, m); };
    ways(1); japan_setts(p, V, K0, aEnd - 6, XL, FR[0], FR[1], 12, stone, r);
    [[FR[0], aEnd - 6, XL, 1], [C1[0], X1, HL, 1], [C1[0], HR + 90, XE(C1[0]), 1], [C2[0], HR, XE(C2[0]), 0.7]].forEach(function (q) { var c = [q[1]], j; lanes.forEach(function (l) { if (q[1] < l && q[2] > l) c.push(l - 10, l + 10); }); c.push(q[2]); for (j = 0; j < c.length; j += 2) { p.l([P(c[j], 0, q[0] - 1.4), P(c[j + 1], 0, q[0] - 1.4)], KZ(q[0])('#9C9384'), 1 * S * q[3]); p.l([P(c[j], 0, q[0]), P(c[j + 1], 0, q[0])], KZ(q[0])('#EFE9DE'), 1 * S * q[3]); } });
    // the landing at the bridge and the square beside it
    var zc = 410, pz, yl = by + (ph ? 8 : 24) * S; while (P(XL, 0, zc)[1] < Math.min(yl, bank(P(XL, 0, zc)[0]) - 7 * S) && zc > 300) zc -= 1; pz = [P(XL, 0, 446), P(XL, 0, zc)]; for (x = P(XL, 0, zc)[0] + 6; x < bx - 3 * S; x += 6) pz.push([x, Math.min(yl, bank(x) - 5.5 * S, lerp(bank(x) - 5.5 * S, by + 1.4 * S, Math.max(0, 1 - (bx - x) / (26 * S))))]); pz.push([bx + 2 * S, by + 1.2 * S]); for (x = bx + 8 * S; x < P(HR + 88, 0, 440)[0]; x += 8) pz.push([x, bank(x) - 4.5 * S]); pz.push(P(HR + 88, 0, 440), P(HR + 88, 0, 512), P(XR, 0, 512), P(XR, 0, 446));
    p.f(pz.map(function (q) { return [q[0], q[1] + 1.6 * S]; }), K0('#A79D8D')); p.f([P(XL - 1.8, 0, FR[0]), P(XL, 0, FR[0]), P(XL, 0, zc), P(XL - 1.8, 0, zc)], K0('#AFA697')); ways(2); p.clip(pz, function () { japan_setts(p, V, K0, XL, HR + 90, zc - 4, 513, 10, stone, r); });
    japan_setts(p, V, K0, XL, XR, FR[1], C1[0], 8.5, main, r); japan_setts(p, V, KZ(600), XL, XR, C1[0], C2[0], 8.5, main, r); japan_setts(p, V, KZ(860), XL, XR, C2[0], ZT, 9, main, r);
    // a line of broad flat slabs down the middle, a stone kerb and a channel of clear water on each side
    var sl = [], sj = []; for (z = 446; z < ZT; z += 9.5) { sj.push([P(xm - 6.5, 0, z), P(xm + 6.5, 0, z)]); } [[446, 520], [520, 680], [680, ZT]].forEach(function (q) { p.f([P(xm - 6.5, 0, q[0]), P(xm + 6.5, 0, q[0]), P(xm + 6.5, 0, q[1]), P(xm - 6.5, 0, q[1])], KZ(q[0])('#EDE8DE')); }); p.m(sj, KZ(560)('#B9AF9F'), 0.55 * S);
    [-1, 1].forEach(function (d) { (d < 0 ? [[FR[1] + 1, C1[0]], [C1[1], C2[0]], [C2[1], ZT]] : [[514, C1[0]], [C1[1], C2[0]], [C2[1], ZT]]).forEach(function (q) { var K = KZ(q[0]), e = d < 0 ? XL : XR, B = function (a, b, c) { p.f([P(e + d * a, 0, q[0]), P(e + d * b, 0, q[0]), P(e + d * b, 0, q[1]), P(e + d * a, 0, q[1])], K(c)); }; B(-1.4, 0.2, '#F0EBE1'); B(0.2, 2.6, '#6C6A70'); B(0.8, 2, dk ? '#7C96C8' : '#9CC3D4'); B(2.6, 5.2, '#C9C0B1'); }); });
    // channels along the feet of the rows
    [[C1[1], HR, XE(C1[1]), 0.6], [C2[1], HR, XE(C2[1]), 0.5], [C1[1], X1, HL, 0.6], [441, aEnd - 4, HL, 0.8]].forEach(function (q) { var K = KZ(q[0]), c = [], j, b = [q[1]]; lanes.forEach(function (l) { if (q[1] < l && q[2] > l && q[0] !== 441) b.push(l - 10, l + 10); }); b.push(q[2]); for (j = 0; j < b.length; j += 2) { p.f([P(b[j], 0, q[0] - 1.6), P(b[j + 1], 0, q[0] - 1.6), P(b[j + 1], 0, q[0] + 1.4), P(b[j], 0, q[0] + 1.4)], K('#77747A')); c.push([P(b[j], 0, q[0] - 2.4), P(b[j + 1], 0, q[0] - 2.4)]); } p.m(c, K('#EDE7DC'), q[3] * S); });
    casts.forEach(function (c) { p.f(c.map(function (q) { return P(q[0], 0, q[1]); }), dk ? 'rgba(6,6,26,0.24)' : 'rgba(44,44,84,0.17)'); });
    if (on > 0.2) pools.forEach(function (q) { var c = P(q[0], 0, q[1]), u = V.u(q[1]); if (c[0] < W + 30) p.glow(c[0], c[1], q[2] * u, '#FFB46A', q[3] * Math.min(1, on), 0.4); }); }

  // ---- what stands in the streets
  var well = function (X, z) { put(z, X, function () { var K = KZ(z), q = P(X, 0, z), u = V.u(z), M = function (a, c) { p.f(a.map(function (t) { return [q[0] + t[0] * u, q[1] - t[1] * u]; }), c); }; p.e(q[0] + 2 * u, q[1], 8.5 * u, 2 * u, dk ? 'rgba(6,6,26,0.3)' : 'rgba(40,40,70,0.22)'); M([[-5.5, 0], [5.5, 0], [5.5, 5], [-5.5, 5]], K('#B9B0A2')); M([[-6, 5], [6, 5], [4.8, 7.4], [-4.8, 7.4]], K('#DDD6CA')); M([[-4.4, 5.4], [4.4, 5.4], [3.7, 6.9], [-3.7, 6.9]], K('#3A3A48')); p.m([[[q[0] - 1.6 * u, q[1]], [q[0] - 1.6 * u, q[1] - 5 * u]], [[q[0] + 2 * u, q[1]], [q[0] + 2 * u, q[1] - 5 * u]], [[q[0] - 5.5 * u, q[1] - 2.6 * u], [q[0] + 5.5 * u, q[1] - 2.6 * u]]], K('#8F877A'), 0.4 * u);
      M([[-5.6, 5], [-4.6, 5], [-4.6, 15], [-5.6, 15]], K('#6B4836')); M([[4.6, 5], [5.6, 5], [5.6, 15], [4.6, 15]], K('#6B4836')); M([[-5.6, 13], [5.6, 13], [5.6, 14], [-5.6, 14]], K('#5A3C2E')); p.l([[q[0] + 1.4 * u, q[1] - 13 * u], [q[0] + 1.4 * u, q[1] - 9.6 * u]], K('#4A3A30'), 0.35 * u); M([[0, 7.6], [2.8, 7.6], [3.1, 10], [-0.3, 10]], K('#A87850')); M([[-8.4, 14.4], [8.4, 14.4], [5.8, 19], [-5.8, 19]], K('#59627A')); p.m([-6, -3.4, -0.8, 1.8, 4.4].map(function (t) { return [[q[0] + t * u * 1.2, q[1] - 14.6 * u], [q[0] + t * u * 0.86, q[1] - 18.8 * u]]; }), dk ? 'rgba(6,6,20,0.3)' : 'rgba(20,24,44,0.24)', 0.4 * u); p.l([[q[0] - 8.4 * u, q[1] - 14.4 * u], [q[0] + 8.4 * u, q[1] - 14.4 * u]], K('#2C3044'), 0.9 * u); p.l([[q[0] - 5.8 * u, q[1] - 19.2 * u], [q[0] + 5.8 * u, q[1] - 19.2 * u]], K('#2C3044'), 1.3 * u); }); };
  well(HR + 20, 462); tree(HR + 62, 486, 14, 'pink');
  // pots by the shop doors
  [[HL - 46, ZA - 4], [HL - 3, ZA - 4], [HL - 92, ZA - 4], [HR + 4, 510], [HR + 41, 510], [HR + 84, 511], [HR + 6, C1[1] - 1], [HL - 8, C1[1] - 1]].forEach(function (q, n) { put(q[1], q[0], function () { var c = P(q[0], 0, q[1]), u = V.u(q[1]), K = KZ(q[1]); p.e(c[0] + 0.6 * u, c[1], 2.2 * u, 0.5 * u, dk ? 'rgba(6,6,26,0.3)' : 'rgba(40,40,60,0.25)'); p.e(c[0], c[1] - 4 * u, 2.3 * u, 2.1 * u, K('#4E8152')); p.e(c[0] - 0.5 * u, c[1] - 4.6 * u, 1.4 * u, 1.1 * u, K(n % 3 === 1 ? '#F0A6BE' : '#7DB06A')); p.f([[c[0] - 1.6 * u, c[1] - 2.8 * u], [c[0] + 1.6 * u, c[1] - 2.8 * u], [c[0] + 1.1 * u, c[1]], [c[0] - 1.1 * u, c[1]]], K(n % 2 ? '#8A5A44' : '#5E6E88')); }); });
  lamp(HL - 74, FR[0] + 1); lamp(HL - 150, FR[0] + 1); lamp(XR + 5, 500); lamp(XR + 5, C1[1] + 10); lamp(XR + 4, 690); lamp(XR + 4, C2[1] + 8); lamp(XR + 4, 905); lamp(HL + 5, 700); lamp(HL + 5, C2[1] + 60);
  for (x = W * (ph ? 0.99 : 0.79), k = 0; x < W + 20; x += (ph ? 70 : 104) * S, k++) (function (x, k) { var y = bank(x) - 6 * S, z = V.z(y); if (k % 2) tree(V.x(x, y), z, k % 4 === 1 ? 15 : 12, k % 4 === 1 ? 'pine' : 'pink'); else lamp(V.x(x, y), z); })(x, k);
  [[HR + 118, C1[0] + 4], [HR + 250, C1[0] + 4], [HR + 420, C1[0] + 4], [HR + 610, C1[0] + 4], [HR + 800, C1[0] + 4]].forEach(function (q) { if (q[0] < XE(q[1]) && P(q[0], 0, q[1])[0] > xq + 14 * S) lamp(q[0], q[1]); });
  tree(aEnd - 8, FR[1] + 6, 15, 'pine'); tree(aEnd - 22, FR[1] - 8, 8, 'shrub'); tree(HL - 47, 548, 9, 'shrub'); tree(HL - 70, 552, 12, 'round'); tree(HL - 100, 540, 9, 'shrub'); tree(X1 + 26, 612, 8, 'shrub'); tree(X1 + 4, 600, 9, 'shrub'); tree(X1 - 10, 580, 8, 'shrub');
  folk(xm + 4, 452, {c: '#7A5A9A', o: '#F0D9A8', k: 'umb', d: -1}); folk(xm - 9, 622, {c: '#3E5E8C', o: '#E8E0D0', k: 'hat', d: 1}); folk(xm - 3, 630, {c: '#B8566A', o: '#F2E2C0', k: 'bun', d: 1}); folk(xm - 9, 752, {c: '#5C7A5A', o: '#E8E0D0', k: 'bun', d: -1}); folk(HR + 33, 456, {c: '#C46A4A', o: '#F4E6CC', k: 'bun', d: -1}); if (!ph) folk(V.x(W * 0.925, bank(W * 0.925) - 9 * S), V.z(bank(W * 0.925) - 9 * S), {c: '#4A6A94', o: '#F0E0C0', k: 'umb', d: 1});
  // a handcart of straw rice bales on the front street
  var cz = 424, cx0 = HL - 28; if (P(cx0 - 14, 0, cz)[0] > xl) { folk(cx0 + 16, cz, {c: '#46587A', o: '#D8C8A8', k: 'hat', d: 1}); put(cz + 0.5, cx0, function () { var q = P(cx0, 0, cz), u = V.u(cz), K = K0, M = function (x, y) { return [q[0] + x * u, q[1] - y * u]; }; p.e(q[0] + 2 * u, q[1], 10 * u, 1.2 * u, dk ? 'rgba(6,6,26,0.3)' : 'rgba(40,40,60,0.24)'); p.l([M(-9, 4.6), M(15, 5.6)], K('#7A5640'), 1 * u); [[-5.4, 7], [-0.4, 7], [4.4, 7.1], [-2.8, 10.4], [2, 10.4]].forEach(function (t) { var c = M(t[0], t[1]); p.e(c[0], c[1], 2.6 * u, 1.9 * u, K('#D8B872')); p.m([[[c[0] - 1 * u, c[1] - 1.7 * u], [c[0] - 1 * u, c[1] + 1.7 * u]], [[c[0] + 1 * u, c[1] - 1.7 * u], [c[0] + 1 * u, c[1] + 1.7 * u]]], K('#A88442'), 0.4 * u); }); var c = M(-1, 3.4); p.e(c[0], c[1], 3.5 * u, 3.5 * u, K('#4A352B')); p.e(c[0], c[1], 2.7 * u, 2.7 * u, K('#CFC5B4')); p.m([0, 1, 2, 3].map(function (i) { var t = i * 0.785; return [[c[0] - Math.cos(t) * 2.8 * u, c[1] - Math.sin(t) * 2.8 * u], [c[0] + Math.cos(t) * 2.8 * u, c[1] + Math.sin(t) * 2.8 * u]]; }), K('#5E4234'), 0.5 * u); p.e(c[0], c[1], 0.8 * u, 0.8 * u, K('#4A352B')); }); }
  // the little red gate at the edge of the wood, with two steps up
  var tgx = X1 + 12; put(604, tgx, function () { var z = 604, K = KZ(z), u = V.u(z), q = P(tgx, 0, z), R = function (a, b, c, d, col) { p.f([[q[0] + a * u, q[1] - b * u], [q[0] + c * u, q[1] - b * u], [q[0] + c * u, q[1] - d * u], [q[0] + a * u, q[1] - d * u]], col); }; R(-8, 0, 8, 2, K('#A79F92')); R(-8, 2, 8, 3.4, K('#DDD6CA')); R(-6.6, 3.4, 6.6, 5.2, K('#A79F92')); R(-6.6, 5.2, 6.6, 6.4, K('#D3CBBD')); R(-6.4, 3.4, -4.8, 21, K('#D9442D')); R(4.8, 3.4, 6.4, 21, K('#C23A26')); R(-7.8, 15.4, 7.8, 17.2, K('#D9442D')); p.f([[-10, 21.4], [10, 21.4], [11, 25], [0, 23.8], [-11, 25]].map(function (t) { return [q[0] + t[0] * u, q[1] - t[1] * u]; }), K('#3A3034')); R(-9.4, 19.6, 9.4, 21.6, K('#D9442D')); });
  // the castle at the head of the street: a white wall and gate, then the keep on its stone base
  put(996, 0, function () { var z = 996, K = japan_tone(dk, 0.2), u = V.u(z), R = function (a, b, c, d, col, zz) { p.f([P(a, b, zz || z), P(c, b, zz || z), P(c, d, zz || z), P(a, d, zz || z)], col); }, xc = xm, tr = [[34, 22, 24, 17], [25, 16, 48, 14], [16, 11, 69, 13]], i;
    [[-58, 15], [54, 16], [-44, 12]].forEach(function (q) { var c = P(xc + q[0], 0, 1040); japan_street(p, K, c[0], c[1], q[1] * u, 'pine', dk); });
    p.f([P(xc - 46, 0, 1010), P(xc + 46, 0, 1010), P(xc + 38, 24, 1018), P(xc - 38, 24, 1018)], K('#B4AA9A')); p.f([P(xc + 46, 0, 1010), P(xc + 46, 0, 1090), P(xc + 38, 24, 1082), P(xc + 38, 24, 1018)], K('#B4AA9A', 0.3)); var sm = []; for (i = 1; i < 5; i++) sm.push([P(xc - 46 + i * 1.6, i * 4.8, 1010 + i * 1.6), P(xc + 46 - i * 1.6, i * 4.8, 1010 + i * 1.6)]); for (i = 0; i < 26; i++) { var rw = i % 5, a = xc - 40 + ((i * 17.3) % 78); sm.push([P(a, rw * 4.8, 1010 + rw * 1.6), P(a, rw * 4.8 + 4.8, 1011 + rw * 1.6)]); } p.m(sm, K('#8F8676'), 0.5 * u);
    tr.forEach(function (t, n) { var zc = 1050, x0 = xc - t[0], x1 = xc + t[0], z0 = zc - t[1], z1 = zc + t[1], F = function (a, b, c, d, col) { p.f([P(a, b, z0), P(c, b, z0), P(c, d, z0), P(a, d, z0)], col); }; p.f([P(x1, t[2], z0), P(x1, t[2], z1), P(x1, t[2] + t[3], z1), P(x1, t[2] + t[3], z0)], K('#F6F2EA', 0.26)); F(x0, t[2], x1, t[2] + t[3], K('#F8F4EC')); var nw = n === 2 ? 3 : 4; for (i = 0; i < nw; i++) { var c = lerp(x0, x1, (i + 0.5) / nw), l = on > 0.3 + i * 0.12; F(c - 2, t[2] + t[3] * 0.32, c + 2, t[2] + t[3] * 0.74, l ? '#FFCB7C' : K('#3A3640')); } F(x0, t[2] + t[3] * 0.8, x1, t[2] + t[3], dk ? 'rgba(6,6,26,0.25)' : 'rgba(40,40,70,0.2)');
      japan_top(p, V, K, {x0: x0, x1: x1, z0: z0, z1: z1, h: t[2] + t[3], rise: n === 2 ? 13 : 11, ridge: 'x', hip: true, roof: '#4E5B74', wall: '#F6F2EA', o: 7, dt: 1, thick: 1.4}, dk);
      if (n < 2) { var g = P(xc, t[2] + t[3], z0 - 7); p.f([[g[0] - 9 * u, g[1] - 0.8 * u], [g[0], g[1] - 9.5 * u], [g[0] + 9 * u, g[1] - 0.8 * u]], K('#F6F2EA')); p.l([[g[0] - 10.6 * u, g[1]], [g[0], g[1] - 10 * u], [g[0] + 10.6 * u, g[1]]], K('#2C3044'), 1.7 * u); } else [-1, 1].forEach(function (s) { var g = P(xc + s * 8, t[2] + t[3] + 15, zc); p.e(g[0], g[1], 1.4 * u, 2.4 * u, K('#E2B04A')); }); });
    R(xc - 62, 0, xc + 62, 10, K('#F4EEE2')); R(xc - 62, 0, xc + 62, 3, K('#A9A093')); p.f([P(xc - 64, 9.6, z - 3), P(xc + 64, 9.6, z - 3), P(xc + 63, 13, z + 1), P(xc - 63, 13, z + 1)], K('#535C74')); p.l([P(xc - 64, 9.6, z - 3), P(xc + 64, 9.6, z - 3)], K('#2C3044'), 0.8 * u);
    R(xc - 14, 0, xc + 14, 19, K('#F4EEE2')); R(xc - 10, 0, xc + 10, 12, K('#5E4032')); R(xc - 8.6, 0, xc + 8.6, 11, on > 0.4 ? '#E9A556' : K('#3A2A26')); p.f([P(xc - 19, 18, z - 5), P(xc + 19, 18, z - 5), P(xc + 14, 26, z + 2), P(xc - 14, 26, z + 2)], K('#4E5B74')); p.l([P(xc - 19, 18, z - 5), P(xc + 19, 18, z - 5)], K('#2C3044'), 1.2 * u); p.l([P(xc - 14, 26.4, z + 2), P(xc + 14, 26.4, z + 2)], K('#2C3044'), 1.8 * u); });
  // the tea house by the water, its bench and red umbrella, and a tree
  var ty = T.tea[1] + 10 * S, tz = V.z(ty), tu = V.u(tz), tx = V.x(T.tea[0] - 60 * S, ty), tw2 = 76 * S / tu, q8 = [T.tea[0] - 76 * S, ty + 2 * S];
  if (on > 0.2 && part !== 'front') p.glow(T.tea[0] - 22 * S, ty + 3 * S, 74 * S, '#FFB46A', 0.5, 0.34);
  if (!ph) tree(V.x(T.tea[0] + 30 * S, ty - 16 * S), V.z(ty - 16 * S), 12, 'round');
  put(tz, 0, function () { japan_home(p, V, K0, {x0: tx, x1: tx + tw2, z0: tz, z1: tz + 36, g: 17.5, h: 17.5, wood: '#6B4836', wall: '#EFE5D3', up: '#EFE5D3', roof: '#56607A', cloth: '#2F4C7C', kind: 'tea', face: 's', hip: true, ridge: 'x', rise: 15, o: 5, seed: 5, lamps: lamps}, on ? Math.max(on, 1) : 0, dk); });
  put(tz - 2, 1, function () { var u = S, M = function (a) { return a.map(function (t) { return [q8[0] + t[0] * u, q8[1] - t[1] * u]; }); }; p.e(q8[0] + 6 * u, q8[1], 14 * u, 2.4 * u, dk ? 'rgba(6,6,26,0.3)' : 'rgba(40,40,80,0.2)'); p.f(M([[-7, 0], [-6, 0], [-6, 3], [-7, 3]]), K0('#3A2A24')); p.f(M([[6, 0], [7, 0], [7, 3], [6, 3]]), K0('#3A2A24')); p.f(M([[-8, 4], [8, 4], [10, 6], [-6, 6]]), K0('#E04A34')); p.f(M([[-8, 4], [8, 4], [8, 2.6], [-8, 2.6]]), K0('#A8301E')); p.l(M([[2, 4], [3, 27]]), K0('#4A3A30'), 0.9 * u);
    var a = [], i; for (i = 0; i <= 10; i++) { var t = i / 10; a.push([-12 + 30 * t, 21 + Math.sin(Math.PI * t) * 7]); } for (i = 9; i > 0; i--) { t = i / 10; a.push([-12 + 30 * t, 21 + Math.sin(Math.PI * t) * 1.4]); } p.f(M(a), K0('#E04A34')); p.f(M([[3, 28], [10, 26.6], [18, 21], [10.5, 22.2], [5, 22.6]]), K0('#C03A28')); p.m([M([[3, 28], [-5, 22]]), M([[3, 28], [1, 22.4]]), M([[3, 28], [7, 22.4]])], K0('#F0A08A'), 0.4 * u); });

  items.sort(function (a, b) { return b.z - a.z || b.a - a.a || a.n - b.n; }); var cut = T.kp[1] + 2, mid = part === 'all';
  items.forEach(function (o) { var back = o.y <= cut; if (mid && !back) { p.end(); T.koi(); mid = false; } if (part === 'all' || (part === 'back') === back) o.f(); }); p.end(); }

// Japan
var japan_C = {
  L: {glow: 'rgba(255,246,242,0.35)', range: '#AFC6E2', haze: 'rgba(250,244,248,0.45)', fuji: '#7C99C6', fshade: '#6884B4', snow: '#FBFDFF', sshade: '#BCCCE8', gully: 'rgba(60,86,140,0.28)', mist: 'rgba(255,250,252,0.5)',
    hill1: '#97B9AE', hill2: '#76A08C', ground: '#9CC584', forest: '#4F8A5C', wall: '#F7F0E2', roof: '#4C5670', water: '#9ECDE2', pink: '#F5B3C6', red: '#DA4630', dark: '#4A3430', shine: 'rgba(255,255,255,0.8)', gold: '#E6B23A',
    grass: '#A6CF82', shrub: '#5D9658', trunk: '#6E4838', bloom: '#F6B0C5', bhi: '#FBCBDA', stone: '#CFC8BC', torii: '#E2482E', ink: '#3A3034', step: 'rgba(110,96,84,0.45)', blade: '#7DB060', star: 'rgba(255,255,255,0)',
    b0: '#E38DAB', b1: '#F4AFC4', b2: '#FACDDA', b3: '#FFECF1', shadow: 'rgba(34,66,40,0.24)', f0: '#3C7150', f1: '#4A855A', f2: '#64A06C', f3: '#80B57C', g0: '#B9DC90', g1: '#92C173', u0: '#437A4B', u1: '#5E9A56', u2: '#86BA6A', trunkL: '#84594A', s0: '#A29A8F', s1: '#CFC8BC', s2: '#ECE7DD', tD: '#B0321F', tL: '#F4775A', az: '#E9709C', bank: '#7FA765', bankD: '#86785E', w0: '#B4DAE8', w1: '#86BFDB', fl: ['#F7B4C8', '#FFD3E0', '#F29CB8'], fc: '#D0507A', lf: '#93B765', path: '#DCCFB4', pathE: '#BBAE8E'},
  D: {glow: 'rgba(170,160,240,0.3)', range: '#3A3D72', haze: 'rgba(120,100,170,0.35)', fuji: '#3A4278', fshade: '#2F3566', snow: '#CDD3F0', sshade: '#9EA6D4', gully: 'rgba(14,16,48,0.35)', mist: 'rgba(150,130,210,0.11)',
    hill1: '#2C3462', hill2: '#232A52', ground: '#28384E', forest: '#1A283A', wall: '#7E7FA2', roof: '#1C2036', water: '#2A3468', pink: '#C98AB0', red: '#A8343C', dark: '#16142A', shine: 'rgba(200,210,255,0.3)', gold: '#D9A848',
    grass: '#2B4152', shrub: '#1C3040', trunk: '#2A1E2C', bloom: '#B97CA4', bhi: '#CC94B8', stone: '#5C5C7E', torii: '#B4383A', ink: '#120E1E', step: 'rgba(10,8,30,0.45)', blade: '#3A5866', star: 'rgba(255,246,226,0.85)',
    b0: '#7F5079', b1: '#AC749D', b2: '#C994B8', b3: '#E6BFD8', shadow: 'rgba(4,6,20,0.36)', f0: '#121D2D', f1: '#1B2B3C', f2: '#27394C', f3: '#31485A', g0: '#334B5B', g1: '#223446', u0: '#15263A', u1: '#203948', u2: '#2F4E5B', trunkL: '#40303D', s0: '#444462', s1: '#606082', s2: '#8080A2', tD: '#7C2530', tL: '#D2574C', az: '#A65A88', bank: '#20303F', bankD: '#1C2434', w0: '#3A4680', w1: '#232C60', fl: ['#D896BA', '#E8B0CC', '#C47EA8'], fc: '#8A3A60', lf: '#5A6A40', path: '#6C6A84', pathE: '#4C4A66'}
};
SCENES.japan = function (W, H, dk, rnd) {
  var ph = H > W, far = Lay(0.7), bg = Lay(0.5), mid = Lay(0), near = Lay(0), C = japan_C[dk ? 'D' : 'L'], i, j, k, x, y;
  var S = ph ? Math.min(1, W / 390) * 0.78 : Math.max(0.6, Math.min(1.15, H / 800));
  var sky = dk ? 'linear-gradient(180deg,#141A3A 0%,#2A2D5A 45%,#5A4570 78%,#3A3560 100%)' : 'linear-gradient(180deg,#BFDDF2 0%,#EAF3F8 46%,#FBE6EA 76%,#F6DCE2 100%)';
  var moon = [W * (ph ? 0.83 : 0.87), H * (ph ? 0.085 : 0.19), (ph ? 20 : 34) * (ph ? 1 : S)], sr = SR(4711); // above the mountain, never in front of it
  // far: a soft glow, the far ranges and the haze
  if (dk && !ANIM) q_glow(far, moon[0], moon[1], H * (ph ? 0.3 : 0.5), '#A49AF0', 0.4); // running, it rises with the Moon
  var rg = ridge(W, H * (ph ? 0.5 : 0.48), [[H * 0.05, 140, 0.4], [H * 0.02, 50, 1.9]], 8, true);
  add(far, 'b', below(rg, H + 40), C.range);
  q_p(far, rect(-50, H * 0.46, W + 100, H * 0.16), q_lin(far, 0, H * 0.46, 0, H * 0.62, [[0, dk ? '#8C82D2' : '#FFF8F0', 0], [0.6, dk ? '#8C82D2' : '#FFF8F0', dk ? 0.26 : 0.7], [1, dk ? '#8C82D2' : '#FFF8F0', 0]]));
  // Mount Fuji
  var fx = W * (ph ? 0.6 : 0.6), ftop = H * (ph ? 0.15 : 0.1), bw = ph ? W * 1.0 : Math.min(W * 0.56, H * 0.92), hf = H * (ph ? 0.5 : 0.6), FU = [];
  for (i = 0; i <= 120; i++) { var u = -1.25 + i / 120 * 2.5, au = Math.abs(u), v = Math.max(0, (au - 0.06) / 0.94), yy = au < 0.06 ? ftop + hf * 0.006 * Math.sin(u * 160) : ftop + hf * (1 - Math.pow(Math.max(0, 1 - v), 1.9));
    if (au > 1) yy = ftop + hf + (au - 1) * hf * 0.1; FU.push([fx + u * bw, yy]); }
  var fbase = H * 0.8;
  add(bg, 'a', japan_pg(FU.concat([[FU[FU.length - 1][0], fbase], [FU[0][0], fbase]])), C.fuji);
  var sh = [[fx + bw * 0.02, ftop + hf * 0.01]]; for (i = 61; i <= 120; i++) sh.push(FU[i]); sh.push([FU[120][0], fbase], [fx + bw * 0.42, fbase]);
  for (i = 10; i >= 0; i--) { var t = i / 10; sh.push([fx + bw * (0.02 + 0.4 * Math.pow(t, 1.3)) + Math.sin(t * 9) * bw * 0.01, ftop + hf * 0.01 + (fbase - ftop) * t]); }
  add(bg, 'b', japan_pg(sh), C.fshade);
  var ys = ftop + hf * 0.3, xl = japan_xAt(FU.slice(0, 61), ys), xr = japan_xAt(FU.slice(60), ys), xa = xl - bw * 0.07, xb = xr + bw * 0.07, top = [], bot = [];
  FU.forEach(function (p) { if (p[0] >= xa && p[0] <= xb) top.push(p); });
  // the snow line: long and short tongues of snow in the gullies, at uneven distances
  var tg = [], NT = ph ? 90 : 150; for (i = 0; i < 17; i++) tg.push([(i + 0.25 + hash(i * 3.7 + 1) * 0.6) / 17, 0.03 + Math.pow(hash(i * 5.3 + 2), 1.8) * 0.2, 0.022 + hash(i * 2.9) * 0.03]);
  for (i = NT; i >= 0; i--) { x = xa + (xb - xa) * i / NT; var oy = japan_yAt(FU, x), taper = Math.min(1, Math.min(x - xa, xb - x) / (bw * 0.12)), un = i / NT, fing = 0.012 + 0.006 * Math.sin(un * 90); tg.forEach(function (g) { fing = Math.max(fing, g[1] * Math.pow(Math.max(0, 1 - Math.pow((un - g[0]) / g[2], 2)), 1.8)); });
    bot.push([x, Math.max(oy + 1, ys + hf * 0.02 * Math.sin(un * 7)) + hf * fing * taper]); }
  var snowPts = top.concat(bot), snow = japan_pg(snowPts), fujiP = japan_pg(FU.concat([[FU[FU.length - 1][0], fbase], [FU[0][0], fbase]]));
  q_flat(bg); var snowBot = function (xx) { return japan_yAt(bot.slice().reverse(), xx); };
  q_clip(bg, fujiP, function () { q_p(bg, rect(fx - bw * 1.3, ftop, bw * 2.6, fbase - ftop), q_lin(bg, 0, ftop + hf * 0.3, 0, ftop + hf, dk ? [[0, '#141A48', 0.34], [0.6, '#4A4C8C', 0.1], [1, '#6A64A8', 0.4]] : [[0, '#45639C', 0.34], [0.6, '#A9BFE0', 0.08], [1, '#D5E1F1', 0.55]]));
    // ribs and gullies fanning out below the snow, lit on the left
    var g0 = '', g1 = ''; for (i = 0; i < 26; i++) { var q = -1 + (i + sr() * 0.8) / 13, x0 = fx + q * bw * 0.4, y0 = Math.max(snowBot(x0) - 4, japan_yAt(FU, x0) + 6), l = hf * (0.1 + sr() * 0.26), x1 = x0 + q * bw * 0.2 * (l / hf / 0.24), w = bw * (0.006 + sr() * 0.011), y1 = y0 + l, md = [(x0 + x1) / 2 - q * bw * 0.012, (y0 + y1) / 2]; g0 += 'M' + PT(x0 + w * 0.7, y0) + 'Q' + PT(md[0] - w * 0.7, md[1] - l * 0.06) + ' ' + PT(x1, y1) + 'Q' + PT(md[0] + w, md[1]) + ' ' + PT(x0 + w * 0.7, y0) + 'Z '; if (i % 3) g1 += 'M' + PT(x0 + w * 0.7, y0) + 'Q' + PT(md[0] + w, md[1]) + ' ' + PT(x1, y1) + 'Q' + PT(md[0] + w * 2.4, md[1] - l * 0.1) + ' ' + PT(x0 + w * 0.7, y0) + 'Z '; }
    q_p(bg, g0, dk ? '#1C2252' : '#4F6CA4', 'opacity="0.42"'); q_p(bg, g1, dk ? '#6A70B0' : '#B4C8E6', 'opacity="0.32"'); });
  q_p(bg, snow, C.snow); q_clip(bg, snow, function () { var e = [[fx + bw * 0.035, ftop - 4]], z = ''; for (i = 1; i <= 7; i++) e.push([fx + bw * (0.035 + i * 0.022 + (i % 2 ? 0.03 : -0.012) + hash(i * 1.9) * 0.02), ftop + hf * i * 0.075]); q_p(bg, q_smooth(e) + 'L' + PT(xb + 20, ftop + hf * 0.6) + 'L' + PT(xb + 20, ftop - 4) + 'Z', C.sshade);
    for (i = 0; i < 15; i++) { var q = -0.98 + i * 0.14 + sr() * 0.07, y0 = ftop + hf * (0.03 + Math.pow(Math.abs(q), 1.4) * 0.16 + sr() * 0.06), x0 = fx + q * bw * 0.13 + bw * 0.01, l = hf * (0.12 + sr() * 0.2), x1 = x0 + q * bw * 0.3 * l / hf / 0.3, w = bw * (0.008 + sr() * 0.012); z += 'M' + PT(x0, y0) + 'Q' + PT((x0 + x1) / 2 - w * 0.5 - q * bw * 0.01, (y0 + y0 + l) / 2) + ' ' + PT(x1, y0 + l) + 'Q' + PT((x0 + x1) / 2 + w * 0.6 - q * bw * 0.01, (y0 + y0 + l) / 2) + ' ' + PT(x0, y0) + 'Z '; }
    q_p(bg, z, dk ? '#8A94C8' : '#A9BEE0', 'opacity="0.6"'); });
  // morning mist round its foot: long flat banks with soft tops
  [[0.3, 0.455, 0.2], [0.64, 0.468, 0.25], [0.93, 0.44, 0.15], [0.47, 0.5, 0.28], [0.07, 0.487, 0.17], [0.8, 0.512, 0.2]].forEach(function (q, n) { var mx = W * q[0], my = H * q[1] + (ph ? H * 0.02 : 0), mw = W * q[2], mh = H * (0.012 + hash(n * 3.1) * 0.008), p = [[mx - mw, my]]; for (i = 1; i < 9; i++) p.push([mx - mw + mw * 2 * (i + (hash(n * 7 + i) - 0.5) * 0.5) / 9, my - mh * Math.sin(Math.PI * i / 9) * (0.5 + hash(n * 11 + i) * 1.1)]); p.push([mx + mw, my]); p.push([mx + mw * 0.4, my + mh * 0.5], [mx - mw * 0.5, my + mh * 0.45]); q_p(bg, q_smooth(p, true), q_lin(bg, 0, my - mh * 1.4, 0, my + mh * 0.5, dk ? [[0, '#A79BE0', 0.3], [1, '#A79BE0', 0.04]] : [[0, '#FFFDFE', 0.86], [1, '#FFFDFE', 0.12]])); });
  var fh1 = ridge(W, H * (ph ? 0.53 : 0.52), [[H * 0.025, 110, 1.2], [H * 0.012, 37, 0.3]], 6, false), fh2 = [];
  q_p(bg, below(fh1, H + 40), q_lin(bg, 0, H * 0.48, 0, H * 0.6, dk ? [[0, '#343D70'], [1, C.hill1]] : [[0, '#A9C8BC'], [1, '#8DB3A4']]));
  for (x = -60; x <= W + 60; x += ph ? 9 : 12) { var bump = (ph ? 6 : 9) * (0.5 + 0.7 * Math.abs(Math.sin(x * 0.13 + 1.7)) + 0.3 * hash(x * 1.3)); fh2.push([x, H * (ph ? 0.575 : 0.565) + Math.sin(x / 140 + 2.1) * H * 0.015 - bump]); }
  q_p(bg, below(fh2, H + 40), C.hill2);
  if (dk) { var stars = ''; spread(0, 0, W, H * 0.46, 44, 40, rnd, 1).forEach(function (c) { if (c.q < 0.45 && Math.hypot(c.x - moon[0], c.y - moon[1]) > moon[2] * 2.4 && c.y < japan_yAt(FU, c.x) - 6) stars += seg(c.x, c.y, c.x + 0.1, c.y); }); q_k(bg, stars, C.star, 1.5, 'opacity="0.8"'); stars = ''; for (i = 0; i < 16; i++) { x = W * sr(); y = H * 0.4 * sr(); if (Math.hypot(x - moon[0], y - moon[1]) > moon[2] * 3 && y < japan_yAt(FU, x) - 8) stars += seg(x, y, x + 0.1, y); } q_k(bg, stars, '#FFF8E8', 2.5); }
  if (dk && !ANIM) q_moon(bg, moon[0], moon[1], moon[2], {f: '#FFF6DC', s: '#F0DBA8'});
  var horizon = fh2.map(function (p) { return [p[0], p[1]]; });

  // mid: the pagoda hill, the town and the river
  var forest = '', wall = '', roofs = '', red = '', dark = '', gold = '';
  var px = W * (ph ? 0.2 : 0.165), pyb = H * (ph ? 0.66 : 0.645), ps = ph ? H * 0.32 / 245 : H * 0.44 / 245;
  var HL = [], hx1 = W * (ph ? 0.55 : 0.5);
  for (x = -60; x <= hx1; x += ph ? 7 : 10) { var tt = Math.max(0, Math.min(1, x / hx1)), base = H * ((ph ? 0.42 : 0.36) + (ph ? 0.2 : 0.25) * tt * tt * (3 - 2 * tt)), bb = (ph ? 7 : 11) * (0.5 + 0.7 * Math.abs(Math.sin(x * 0.11 + 0.4))) * (1 - tt * 0.5); HL.push([x, base - bb]); }
  HL.push([hx1 + 30, H * (ph ? 0.64 : 0.62)]);
  forest += japan_pg(HL.concat([[hx1 + 30, H * (ph ? 0.7 : 0.68)], [-60, H * (ph ? 0.8 : 0.78)]]));
  var G = Lay(0), gy0 = H * (ph ? 0.58 : 0.575), sugi = [], footY = function (x) { return lerp(H * (ph ? 0.8 : 0.78), H * (ph ? 0.7 : 0.68), (x + 60) / (hx1 + 90)); }, topY = function (x) { return x > hx1 - 6 ? lerp(H * (ph ? 0.64 : 0.62), footY(x), Math.min(1, (x - hx1 + 6) / 40)) : japan_yAt(HL, x); };
  q_p(G, rect(-40, gy0, W + 80, H), q_lin(G, 0, gy0, 0, H, dk ? [[0, '#25344C'], [0.5, C.ground], [1, '#2C4050']] : [[0, '#94BC84'], [0.5, C.ground], [1, '#A6CE88']]));
  // cedars stand up out of the forest along the crest, in twos and threes
  (ph ? [[0.02, 1], [0.075, 0.72], [0.135, 0.9], [0.375, 0.84], [0.42, 0.62], [0.5, 0.7]] : [[0.012, 0.86], [0.034, 1.12], [0.058, 0.7], [0.094, 0.98], [0.114, 0.68], [0.283, 1.04], [0.303, 0.72], [0.33, 0.82], [0.363, 0.98], [0.378, 0.62], [0.42, 0.66]]).forEach(function (q, n) { var cx = W * q[0], cy = topY(cx) + 9 * S, ch = (ph ? 40 : 58) * q[1]; sugi.push([cx, cy, ch]); japan_sugi(G, cx, cy, ch, sr, {f1: C.f1, f2: C.f2}); forest += japan_pg([[cx - ch * 0.2, cy], [cx, cy - ch], [cx + ch * 0.2, cy]]); });
  // the forest: rows of rounded crowns down the slope, each lit from the left
  var hp = HL.slice(0, -1).concat([[hx1 + 12, H * (ph ? 0.655 : 0.64)], [hx1 + 36, H * (ph ? 0.7 : 0.68)]]); q_p(G, japan_pg(hp.concat([[-60, H * (ph ? 0.8 : 0.78)]])), q_lin(G, 0, H * 0.36, 0, H * 0.72, [[0, C.f1], [1, C.f0]]));
  var big = ANIM ? 1 : 1.3; for (j = 0; j < (ANIM ? 9 : 7); j++) { var c1 = '', c2 = '', c3 = ''; for (x = -30 + (j % 2) * 9 * S; x < hx1 + 30; x += (17 + sr() * 13) * S * big) { var ty = topY(x), fy = footY(x), cy2 = ty + 3 * S + j * (ph ? 15 : 19) * S * big * (0.9 + sr() * 0.3), cr = (8 + sr() * 6) * S * (0.8 + j * 0.05) * big; if (cy2 + cr > fy - 1 * S) continue; c1 += circ(x + cr * 0.12, cy2 + cr * 0.12, cr); c2 += ell(x - cr * 0.12, cy2 - cr * 0.16, cr * 0.82, cr * 0.76); c3 += ell(x - cr * 0.34, cy2 - cr * 0.42, cr * 0.4, cr * 0.3); } q_p(G, c1, j ? C.f0 : mix(C.f1, C.f0, 0.6)); q_p(G, c2, C.f1); q_p(G, c3, j % 3 === 1 ? C.f3 : C.f2, 'opacity="0.35"'); }
  for (k = 0; k < 5; k++) { var ex = hx1 - 8 * S + k * 10 * S, ey = topY(ex) + 8 * S, er2 = (12 - k * 1.4) * S; q_p(G, q_blob(ex, ey, er2, er2, sr, 8), C.f0); q_p(G, q_blob(ex - er2 * 0.16, ey - er2 * 0.2, er2 * 0.74, er2 * 0.68, sr, 7), C.f1); }
  // brush along the foot of the hill, where it meets the fields
  for (x = W * (ph ? 0.3 : 0.22); x < hx1 + 34; x += (13 + sr() * 12) * S) { var r0 = (6 + sr() * 5) * S, fy = footY(x); q_p(G, ell(x + r0 * 0.6, fy + 2 * S, r0 * 1.7, r0 * 0.3), C.shadow); q_p(G, q_blob(x, fy - r0 * 0.5, r0 * 1.2, r0 * 0.75, sr, 7), C.f0); q_p(G, q_blob(x - r0 * 0.2, fy - r0 * 0.75, r0 * 0.85, r0 * 0.46, sr, 6), C.f2); }
  // the sky ends at this line (the crest with its cedars): the Moon and the clouds stay above it
  horizon = []; for (x = -60; x <= W + 60; x += 4) { var hy = japan_yAt(fh2, x); if (x <= hx1) hy = Math.min(hy, japan_yAt(HL, x) - 5 * S); sugi.forEach(function (q) { var dx = Math.abs(x - q[0]) / (q[2] * 0.21); if (dx < 1) hy = Math.min(hy, q[1] - q[2] * (1 - dx) - 1); }); horizon.push([x, hy]); }
  var hillT = [];
  [[-0.02, 0.47, 0.06], [0.07, 0.5, 0.05], [0.24, 0.52, 0.035], [0.3, 0.56, 0.05], [0.4, 0.6, 0.045]].forEach(function (q, n) { var hx = W * q[0] * (ph ? 1.4 : 1), hy2 = H * q[1] + (ph ? H * 0.03 : 0), hr = W * q[2] * (ph ? 1.5 : 1), h2 = H * q[2] * 0.72; japan_sakura(G, hx - hr * 0.08, hy2 + h2 * 1.5, hx, hy2, hr, h2, sr, Object.assign({}, C, {shadow: 'none'}), true);
    var ft = hy2 + h2 * 1.5, fc1 = '', fc2 = '', fc3 = ''; if (ft < footY(hx) - 14 * S) { for (k = 0; k < 4; k++) { var fcr = (9 + hash(n * 3.3 + k * 1.7) * 4) * S, fcx = hx - hr * 0.08 + (k - 1.5) * 12 * S, fcy = ft + (2 + hash(n + k * 2.9) * 4) * S; fc1 += circ(fcx + fcr * 0.12, fcy + fcr * 0.12, fcr); fc2 += ell(fcx - fcr * 0.12, fcy - fcr * 0.16, fcr * 0.82, fcr * 0.76); fc3 += ell(fcx - fcr * 0.34, fcy - fcr * 0.42, fcr * 0.4, fcr * 0.3); } q_p(G, fc1, C.f0); q_p(G, fc2, C.f1); q_p(G, fc3, C.f2, 'opacity="0.35"'); }
    hillT.push([hx, hy2, hr * 1.1, h2]); });
  var midOcc = forest + hillT.map(function (q) { return ell(q[0], q[1], q[2], q[3]); }).join('');
  var y0 = pyb, pagoda = {x: px, s: ps, roofs: []};
  if (ANIM) y0 -= (6 + 27 + 4 * 21 + 5 * 23.6) * ps;
  else { dark += rect(px - 42 * ps, y0 - 6 * ps, 84 * ps, 6 * ps);
  y0 -= 6 * ps;
  for (i = 0; i < 5; i++) {
    var w = (62 - i * 7.4) * ps, bh = (i ? 21 : 27) * ps, rw = w + (i ? 46 : 52) * ps;
    red += rect(px - w / 2, y0 - bh, w, bh);
    wall += rect(px - w / 2 + 3.4 * ps, y0 - bh + 4 * ps, w * 0.27, bh - 8.4 * ps) + rect(px + w / 2 - 3.4 * ps - w * 0.27, y0 - bh + 4 * ps, w * 0.27, bh - 8.4 * ps);
    dark += rect(px - w * 0.12, y0 - bh + 3 * ps, w * 0.24, bh - 3 * ps);
    for (k = -1; k <= 1; k += 2) dark += rect(px + k * w * 0.3 - 0.7 * ps, y0 - bh + 4 * ps, 1.4 * ps, bh - 8.4 * ps);
    if (i) { dark += rect(px - w / 2 - 4 * ps, y0 - 3 * ps, w + 8 * ps, 1.6 * ps); for (k = 0; k <= 8; k++) dark += rect(px - w / 2 - 4 * ps + k * (w + 8 * ps) / 8 - 0.6 * ps, y0 - 3 * ps, 1.2 * ps, 3 * ps); }
    y0 -= bh;
    dark += rect(px - w / 2 - 5 * ps, y0 - 4.6 * ps, w + 10 * ps, 4.6 * ps);
    y0 -= 4.6 * ps;
    roofs += japan_pgRoof(px, y0, w + 10 * ps, rw, ps); pagoda.roofs.push([px - rw / 2 - 3 * ps, y0 - 11 * ps, px + rw / 2 + 3 * ps, y0 - 11 * ps]);
    y0 -= 19 * ps;
  }
  roofs += rect(px - 7 * ps, y0 - 2 * ps, 14 * ps, 6 * ps);
  gold += seg(px, y0 - 1, px, y0 - 54 * ps); for (k = 0; k < 9; k++) gold += seg(px - (6.4 - k * 0.32) * ps, y0 - (8 + k * 4.4) * ps, px + (6.4 - k * 0.32) * ps, y0 - (8 + k * 4.4) * ps);
  gold += seg(px - 5 * ps, y0 - 50 * ps, px + 5 * ps, y0 - 50 * ps) + 'M' + PT(px, y0 - 63 * ps) + ' Q' + PT(px + 4 * ps, y0 - 58 * ps) + ' ' + PT(px, y0 - 55 * ps) + ' Q' + PT(px - 4 * ps, y0 - 58 * ps) + ' ' + PT(px, y0 - 63 * ps) + ' '; }
  var ptop = y0 - 64 * ps;
  var U = japan_spline(ph ? [[W + 40, H * 0.715], [W * 0.78, H * 0.745], [W * 0.55, H * 0.8], [W * 0.34, H * 0.88], [W * 0.2, H + 40]] : [[W + 40, H * 0.7], [W * 0.84, H * 0.722], [W * 0.68, H * 0.757], [W * 0.52, H * 0.805], [W * 0.4, H * 0.875], [W * 0.32, H + 40]], 8);
  var D = japan_spline(ph ? [[W + 40, H * 0.775], [W * 0.88, H * 0.83], [W * 0.78, H * 0.9], [W * 0.74, H + 40]] : [[W + 40, H * 0.752], [W * 0.86, H * 0.777], [W * 0.74, H * 0.825], [W * 0.68, H * 0.9], [W * 0.66, H + 40]], 8);
  var riverPts = U.concat(D.slice().reverse()), wtop = H * (ph ? 0.715 : 0.7);
  // the river: a worn bank, shallows along it, long ripples
  q_k(G, pline(U), C.bank, n1(9 * S)); q_k(G, pline(D), C.bank, n1(8 * S)); q_k(G, pline(U), C.bankD, n1(4.6 * S)); q_k(G, pline(D), C.bankD, n1(3.6 * S));
  q_clip(G, japan_pg(riverPts), function () { q_p(G, japan_pg(riverPts), q_lin(G, 0, wtop, 0, H, [[0, C.w0], [0.45, C.water], [1, C.w1]])); q_k(G, pline(U), C.w0, n1(16 * S), 'opacity="0.55"'); q_k(G, pline(D), C.w0, n1(13 * S), 'opacity="0.55"'); q_k(G, pline(U), '#FFFFFF', n1(6.4 * S), 'opacity="' + (dk ? 0.12 : 0.4) + '"'); });
  var rip = '', ripD = ''; spread(W * 0.2, H * 0.7, W * 0.8, H * 0.3, ph ? 34 : 50, 12, rnd, 1).forEach(function (c) { var dn = (c.y - wtop) / (H - wtop), l = ((ph ? 9 : 14) + c.r * (ph ? 20 : 38)) * (0.6 + dn * 0.6), w = (0.7 + dn * 1.1 + c.k * 0.5) * (ph ? 0.8 : 1), uy = japan_yAt(U.slice().reverse(), c.x), dx2 = japan_xAt(D, c.y); if (c.q > 0.66 || c.y < uy + 7 || c.x + l > dx2 - 5 || c.x < japan_xAt(U, c.y) + 6) return;
    var e = 'M' + PT(c.x, c.y) + 'Q' + PT(c.x + l * 0.3, c.y - w * 1.6) + ' ' + PT(c.x + l * 0.62, c.y - w * 0.3) + 'Q' + PT(c.x + l * 0.84, c.y + w * 0.5) + ' ' + PT(c.x + l, c.y) + 'Q' + PT(c.x + l * 0.7, c.y + w * 1.7) + ' ' + PT(c.x + l * 0.4, c.y + w * 0.7) + 'Q' + PT(c.x + l * 0.2, c.y + w * 0.1) + ' ' + PT(c.x, c.y) + 'Z '; if (c.k < 0.62) rip += e; else ripD += e; }); q_p(G, ripD, dk ? '#1A2250' : '#6FAECB', 'opacity="0.5"'); q_p(G, rip, dk ? '#A9B4E6' : '#FFFFFF', 'opacity="' + (dk ? 0.35 : 0.85) + '"');
  var Urev = U.slice().reverse();
  var bankY = function (xx) { return japan_yAt(Urev, xx); };
  var Dr = D.slice(), Ds = D.slice().sort(function (a, b) { return a[0] - b[0]; });
  var rbank = function (y2, dx) { return japan_xAt(Dr, y2) + dx * S; };
  var thx = W * (ph ? 0.475 : 0.425), thy = bankY(thx) - (ph ? 28 : 38) * S;
  var kpx = W * (ph ? 0.475 : 0.455), kpy = H * (ph ? 0.668 : 0.664), kph = (ph ? 84 : 120) * S;
  var bdy = H * (ph ? 0.79 : 0.786), bx0 = japan_xAt(U, bdy) - (ph ? 18 : 30) * S, bx1 = japan_xAt(D, bdy) + (ph ? 18 : 30) * S, bm = (bx0 + bx1) / 2, bL = bx1 - bx0, ah = bL * 0.085, bth = 6 * S;
  // the stone stairs (used further down) and the footpaths: stairs, tea house, bridge, and from the bridge's other end off to the right
  var st0 = [W * (ph ? 0.25 : 0.2), H * (ph ? 0.715 : 0.69)], st1 = [W * (ph ? 0.33 : 0.275), H + 20], sw0 = (ph ? 10 : 14) * S, sw1 = (ph ? 34 : 50) * S;
  var sAt = function (su) { var scx = st0[0] + (st1[0] - st0[0]) * su + Math.sin(su * Math.PI) * W * 0.02; return [scx, st0[1] + (st1[1] - st0[1]) * su, sw0 + (sw1 - sw0) * su]; }; // su under 0: on up under the trees to the pagoda
  var wy = H * (ph ? 0.828 : 0.9025), wq = sAt((wy - st0[1]) / (st1[1] - st0[1])), wx = wq[0] + wq[2], tl = thx - 60 * S, tf = thy + 10 * S, way = [[wx - wq[2] * 0.7, wy], [wx + (ph ? 3 : 7) * S, wy], [wx + (ph ? 14 : 36) * S, wy - (ph ? 4 : 5) * S], ph ? [thx - 22 * S, tf + 9 * S] : [tl - 10 * S, tf + 26 * S], [thx + 12 * S, ph ? bankY(thx + 12 * S) - 16 * S : tf + 8 * S]];
  if (ph) { x = (thx + bx0) / 2; way.push([x, bankY(x) - 16.5 * S]); } else for (x = thx + 46 * S; x < bx0 - 66 * S; x += 34 * S) way.push([x, bankY(x) - 15 * S]); x = bx0 - (ph ? 12 : 50) * S; way.push([x, bankY(x) - (ph ? 16 : 13) * S]);
  var TN = {Urev: Urev, bridgeX: bx0, bridgeY: bdy, tea: [thx, thy], kp: [kpx, kpy], way: way, wayR: [[bx1 - 4 * S, bdy - 2.6 * S], [bx1 + 10 * S, bdy - 2.6 * S], [bx1 + 32 * S, bdy + 2.4 * S], [lerp(bx1, W, 0.5), bdy + 16 * S], [W + 46, bdy + (ph ? 26 : 31) * S]]};
  // the still picture's carp streamers, put in between the houses behind and in front of the pole
  if (!ANIM) { TN.koi = function () { q_p(G, rect(kpx - 1.2 * S, kpy - kph, 2.4 * S, kph), C.dark); q_p(G, circ(kpx, kpy - kph - 2 * S, 2.4 * S), C.gold); [[dk ? '#4A4A64' : '#2E2E3E', 46, 12, 14], [dk ? mix('#D8402E', '#1E2148', 0.4) : '#D8402E', 38, 10, 34], [dk ? mix('#3A78C8', '#1E2148', 0.4) : '#3A78C8', 31, 8, 51]].forEach(function (q) { var y = kpy - kph + q[3] * S, l = q[1] * S, h = q[2] * S / 2, m = function (a) { return PT(kpx + 1 + a[0] * l, y + a[1] * h); }; q_p(G, 'M' + m([0, -1]) + 'Q' + m([0.4, -1.5]) + ' ' + m([0.86, -0.1]) + 'L' + m([1.14, -0.7]) + 'L' + m([1.04, 0.5]) + 'L' + m([1.12, 1.7]) + 'L' + m([0.84, 1]) + 'Q' + m([0.4, 0.4]) + ' ' + m([0, 1]) + 'Z', q[0]); q_p(G, circ(kpx + 1 + l * 0.14, y - h * 0.2, h * 0.5), dk ? '#A09EB2' : '#F4F0F0'); q_p(G, circ(kpx + 1 + l * 0.14, y - h * 0.2, h * 0.24), '#1A1820'); }); };
    japan_town(japan_pen(null, G, 4), TN, dk, W, H, S, ph, 'all', dk ? 1 : 0); }
  var arc = function (u) { return bdy - ah * (1 - Math.pow(2 * u - 1, 2)); }, deck = [], under = [], rail = [];
  if (!ANIM) {
  for (i = 0; i <= 30; i++) { uu = i / 30; dark += rect(bx0 + 6 * S + (bL - 12 * S) * uu - bL / 60 - 0.5, arc(uu) - 20 * S, bL / 30 + 1, 1.8 * S); }
  for (i = 0; i <= 30; i++) { var uu = i / 30; deck.push([bx0 + bL * uu, arc(uu)]); under.unshift([bx0 + bL * uu, arc(uu) + bth]); }
  red += japan_pg(deck.concat(under));
  for (i = 0; i <= 30; i++) { uu = i / 30; rail.push([bx0 + 4 * S + (bL - 8 * S) * uu, arc(uu) - 16 * S]); }
  var railB = rail.map(function (p) { return [p[0], p[1] + 2.6 * S]; }).reverse(); red += japan_pg(rail.concat(railB));
  for (i = 0; i <= 12; i++) { uu = 0.02 + i / 12 * 0.96; var rx = bx0 + bL * uu; red += rect(rx - 1.6 * S, arc(uu) - 16 * S, 3.2 * S, 16 * S); }
  [0.02, 0.98].forEach(function (q) { var rx = bx0 + bL * q; gold += seg(rx, arc(q) - 19 * S, rx, arc(q) - 20 * S); });
  for (i = 1; i < 6; i++) { uu = i / 6; var lx = bx0 + bL * uu, ly = arc(uu) + bth; if (Math.abs(uu - 0.5) > 0.2) dark += rect(lx - 3.2 * S, ly, 6.4 * S, Math.max(4, bdy + 6 * S - ly)); }
  for (i = 1; i < 30; i++) { uu = i / 30; if (arc(uu) + bth + 5 * S < bdy + 4 * S) dark += rect(bx0 + bL * uu - bL / 60 - 0.5, arc(uu) + bth, bL / 30 + 1, 3 * S); }
  dark += rect(bx0 - 6 * S, bdy - 2 * S, 12 * S, 10 * S) + rect(bx1 - 6 * S, bdy - 2 * S, 12 * S, 10 * S); }
  add(mid, 'c', wall, C.wall); add(mid, 'd', roofs, C.roof); add(mid, 'g', red, C.red); add(mid, 'h', dark, C.dark);
  stk(mid, 't', gold, C.gold, Math.max(1.2, 1.6 * ps)); q_under(mid, G);

  // near: the slope in front with its cherry trees, the stair path, torii and lanterns
  var NH = japan_spline(ph ? [[-40, H * 0.63], [W * 0.14, H * 0.655], [W * 0.27, H * 0.73], [W * 0.36, H * 0.83], [W * 0.42, H * 0.93], [W * 0.44, H + 40]] : [[-40, H * 0.61], [W * 0.08, H * 0.625], [W * 0.17, H * 0.665], [W * 0.25, H * 0.74], [W * 0.31, H * 0.83], [W * 0.355, H * 0.92], [W * 0.37, H + 40]], 8);
  var NHe = [], al = 0; for (i = 0; i < NH.length - 1; i++) { var na = NH[i], nb = NH[i + 1], nl = Math.hypot(nb[0] - na[0], nb[1] - na[1]) || 1, nm = Math.max(1, Math.ceil(nl / (3 * S)));
    for (k = 0; k < nm; k++) { var ex = na[0] + (nb[0] - na[0]) * k / nm, ey = na[1] + (nb[1] - na[1]) * k / nm, fade = Math.max(0, Math.min(1, (ey - H * 0.64) / (H * 0.04))), bmp = fade * (3 + 6 * Math.abs(Math.sin(al / (9 * S) + hash(Math.floor(al / (28 * S))) * 3))) * S;
      NHe.push([ex + (nb[1] - na[1]) / nl * bmp, ey - (nb[0] - na[0]) / nl * bmp]); al += nl / nm; } }
  NHe.push(NH[NH.length - 1]);
  var grass = japan_pg(NHe.concat([[-40, H + 40]])), items = [], trees = [];
  var RB = japan_spline(ph ? [[W * 0.7, H + 40], [W * 0.74, H * 0.95], [W * 0.86, H * 0.925], [W + 40, H * 0.91]] : [[W * 0.66, H + 40], [W * 0.69, H * 0.955], [W * 0.79, H * 0.93], [W * 0.92, H * 0.925], [W + 40, H * 0.915]], 6);
  var TR = ph ? [[0.02, 0.6, 0.16, 0.07], [0.31, 0.655, 0.13, 0.06], [0.13, 0.63, 0.1, 0.05], [-0.04, 0.72, 0.12, 0.06]] : [[0.015, 0.575, 0.075, 0.075], [0.105, 0.605, 0.065, 0.06], [0.25, 0.625, 0.06, 0.06], [0.165, 0.645, 0.05, 0.045], [-0.03, 0.66, 0.06, 0.06]];
  var onPath = function (x, y, m) { if (x > wx - 4 && x < tl + 20 * S && Math.abs(y - japan_yAt(way, x)) < (9 + (m == null ? 4 : m) * 0.5) * S) return true; var u = (y - st0[1]) / (st1[1] - st0[1]); if (u < -0.12) return false; var q = sAt(Math.max(-0.12, Math.min(1, u))); return Math.abs(x - q[0]) < q[2] + (m == null ? 6 : m) * S; };
  // grass: lit along the crest, a little deeper in front
  q_p(near, japan_pg(RB.concat([[W + 40, H + 40]])), q_lin(near, 0, H * 0.91, 0, H, [[0, C.grass], [1, C.g1]])); q_p(near, grass, q_lin(near, W * 0.05, H * 0.6, W * 0.12, H, [[0, C.g0], [0.35, C.grass], [1, C.g1]]));
  var pat = '', pat2 = ''; for (i = 0; i < 16; i++) { x = sr() * W * 0.34; y = H * (0.7 + sr() * 0.29); if (x + 60 * S > japan_xAt(NH, y) || onPath(x, y, 60)) continue; var e = ell(x, y, (24 + sr() * 44) * S, (2.4 + sr() * 3.4) * S); if (i % 2) pat += e; else pat2 += e; } q_p(near, pat, C.g0, 'opacity="0.4"'); q_p(near, pat2, C.g1, 'opacity="0.45"');
  // tufts and fallen petals; petals lie thickest under the trees
  var tuft = '', tuft2 = '', pet = '', pet2 = '', onR = function (x, y) { return x > japan_xAt(D, y) + 14 * S; }, onL = function (x, y) { return y > japan_yAt(NH, x) + 6 && x < japan_xAt(NH, y) + 3 * S && !onPath(x, y); };
  spread(0, H * 0.66, W, H * 0.34, 25, 17, rnd, 1).forEach(function (c) { if (c.q > (ANIM ? 0.42 : 0.25) || !(onL(c.x, c.y) || (c.y > H * 0.82 && onR(c.x, c.y)))) return; var d = q_tuft(c.x, c.y, (6 + (c.y / H - 0.66) * 26 + c.r * 3) * S, rnd, 3); if (c.k < 0.6) tuft += d; else tuft2 += d; }); q_p(near, tuft, C.blade, 'opacity="0.9"'); q_p(near, tuft2, C.g0);
  spread(0, H * 0.62, W, H * 0.38, 16, 12, rnd, 1).forEach(function (c) { var l = onL(c.x, c.y), r = c.y > H * 0.8 && onR(c.x, c.y), k = 0.16; if (!l && !r) return; TR.forEach(function (q) { if (Math.abs(c.x - W * q[0]) < W * q[2] * 1.2 && c.y < H * (q[1] + 0.16)) k = 0.6; }); if (r && c.x > W * 0.9 && c.y > H * 0.86 && c.y < H * 0.93) k = 0.55; if (c.q > k) return; var d = 'M' + PT(c.x, c.y) + 'l' + PT((c.r - 0.5) * 2.2, (c.k - 0.5)); if (c.k < 0.6) pet += d; else pet2 += d; }); q_k(near, pet, C.b2, n1(2 * S)); q_k(near, pet2, C.b1, n1(2 * S));
  // the side path to the tea house crosses the slope; its other part lies on the meadow behind
  // the stone path climbs from the front of the picture, through the gate, to the pagoda
  var stL = [], stR = [], cu = []; for (i = -3; i <= 20; i++) { var p0 = sAt(i / 20); if (i < 0) p0[2] = sw0 * (1 + i * 0.05); stL.push([p0[0] - p0[2], p0[1]]); stR.unshift([p0[0] + p0[2], p0[1]]); }
  var kb = function (m) { return stL.map(function (p, i) { return [p[0] - m * (0.3 + i / 24) * S, p[1]]; }); }, kbR = function (m) { return stR.map(function (p, i) { return [p[0] + m * (0.3 + (23 - i) / 24) * S, p[1]]; }); };
  q_p(near, japan_pg(kb(6.6).concat(kbR(6.6))), C.g1, 'opacity="0.8"'); q_clip(near, grass, function () { japan_way(japan_pen(null, near), japan_view(TN, H, S, ph), japan_tone(dk, 0), way, 5.6, 5.6, 61); });
  q_p(near, japan_pg(kb(4.8).concat(kbR(4.8))), C.s0); q_p(near, japan_pg(kb(4).concat(kbR(4))), dk ? '#6E6E92' : '#D9D2C6'); q_p(near, japan_pg(kb(0.6).concat(kbR(0.6))), C.s0); q_p(near, japan_pg(stL.concat(stR)), q_lin(near, 0, H * 0.68, 0, H, [[0, C.s1], [1, C.s2]]));
  var rs1 = '', rs2 = '', rs3 = '', jn = '', kj = '', su = -0.14, ks = 0; while (su < 1) { var a0 = sAt(su), dy = (3.2 + Math.max(0, su) * 13) * S, a1 = sAt(su + dy / (st1[1] - st0[1])), rh = dy * 0.3; if (su < 0) { a0[2] = a1[2] = sw0; } // each step: a worn tread, a dark riser under its edge
    rs1 += 'M' + PT(a1[0] - a1[2], a1[1] - rh) + 'L' + PT(a1[0] + a1[2], a1[1] - rh) + 'L' + PT(a1[0] + a1[2], a1[1]) + 'L' + PT(a1[0] - a1[2], a1[1]) + 'Z '; rs2 += seg(a1[0] - a1[2] + 1, a1[1] - rh - 0.4 * S, a1[0] + a1[2] - 1, a1[1] - rh - 0.4 * S); if (ks++ % 2) { var ko = 4.4 * (0.4 + Math.max(0, su) * 0.8) * S; kj += seg(a1[0] - a1[2] - ko, a1[1] - 0.5 * S, a1[0] - a1[2], a1[1]) + seg(a1[0] + a1[2] + ko, a1[1] - 0.5 * S, a1[0] + a1[2], a1[1]); } var nj = su > 0.3 ? 3 : 2; for (k = 1; k < nj + 1; k++) { var f = (k - 0.5 + sr() * 0.5) / (nj + 0.5) * 2 - 1; jn += seg(a0[0] + f * a0[2], a0[1] + 0.6 * S, a1[0] + f * a1[2], a1[1] - rh); } if (sr() < 0.6) { f = sr() * 1.7 - 0.85; rs3 += ell(a1[0] + f * a1[2], (a0[1] + a1[1] - rh) / 2, a1[2] * (0.08 + sr() * 0.1), dy * 0.13); } su += dy / (st1[1] - st0[1]); }
  q_p(near, rs3, C.s1, 'opacity="0.8"'); q_k(near, jn, C.s0, n1(0.8 * S), 'opacity="0.6"'); q_k(near, kj, C.s0, n1(0.9 * S)); q_p(near, rs1, C.s0); q_k(near, rs2, dk ? '#9A9ABC' : '#FBF8F2', n1(0.9 * S), 'opacity="0.8"');
  // everything that stands on the slope goes in by its foot: farther things first
  var put = function (y, fn) { items.push({y: y, f: fn, n: items.length}); };
  // bushes, stones and irises on the near bank
  [[0.835, 26, 11, 0], [0.87, 20, 8, 1], [0.93, 24, 12, 0]].forEach(function (q) { var sx = rbank(H * q[0], q[1]); if (sx < W + 20) { put(H * q[0], function () { japan_bush(near, sx, H * q[0], q[2] * S, sr, C, q[3] ? C.az : 0); }); } });
  var iris = function (x, y, n, s) { put(y, function () { var st = '', pt = '', p2 = ''; for (var i = 0; i < n; i++) { var bx = x + (i - n / 2 + sr()) * s * 3, h = s * (8 + sr() * 5), tx = bx + (sr() - 0.5) * s * 4; st += 'M' + PT(bx, y + sr() * s) + 'Q' + PT(bx, y - h * 0.5) + ' ' + PT(tx, y - h) + 'M' + PT(bx + s, y) + 'q' + PT((sr() - 0.5) * s * 2, -h * 0.4) + ' ' + PT((sr() - 0.5) * s * 6, -h * (0.7 + sr() * 0.5)); if (i % 3 !== 2) { pt += 'M' + PT(tx, y - h) + 'q' + PT(-s * 2.4, -s * 0.4) + ' ' + PT(-s * 2.2, s * 1.4) + 'q' + PT(s * 1.6, 0) + ' ' + PT(s * 2.2, -s * 1.4) + 'q' + PT(s * 0.8, s * 1.6) + ' ' + PT(s * 2.3, s * 1.2) + 'q' + PT(-s * 0.1, -s * 1.6) + ' ' + PT(-s * 2.3, -s * 1.2) + 'Z '; p2 += 'M' + PT(tx, y - h) + 'q' + PT(-s * 1.1, -s * 1.6) + ' ' + PT(0, -s * 2.4) + 'q' + PT(s * 1.1, s * 0.9) + ' ' + PT(0, s * 2.4) + 'Z '; } } q_k(near, st, C.u1, n1(Math.max(0.8, s * 0.55))); q_p(near, pt, dk ? '#6A5AA8' : '#8A6CC8'); q_p(near, p2, dk ? '#8A7AC4' : '#AF98E0'); }); };
  iris(rbank(H * 0.965, 8), H * 0.968, 7, 1.7 * S); iris(rbank(H * 0.9, 6), H * 0.902, 4, 1.4 * S);
  TR.forEach(function (q, n) { var cx = W * q[0], cy = H * q[1], rx = W * q[2], ry = H * q[3], gy = Math.max(japan_yAt(NH, cx) + H * (ph && n === 1 ? 0.004 : 0.04), cy + ry * 1.5), tx = cx - rx * 0.05; trees.push([cx, cy, rx, ry]); if (onPath(tx, gy, 9)) { var pq = sAt((gy - st0[1]) / (st1[1] - st0[1])); tx = pq[0] + (cx > pq[0] ? 1 : -1) * (pq[2] + (ph ? 14 : 24) * S); } put(gy, function () { japan_sakura(near, tx, gy, cx, cy, rx * 1.06, ry * 1.12, rnd, C, false, ph && n === 1 ? 0.27 : 0); }); });
  (ph ? [[0.06, 0.765, 15, 1], [0.13, 0.785, 10, 0], [0.4, 0.79, 11, 0], [0.05, 0.9, 17, 0], [0.13, 0.915, 10, 1]] : [[0.05, 0.735, 21, 1], [0.082, 0.75, 13, 0], [0.183, 0.765, 14, 0], [0.31, 0.905, 15, 1], [0.076, 0.87, 25, 0], [0.12, 0.89, 15, 1], [0.014, 0.965, 17, 0]]).forEach(function (q) { var bx = W * q[0], by = H * q[1], br = q[2] * S * (ph ? 1.1 : 1); if (by < japan_yAt(NH, bx) + 14 * S || onPath(bx, by, q[2] * 1.3)) return; put(by, function () { japan_bush(near, bx, by, br, rnd, C, q[3] ? C.az : 0); }); });
  // mossy rocks beside the bushes and on the near bank
  (ph ? [[0.2, 0.965, 22, 10]] : [[0.158, 0.9, 26, 12], [0.142, 0.908, 15, 7], [0.04, 0.975, 20, 9]]).forEach(function (q) { put(H * q[1], function () { q_rock(near, W * q[0], H * q[1], q[2] * S, q[3] * S, rnd, [C.s0, C.s1, C.s2], C.shadow); q_k(near, 'M' + PT(W * q[0] - q[2] * S * 0.34, H * q[1] - q[3] * S * 0.6) + 'q' + PT(q[2] * S * 0.2, -q[3] * S * 0.3) + ' ' + PT(q[2] * S * 0.5, -q[3] * S * 0.24), C.u2, n1(2 * S), 'opacity="0.7"'); }); });
  [[0.7, 0.955, 1.1], [0.735, 0.95, 0.7], [0.83, 0.935, 0.9], [0.95, 0.93, 0.6]].forEach(function (q) { var rx = W * q[0] + (ph ? W * 0.05 : 0), ryy = japan_yAt(RB, rx) + 6 * S; put(ryy, function () { q_rock(near, rx, ryy, 34 * S * q[2], 15 * S * q[2], rnd, [C.s0, C.s1, C.s2], C.shadow); }); });
  // plume grass on the bank
  [[0.88, 1], [0.985, 0.8]].forEach(function (q) { var rx = W * q[0], ryy = japan_yAt(RB, rx) + 4 * S; put(ryy + 1, function () { var d = '', p2 = ''; for (k = 0; k < 11; k++) { var a = -0.9 + k * 0.17 + sr() * 0.1, L = (20 + sr() * 20) * S * q[1], bx = rx + (k - 5) * 1.3 * S, tx = bx + Math.sin(a) * L * 0.75, ty = ryy - L * (0.75 + Math.cos(a) * 0.25); d += 'M' + PT(bx - 0.9 * S, ryy) + 'Q' + PT(bx + Math.sin(a) * L * 0.16 - 0.6 * S, ryy - L * 0.6) + ' ' + PT(tx, ty) + 'Q' + PT(bx + Math.sin(a) * L * 0.16 + 1 * S, ryy - L * 0.55) + ' ' + PT(bx + 0.9 * S, ryy) + 'Z '; } q_p(near, d, C.u1); q_p(near, ell(rx, ryy, 11 * S * q[1], 1.6 * S), C.shadow); }); });
  // the gate: two leaning posts, a tie beam, and a curved lintel under a black cap
  var tp = sAt(0.55), tw = tp[2] * 1.9, th = tw * 1.05, tgx = tp[0], tgy = tp[1], tPolys = [], bow = function (hw, y0, up, n) { var o = []; for (var i = 0; i <= n; i++) { var u = i / n * 2 - 1; o.push([tgx + u * hw, y0 - up * Math.pow(Math.abs(u), 2.4)]); } return o; }, bandP = function (hw, y0, h0, up, hw2) { return bow(hw, y0, up, 14).concat(bow(hw2 || hw * 0.965, y0 + h0, up * 0.86, 14).reverse()); };
  var posts = [-1, 1].map(function (sd) { var bx = tgx + sd * tw * 0.5, tx = bx - sd * tw * 0.045, b2 = 3.7 * S, t2 = 2.9 * S; return [[bx - b2, tgy + 1], [tx - t2, tgy - th * 1.02], [tx + t2, tgy - th * 1.02], [bx + b2, tgy + 1]]; });
  var shoe = [-1, 1].map(function (sd) { var bx = tgx + sd * tw * 0.5; return [[bx - 5 * S, tgy + 2 * S], [bx - 4.4 * S, tgy - 7 * S], [bx + 4.4 * S, tgy - 7 * S], [bx + 5 * S, tgy + 2 * S]]; });
  var nuki = [[tgx - tw * 0.64, tgy - th * 0.8], [tgx + tw * 0.64, tgy - th * 0.8], [tgx + tw * 0.64, tgy - th * 0.8 + 5 * S], [tgx - tw * 0.64, tgy - th * 0.8 + 5 * S]], plq = [[tgx - 3.2 * S, tgy - th * 1.0], [tgx + 3.2 * S, tgy - th * 1.0], [tgx + 3.2 * S, tgy - th * 0.79], [tgx - 3.2 * S, tgy - th * 0.79]], shi = bandP(tw * 0.76, tgy - th * 1.045, 5.4 * S, 5 * S), kas = bandP(tw * 0.88, tgy - th * 1.045 - 5.4 * S, 5.6 * S, 7.5 * S, tw * 0.81);
  tPolys.push(posts[0], posts[1], shoe[0], shoe[1], nuki, plq, shi, kas);
  put(tgy + 1, function () { [-1, 1].forEach(function (sd) { var bx = tgx + sd * tw * 0.5; q_p(near, poly([[bx - 2 * S, tgy + 2 * S], [bx + 4 * S, tgy + 2 * S], [bx + tw * 0.36, tgy - 2.4 * S], [bx + tw * 0.3, tgy - 3.4 * S]]), C.shadow); });
    posts.forEach(function (p) { q_p(near, poly(p), q_lin(near, p[0][0], 0, p[3][0], 0, [[0, C.tL], [0.35, C.torii], [1, C.tD]])); }); q_p(near, poly(nuki), C.torii); q_p(near, rect(nuki[0][0], nuki[2][1] - 1.7 * S, nuki[1][0] - nuki[0][0], 1.7 * S), C.tD); q_k(near, seg(nuki[0][0], nuki[0][1] + 0.5 * S, nuki[1][0], nuki[0][1] + 0.5 * S), C.tL, n1(0.9 * S)); posts.forEach(function (p) { var cx = (p[0][0] + p[3][0] + p[1][0] + p[2][0]) / 4; q_p(near, rect(cx - 4.6 * S, nuki[0][1] - 1.6 * S, 9.2 * S, 1.8 * S), C.tD); });
    q_p(near, poly(plq), C.ink); q_p(near, rect(plq[0][0] + 1 * S, plq[0][1] + 2 * S, 4.4 * S, plq[2][1] - plq[0][1] - 4 * S), C.gold); q_p(near, poly(shi), q_lin(near, 0, shi[7][1], 0, shi[7][1] + 5.6 * S, [[0, C.tL], [0.4, C.torii], [1, C.tD]])); q_p(near, poly(kas), C.ink); q_k(near, pline(kas.slice(0, 15).map(function (p) { return [p[0], p[1] + 1 * S]; })), dk ? '#4A4664' : '#6E6470', n1(1.1 * S)); shoe.forEach(function (p) { q_p(near, poly(p), C.ink); q_k(near, seg(p[1][0] + 1.4 * S, p[1][1] + 1 * S, p[0][0] + 1.4 * S, p[0][1] - 1 * S), dk ? '#4A4664' : '#6E6470', n1(1 * S)); }); });
  var lanterns = [];
  [[0.88, -1, 1], [0.88, 1, 1], [0.3, -1, 0.7], [0.3, 1, 0.7]].forEach(function (q) { var p = sAt(q[0]), s2 = S * q[2] * (ph ? 0.8 : 1), lx = p[0] + q[1] * (p[2] + 17 * S * q[2]), ly = p[1] + 4 * S; put(ly, function () { japan_ishi(near, lx, ly, s2, C, dk); }); lanterns.push([lx, ly - 31.7 * s2, s2, q[0] < 0.55]); });
  var paper = [];
  [0.14, 0.42, 0.72].forEach(function (q, n) { [-1, 1].forEach(function (sd) { var p = sAt(q), k2 = 0.7 + q * 0.5, lx = p[0] + sd * (p[2] + 7 * S), ly = p[1] + 2 * S, hgt = (ph ? 34 : 46) * S * k2, hx2 = lx - sd * 7 * S;
    put(ly, function () { var w = 1.25 * S * k2; q_p(near, ell(lx + 3 * S, ly, 6 * S * k2, 1.3 * S), C.shadow); q_p(near, poly([[lx - w * 1.3, ly], [lx - w, ly - hgt - 2 * S], [lx + w, ly - hgt - 2 * S], [lx + w * 1.3, ly]]), C.ink); q_p(near, rect(Math.min(lx + sd * 2 * S, hx2 - sd * 3 * S), ly - hgt - 0.6 * S, Math.abs(lx + sd * 2 * S - hx2 + sd * 3 * S), 2 * S * k2), C.ink); q_p(near, poly([[lx - 3 * S * k2, ly - hgt - 1.6 * S], [lx, ly - hgt - 4.4 * S], [lx + 3 * S * k2, ly - hgt - 1.6 * S]]), C.ink); q_k(near, seg(lx - w * 0.4, ly - 1, lx - w * 0.4, ly - hgt), dk ? '#3C3650' : '#62545C', n1(0.6 * S)); });
    paper.push([hx2, ly - hgt + 1.4 * S, S * k2, n * 2 + (sd > 0 ? 1 : 0), q < 0.55]); }); });
  // bushes along the edge of the slope
  for (y = H * 0.665, j = 0; y < H * 0.99; y += (30 + hash(j * 1.7) * 34) * S, j++) (function (y, j) { var ex2 = japan_xAt(NH, y) + 1 * S, er = (8 + hash(j * 2.3) * 7) * S, wet = ex2 + er * 1.95 > japan_xAt(U, y); if (wet && !onPath(ex2 - er * 0.8, y, 22)) ex2 -= er * 0.8;
    if (hash(j * 3.1 + 0.5) < 0.85 && !onPath(ex2, y, 22)) put(y, function () { if (wet) q_clip(near, grass, function () { q_p(near, ell(ex2 + er * 0.2, y, er * 1.75, er * 0.2), C.shadow); }); japan_bush(near, ex2, y, er, rnd, wet ? Object.assign({}, C, {shadow: 'none'}) : C, hash(j * 5.9) < 0.4 ? C.az : 0); }); })(y, j);
  // the far meadow: its cherry tree, flowers and the flag
  var rbT = [W * (ph ? 0.95 : 0.968), H * (ph ? 0.785 : 0.79), W * (ph ? 0.09 : 0.056), H * 0.058], rgy = H * 0.888; put(rgy, function () { japan_sakura(near, rbT[0] - rbT[2] * 0.12, rgy, rbT[0], rbT[1], rbT[2], rbT[3], rnd, C); });
  [[ph ? 0.8 : 0.825, 0.893, 10], [ph ? 0.99 : 1.0, 0.908, 12]].forEach(function (q) { var sx = W * q[0], sy = H * q[1]; if (sx > japan_xAt(D, sy) + 16 * S) put(sy, function () { japan_bush(near, sx, sy, q[2] * S, rnd, C, C.az); }); });
  var fpx = Math.max(W * (ph ? 0.8 : 0.868), japan_xAt(D, H * 0.83) + 44 * S), fpy = H * 0.852, fph = (ph ? 68 : 96) * S, fw = (ph ? 30 : 42) * S, fhh = fw * 0.66;
  if (fpx < W - fw - 4 * S && fpx + fw < rbT[0] - rbT[2] * 0.9) { put(fpy, function () { q_p(near, ell(fpx + 4 * S, fpy, 10 * S, 1.8 * S), C.shadow); q_p(near, rect(fpx - 1.2 * S, fpy - fph, 2.4 * S, fph), C.s0); q_p(near, rect(fpx - 1.2 * S, fpy - fph, 1.1 * S, fph), C.s2); q_p(near, poly([[fpx - 5 * S, fpy + 1 * S], [fpx - 4 * S, fpy - 3 * S], [fpx + 4 * S, fpy - 3 * S], [fpx + 5 * S, fpy + 1 * S]]), C.s0); q_p(near, circ(fpx, fpy - fph - 1.6 * S, 2.4 * S), C.gold); 
    if (!ANIM) { var top = [], bt2 = []; for (k = 0; k <= 12; k++) { var fy = fpy - fph + 2 * S + Math.sin(k / 12 * Math.PI * 1.6) * 2.4 * S * k / 12; top.push([fpx + 1.3 * S + fw * k / 12, fy]); bt2.unshift([fpx + 1.3 * S + fw * k / 12, fy + fhh]); } q_p(near, poly(top.concat(bt2)), dk ? '#E4E2EE' : '#FFFFFF', 'stroke="' + (dk ? '#5A5878' : '#C9C2C2') + '" stroke-width="0.7"'); q_p(near, circ(fpx + 1.3 * S + fw * 0.5, fpy - fph + 2 * S + fhh / 2 + Math.sin(0.8 * Math.PI) * 1.2 * S, fhh * 0.3), dk ? '#D23A3A' : '#D8402E'); } });
    if (ANIM) ANIM.flag = [fpx + 1.3 * S, fpy - fph + 2 * S, fw, fhh]; }
  items.sort(function (a, b) { return a.y - b.y || a.n - b.n; }).forEach(function (o) { o.f(); });
  var BR = {x: -14, y: H * (ph ? 0.115 : 0.02), len: W * (ph ? 0.42 : 0.24), s: S};
  // the still picture has no moving parts: its blossoming branches and paper lanterns are drawn here
  if (!ANIM) { paper.forEach(function (p) { var s = p[2], x = p[0], y = p[1] + 13 * s; if (dk) q_glow(near, x, y, 24 * s, '#FFB46A', 0.6); q_k(near, seg(x, p[1], x, y - 7 * s), '#2A2228', n1(s)); q_p(near, ell(x, y, 5.4 * s, 7.4 * s), dk ? '#FFDDA0' : '#FBF3EA'); q_p(near, rect(x - 5.2 * s, y - 1.6 * s, 10.4 * s, 3.2 * s), dk ? '#E0603C' : '#D8402E'); q_p(near, rect(x - 2.6 * s, y - 8.6 * s, 5.2 * s, 2 * s) + rect(x - 2.6 * s, y + 6.8 * s, 5.2 * s, 2 * s), '#2A2228'); });
    [[BR.x, BR.y, BR.len, 11, 'rotate(6)'], ph ? 0 : [W + 12, -4, BR.len * 0.6, 29, 'scale(-1 1) rotate(24)']].forEach(function (b) { if (!b) return; var B = japan_branch(b[2], b[3], S, true); q_g(near, 'transform="translate(' + n1(b[0]) + ' ' + n1(b[1]) + ') ' + b[4] + '"', function () { q_p(near, B.wood, C.trunk); q_k(near, B.light, C.trunkL, n1(1.6 * S), 'opacity="0.7"'); q_p(near, B.lf, C.lf); B.fl.forEach(function (d, i) { q_p(near, d, C.fl[i]); }); q_p(near, B.bd, C.fl[2]); q_k(near, B.st, C.fc, n1(0.6 * S), 'opacity="0.8"'); q_k(near, B.ce, C.fc, n1(3 * S)); }); }); }
  if (ANIM) { ANIM.moon = moon; ANIM.C = C; ANIM.S = S; ANIM.horizon = horizon; ANIM.ptop = [px - 82 * ps, ptop, px + 96 * ps, pyb]; ANIM.fuji = {x: fx, top: ftop, bw: bw, hf: hf, snow: snowPts, body: FU, base: fbase, ys: ys}; ANIM.hills = {occ: midOcc, rg: rg, fh1: fh1, fh2: fh2, HL: HL, hx1: hx1, gy: H * (ph ? 0.58 : 0.575)};
    ANIM.pagoda = {x: px, y: pyb, s: ps}; ANIM.town = TN;
    ANIM.koi = [kpx, kpy, kph]; ANIM.river = riverPts; ANIM.U = U; ANIM.D = D; ANIM.bridge = [bx0, bx1, bdy, ah, bth]; ANIM.trees = trees; ANIM.paper = paper; ANIM.toriiPolys = tPolys; ANIM.stone = lanterns; ANIM.branch = BR; ANIM.heron = [W * (ph ? 0.52 : 0.47), H * (ph ? 0.875 : 0.885)]; ANIM.NH = NH; }
  [bg, mid, near].forEach(function (L) { q_flat(L); japan_tight(L); });
  return {sky: sky, far: far, refl: bg, mid: mid, near: near};
};
// end of scenes_japan.js

// scenes_morocco.js
var UIC = {"balloons":{"L":["#2F6E9E","#1E4A73","rgba(255,255,255,0.84)","#1B2B3A","#566878","#B8483A","#B8483A","#C9692E","#FFFFFF"],"D":["#2A2556","#16132F","rgba(26,22,50,0.78)","#F3EEFA","#B5ABCB","#F2A25C","#F2A25C","#F7C27A","#1D1733"]}};
var PAL = {};
function hexA(c, a) { if (!/^#[0-9A-Fa-f]{6}$/.test(c)) return c; var n = parseInt(c.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
function buildScene(theme, mode, device) {
  var desk = device !== 'phone', W = desk ? 1280 : 390, H = desk ? 800 : 844, bw = desk ? W - 80 : W, bh = H, dk = mode === 'dark';
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var fn = SCENES[theme] || SCENES.balloons, s = fn(bw, bh, dk, SR(seed + (desk ? 7 : 13))), u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0);
  return {W: W, H: H, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: (-40) + ' ' + (-40) + ' ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf,
       ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'} :
       {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'}};
}


// engines_seed.js
var ENGINES = {};
// How many pixels one unit of the scene covers on this screen (the app says so before it makes an engine). The pictures an engine
// draws once and then moves about are made at least that fine: made coarser, they looked blurry on sharp and on big screens
var PXS = 2;
function setScale(s) { PXS = Math.max(1, Math.min(4, s || 2)); }
function hiK(k) { return Math.max(k || 1, PXS); }
function hash(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
function flick(t, seed) { return 0.5 + 0.22 * Math.sin(t * 7.3 + seed) + 0.16 * Math.sin(t * 13.1 + seed * 2.3) + 0.12 * Math.sin(t * 23.7 + seed * 5.1); }
function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  // animation engines

function japan_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function japan_env(T, a, b, c, d) { if (T < a || T > d) return 0; if (T < b) return japan_ease((T - a) / (b - a)); if (T <= c) return 1; return 1 - japan_ease((T - c) / (d - c)); }
var japan_gc = null;
function japan_ctx() { return japan_gc || (japan_gc = document.createElement('canvas').getContext('2d')); }
// radial glow centred on 0,0 with radius 1 that fades to transparent
function japan_rg(col, mid) { var g = japan_ctx().createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col); if (mid) g.addColorStop(mid[0], col.replace(/[\d.]+\)$/, mid[1] + ')')); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); return g; }
function japan_dot(c, g, x, y, r, a) { if (a <= 0.003 || r <= 0) return; c.save(); c.globalAlpha = Math.min(1, a); c.translate(x, y); c.scale(r, r); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }
// small offscreen canvas, drawn at k times the size, centred on (w/2, h/2)
function japan_sprite(w, h, k, fn) { k = hiK(k); var cv = document.createElement('canvas'); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k); var o = cv.getContext('2d'); o.scale(k, k); o.translate(w / 2, h / 2); o.lineJoin = o.lineCap = 'round'; fn(o); cv.w = w; cv.h = h; return cv; }
// one sakura petal (a rounded drop with a notch), about 2s long, pointing up
function japan_petal(c, s) { c.beginPath(); c.moveTo(0, -s * 0.62); c.lineTo(-s * 0.24, -s); c.bezierCurveTo(-s * 0.72, -s * 0.9, -s * 0.72, -s * 0.2, -s * 0.44, s * 0.36); c.quadraticCurveTo(-s * 0.2, s * 0.8, 0, s); c.quadraticCurveTo(s * 0.2, s * 0.8, s * 0.44, s * 0.36); c.bezierCurveTo(s * 0.72, -s * 0.2, s * 0.72, -s * 0.9, s * 0.24, -s); c.closePath(); c.fill(); }
// a red-crowned crane in flight, facing +x, s about a fifth of its length; flap -1
function japan_crane(c, x, y, s, flap, dk) {
  var white = dk ? '#E8E6F4' : '#FFFFFF', blk = dk ? '#16142A' : '#22202C', grey = dk ? '#B8B6CC' : '#D8DCE6';
  c.save(); c.translate(x, y); c.lineCap = 'round'; c.lineJoin = 'round';
  var wy = -30 * s * flap, wy2 = -24 * s * flap, wing = function (dy, col, tip) { c.fillStyle = col; c.beginPath(); c.moveTo(-9 * s, -1 * s); c.quadraticCurveTo(-14 * s, dy * 0.55, -20 * s, dy); c.quadraticCurveTo(-4 * s, dy * 0.9, 9 * s, -1.5 * s); c.closePath(); c.fill();
    c.fillStyle = tip; c.beginPath(); c.moveTo(-20 * s, dy); c.quadraticCurveTo(-14 * s, dy * 0.55, -9 * s, -1 * s); c.lineTo(-4 * s, -1 * s); c.quadraticCurveTo(-10 * s, dy * 0.5, -12 * s, dy * 0.92); c.closePath(); c.fill(); };
  wing(wy2, grey, dk ? '#2A2838' : '#4A4858');
  c.strokeStyle = blk; c.lineWidth = 1.3 * s; c.beginPath(); c.moveTo(-12 * s, 2 * s); c.lineTo(-34 * s, 4 * s); c.moveTo(-12 * s, 3 * s); c.lineTo(-33 * s, 6 * s); c.stroke();
  c.fillStyle = blk; c.beginPath(); c.moveTo(-12 * s, -3 * s); c.quadraticCurveTo(-24 * s, -1 * s, -22 * s, 4 * s); c.quadraticCurveTo(-16 * s, 4 * s, -10 * s, 3 * s); c.closePath(); c.fill();
  c.fillStyle = white; c.beginPath(); c.ellipse(-1 * s, 0, 15 * s, 5.6 * s, -0.05, 0, 7); c.fill();
  c.strokeStyle = blk; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(10 * s, -1.5 * s); c.quadraticCurveTo(22 * s, -3 * s, 31 * s, -3.6 * s); c.stroke();
  c.fillStyle = blk; c.beginPath(); c.ellipse(33 * s, -3.8 * s, 3.4 * s, 2.4 * s, 0, 0, 7); c.fill();
  c.fillStyle = white; c.beginPath(); c.ellipse(30 * s, -3 * s, 1.6 * s, 1.1 * s, 0, 0, 7); c.fill();
  c.fillStyle = '#E8303A'; c.beginPath(); c.arc(33.4 * s, -5.6 * s, 1.3 * s, 0, 7); c.fill();
  c.strokeStyle = dk ? '#8A8A70' : '#9A9A7A'; c.lineWidth = 1.2 * s; c.beginPath(); c.moveTo(36 * s, -3.6 * s); c.lineTo(43 * s, -2.6 * s); c.stroke();
  wing(wy, white, blk);
  c.restore(); }

// the buildings and the bridge, painted once into canvases at the screen's pixel density
function japan_rs(seed) { var s = Math.floor(Math.abs(seed)) % 2147483647; if (s <= 0) s += 2147483646; return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; }
function japan_mix(a, b, t) { var p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), f = function (sh) { var x = (p >> sh) & 255, y = (q >> sh) & 255; return Math.round(x + (y - x) * t); };
  return '#' + ((1 << 24) + (f(16) << 16) + (f(8) << 8) + f(0)).toString(16).slice(1); }
// an offscreen canvas covering x0..x0+w, y0..y0+h of the scene at k pixels per unit
function japan_deco(x0, y0, w, h, k, fn) { k = hiK(k); var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w * k)); cv.height = Math.max(1, Math.ceil(h * k)); var o = cv.getContext('2d');
  o.scale(k, k); o.translate(-x0, -y0); o.lineJoin = o.lineCap = 'round'; fn(o); cv.x0 = x0; cv.y0 = y0; cv.w = w; cv.h = h; return cv; }
function japan_poly(o, p, col) { o.beginPath(); o.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) o.lineTo(p[i][0], p[i][1]); o.closePath(); if (col) { o.fillStyle = col; o.fill(); } }
function japan_path(o, p, col, w) { o.beginPath(); o.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) o.lineTo(p[i][0], p[i][1]); if (col) { o.strokeStyle = col; o.lineWidth = w; o.stroke(); } }
// colours for night and for distance
function japan_tone(dk, hz) { var N = '#1E2148', HZ = dk ? '#34376A' : '#D3DEEC';
  return function (c, t) { var v = dk ? japan_mix(c, N, 0.46 + (t || 0) * 0.32) : (t ? japan_mix(c, '#2A2442', t) : c); return hz > 0 ? japan_mix(v, HZ, hz) : v; }; }
// a hipped roof in the oblique view P(X, Y, Z)
function japan_hip(o, P, rx, rz, ye, tx, tz, yt, lift, f, ix, iz, yi, s, c) { var n = 16, i, u, k, A, B, e, t, p, y0;
  var eF = function (u, dy) { return P(-rx + 2 * rx * u, ye + lift * Math.pow(Math.abs(2 * u - 1), 3) + (dy || 0), -rz); };
  var eR = function (v, dy) { return P(rx, ye + lift * Math.pow(Math.abs(2 * v - 1), 3) + (dy || 0), -rz + 2 * rz * v); };
  var hip = function (sx, sz, t) { return P(sx * (rx + (tx - rx) * t), ye + lift + (yt - ye - lift) * Math.pow(t, 1.6), sz * (rz + (tz - rz) * t)); };
  var line = function (sx, sz, rev) { var q = []; for (var j = 0; j <= 8; j++) q.push(hip(sx, sz, rev ? 1 - j / 8 : j / 8)); return q; };
  A = []; for (i = 0; i <= n; i++) A.push(eF(i / n, -f)); japan_poly(o, A.concat([P(ix, yi, -iz), P(-ix, yi, -iz)]), c.under);
  B = []; for (i = 0; i <= n; i++) B.push(eR(i / n, -f)); japan_poly(o, B.concat([P(ix, yi, iz), P(ix, yi, -iz)]), c.underS);
  o.strokeStyle = c.raft; o.lineWidth = 0.5 * s; o.beginPath(); var nr = Math.max(6, Math.round(rx / (2.2 * s)));
  for (i = 1; i < nr; i++) { u = i / nr; var a = eF(u, -f), b = P(-ix + 2 * ix * u, yi, -iz); o.moveTo(a[0], a[1]); o.lineTo(b[0], b[1]); } o.stroke();
  var fr = []; for (i = 0; i <= n; i++) fr.push(eF(i / n)); fr = fr.concat(line(1, -1), [P(tx, yt, -tz), P(-tx, yt, -tz)], line(-1, -1, true)); japan_poly(o, fr, c.roof);
  var sd = []; for (i = 0; i <= n; i++) sd.push(eR(i / n)); sd = sd.concat(line(1, 1), [P(tx, yt, tz), P(tx, yt, -tz)], line(1, -1, true)); japan_poly(o, sd, c.side);
  o.save(); japan_poly(o, fr); o.clip(); o.strokeStyle = c.line; o.lineWidth = 0.55 * s; o.beginPath(); var nt = Math.round(rx / (1.5 * s));
  for (i = 1; i < nt; i++) { u = i / nt; e = eF(u); var x0 = -rx + 2 * rx * u; y0 = ye + lift * Math.pow(Math.abs(2 * u - 1), 3); o.moveTo(e[0], e[1]);
    for (k = 1; k <= 6; k++) { t = k / 6; p = P(x0 + (-tx + 2 * tx * u - x0) * t, y0 + (yt - y0) * Math.pow(t, 1.6), -rz + (rz - tz) * t); o.lineTo(p[0], p[1]); } } o.stroke(); o.restore();
  o.save(); japan_poly(o, sd); o.clip(); o.strokeStyle = c.line; o.lineWidth = 0.55 * s; o.beginPath(); nt = Math.round(rz / (1.5 * s));
  for (i = 1; i < nt; i++) { u = i / nt; e = eR(u); var z0 = -rz + 2 * rz * u; y0 = ye + lift * Math.pow(Math.abs(2 * u - 1), 3); o.moveTo(e[0], e[1]);
    for (k = 1; k <= 6; k++) { t = k / 6; p = P(rx + (tx - rx) * t, y0 + (yt - y0) * Math.pow(t, 1.6), z0 + (-tz + 2 * tz * u - z0) * t); o.lineTo(p[0], p[1]); } } o.stroke(); o.restore();
  A = []; B = []; for (i = 0; i <= n; i++) { A.push(eF(i / n)); B.unshift(eF(i / n, -f)); } japan_poly(o, A.concat(B), c.fas);
  A = []; B = []; for (i = 0; i <= n; i++) { A.push(eR(i / n)); B.unshift(eR(i / n, -f)); } japan_poly(o, A.concat(B), c.fasS);
  if (c.dot) { o.fillStyle = c.dot; for (i = 1; i < nr; i++) { var q = eF(i / nr, -f * 0.55); o.fillRect(q[0] - 0.5 * s, q[1] - 0.45 * s, 1 * s, 0.9 * s); } }
  [[-1, -1], [1, -1], [1, 1]].forEach(function (h) { japan_path(o, line(h[0], h[1]), c.ridge, 1.9 * s); });
  japan_path(o, line(-1, -1).map(function (p) { return [p[0] - 0.4 * s, p[1] - 0.5 * s]; }), c.hl, 0.6 * s);
  return [eF(0, -f), eF(1, -f), eR(1, -f)]; }

// the five-storey pagoda
function japan_paintPagoda(o, G, dk, hill, lights) {
  var s = G.s, cx = G.x, by = G.y, kx = 0.42, ky = 0.11, K = japan_tone(dk, 0), i, q, sp, r1, r2;
  var P = function (X, Y, Z) { return [cx + X + Z * kx, by - Y - Z * ky]; };
  var RED = '#D8432C', PL = '#F7EFDF', WOOD = '#4A2C26', ROOF = '#58627C', GOLD = '#E2B04A';
  var rc = {roof: K(ROOF), side: K(ROOF, 0.34), line: dk ? 'rgba(6,6,20,0.35)' : 'rgba(20,24,44,0.3)', ridge: K('#343A50'), hl: dk ? 'rgba(190,200,255,0.18)' : 'rgba(255,255,255,0.35)',
    fas: K(RED), fasS: K(RED, 0.32), under: K('#7A2C22', 0.2), underS: K('#7A2C22', 0.42), raft: K('#3A1612'), dot: K('#F2D488', 0.15)};
  var box = function (x0, x1, y0, y1, z0, z1, cf, cs, ct) { japan_poly(o, [P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0)], cf); japan_poly(o, [P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0)], cs);
    if (ct) japan_poly(o, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], ct); };
  var sil = [[44, 0], [44, 6]], Y = 6 * s, a, bh, R, an, yt, Yb, top, st = [];
  for (i = 0; i < 5; i++) { a = (62 - i * 7.4) / 2; bh = i ? 21 : 27; R = a + (i ? 23 : 26); var yy = Y / s; sil.push([a + 3, yy], [a + 2, yy + bh + 4.6], [R + 3, yy + bh + 4.6 + 6.4], [a - 6, yy + bh + 23.6]); st.push(Y); Y += (bh + 23.6) * s; }
  sil.push([6, Y / s], [3, Y / s + 10], [1, Y / s + 64]);
  var a0 = 44 * s; box(-a0, a0, -6 * s, 6 * s, -a0, a0, K('#CFC6B8'), K('#CFC6B8', 0.3), K('#E4DCCE'));
  o.strokeStyle = K('#9A9284'); o.lineWidth = 0.5 * s; o.beginPath(); for (i = -3; i <= 3; i++) { r1 = P(i * a0 / 3.5, -6 * s, -a0); r2 = P(i * a0 / 3.5, 6 * s, -a0); o.moveTo(r1[0], r1[1]); o.lineTo(r2[0], r2[1]); } o.stroke();
  for (i = 0; i < 3; i++) box(-12 * s, 12 * s, -6 * s, (2 - i * 4) * s, -a0 - (i + 1) * 3 * s, -a0 - i * 3 * s, K('#D8D0C2'), K('#D8D0C2', 0.3), K('#ECE6DA'));
  for (i = 0; i < 5; i++) {
    Y = st[i]; a = (62 - i * 7.4) / 2 * s; bh = (i ? 21 : 27) * s; R = a + (i ? 23 : 26) * s; an = i < 4 ? (62 - (i + 1) * 7.4) / 2 * s + 3.4 * s : 7 * s; yt = Y + bh; Yb = yt + 4.6 * s; top = Yb + 19 * s;
    if (i) box(-a - 3 * s, a + 3 * s, Y, Y + 1.6 * s, -a - 3 * s, a + 3 * s, K(RED, 0.25), K(RED, 0.5), K('#8A5040'));
    var b0 = Y + (i ? 1.6 * s : 0), aa = a;
    box(-a, a, b0, yt, -a, a, K(RED), K(RED, 0.34));
    [[-a + 1.8 * s, -a / 3 - 1.3 * s], [a / 3 + 1.3 * s, a - 1.8 * s]].forEach(function (q) { japan_poly(o, [P(q[0], b0 + 2.6 * s, -aa), P(q[1], b0 + 2.6 * s, -aa), P(q[1], yt - 3.6 * s, -aa), P(q[0], yt - 3.6 * s, -aa)], K(PL));
      japan_poly(o, [P(aa, b0 + 2.6 * s, q[0]), P(aa, b0 + 2.6 * s, q[1]), P(aa, yt - 3.6 * s, q[1]), P(aa, yt - 3.6 * s, q[0])], K(PL, 0.3));
      japan_poly(o, [P(q[0], b0 + 2.6 * s, -aa), P(q[1], b0 + 2.6 * s, -aa), P(q[1], b0 + 3.4 * s, -aa), P(q[0], b0 + 3.4 * s, -aa)], K(PL, 0.18)); });
    japan_poly(o, [P(-a / 3 + 1.3 * s, b0 + 0.4 * s, -a), P(a / 3 - 1.3 * s, b0 + 0.4 * s, -a), P(a / 3 - 1.3 * s, yt - 3.6 * s, -a), P(-a / 3 + 1.3 * s, yt - 3.6 * s, -a)], K(WOOD));
    japan_poly(o, [P(a, b0 + 0.4 * s, -a / 3 + 1.3 * s), P(a, b0 + 0.4 * s, a / 3 - 1.3 * s), P(a, yt - 3.6 * s, a / 3 - 1.3 * s), P(a, yt - 3.6 * s, -a / 3 + 1.3 * s)], K(WOOD, 0.3));
    o.fillStyle = K(GOLD, 0.15); for (var dr = 0; dr < 4; dr++) for (var dc = 0; dc < 4; dc++) { sp = P(-a / 3 + 1.3 * s + (dc + 0.5) * (2 * a / 3 - 2.6 * s) / 4, b0 + 0.4 * s + (dr + 0.6) * (bh - 4.4 * s) / 4.2, -a); o.fillRect(sp[0] - 0.35 * s, sp[1] - 0.35 * s, 0.7 * s, 0.7 * s); }
    japan_path(o, [P(0, b0 + 0.4 * s, -a), P(0, yt - 3.6 * s, -a)], K('#24140F'), 0.5 * s);
    if (i === 0) lights.push([P(0, b0, -a)[0], P(0, b0 + bh * 0.4, -a)[1], 12 * s]);
    var g = o.createLinearGradient(0, P(0, yt, -a)[1], 0, P(0, yt - bh * 0.55, -a)[1]); g.addColorStop(0, dk ? 'rgba(6,4,20,0.55)' : 'rgba(50,14,20,0.42)'); g.addColorStop(1, 'rgba(50,14,20,0)');
    o.fillStyle = g; japan_poly(o, [P(-a, yt - bh * 0.55, -a), P(a, yt - bh * 0.55, -a), P(a, yt - bh * 0.55, a), P(a, yt, a), P(a, yt, -a), P(-a, yt, -a)]); o.fill();
    if (i) { var ra = a + 3 * s, rh = 4.4 * s; o.strokeStyle = K(RED, 0.1); o.lineWidth = 0.7 * s; o.beginPath();
      for (q = -ra; q <= ra + 0.1; q += 2.6 * s) { r1 = P(q, Y + 1.6 * s, -ra); r2 = P(q, Y + rh, -ra); o.moveTo(r1[0], r1[1]); o.lineTo(r2[0], r2[1]); } o.stroke();
      o.strokeStyle = K(RED, 0.4); o.beginPath(); for (q = -ra; q <= ra + 0.1; q += 2.6 * s) { r1 = P(ra, Y + 1.6 * s, q); r2 = P(ra, Y + rh, q); o.moveTo(r1[0], r1[1]); o.lineTo(r2[0], r2[1]); } o.stroke();
      japan_path(o, [P(ra, Y + rh, ra), P(ra, Y + rh, -ra)], K(RED, 0.4), 1.1 * s); japan_path(o, [P(-ra, Y + rh, -ra), P(ra, Y + rh, -ra)], K(RED), 1.1 * s); }
    box(-a - 1.6 * s, a + 1.6 * s, yt, Yb, -a - 1.6 * s, a + 1.6 * s, K(RED, 0.4), K(RED, 0.58));
    o.fillStyle = K('#EACB86', 0.42); var nb = Math.round(a / (2.4 * s)); for (q = 0; q <= nb; q++) { var bx = -a - 1 * s + q * (2 * a + 2 * s) / nb; sp = P(bx, Yb - 1.6 * s, -a - 1.6 * s); o.fillRect(sp[0] - 0.7 * s, sp[1], 1.4 * s, 1.1 * s); sp = P(bx, yt + 1.6 * s, -a - 1.6 * s); o.fillRect(sp[0] - 0.5 * s, sp[1], 1 * s, 1 * s); }
    var tips = japan_hip(o, P, R, R, Yb + 1.4 * s, an, an, top, (i ? 5.4 : 6.4) * s, 2.4 * s, a + 1.6 * s, a + 1.6 * s, Yb, s, rc);
    tips.forEach(function (t) { japan_path(o, [t, [t[0], t[1] + 2.4 * s]], K('#3A3020'), 0.4 * s); o.fillStyle = K(GOLD, 0.1); o.beginPath(); o.moveTo(t[0] - 0.9 * s, t[1] + 4.6 * s); o.quadraticCurveTo(t[0], t[1] + 1.4 * s, t[0] + 0.9 * s, t[1] + 4.6 * s); o.closePath(); o.fill(); });
  }
  Y = top; box(-6 * s, 6 * s, Y - 1 * s, Y + 4 * s, -6 * s, 6 * s, K('#3E4258'), K('#3E4258', 0.35), K('#5A607A'));
  var m0 = P(0, Y + 4 * s, 0), m1 = P(0, Y + 56 * s, 0); japan_path(o, [m0, m1], K('#8A6A2A'), 1.5 * s); japan_path(o, [[m0[0] - 0.3 * s, m0[1]], [m1[0] - 0.3 * s, m1[1]]], K(GOLD), 0.6 * s);
  for (i = 0; i < 9; i++) { var rp = P(0, Y + (9 + i * 4.4) * s, 0), rr = (6.2 - i * 0.3) * s; o.fillStyle = K('#9A7428'); o.beginPath(); o.ellipse(rp[0], rp[1] + 0.3 * s, rr, rr * 0.3, 0, 0, 7); o.fill();
    o.fillStyle = K(GOLD); o.beginPath(); o.ellipse(rp[0] - 0.3 * s, rp[1], rr * 0.96, rr * 0.22, 0, Math.PI, 2 * Math.PI); o.fill(); }
  var fp = P(0, Y + 52 * s, 0); o.fillStyle = K(GOLD); o.beginPath(); o.moveTo(fp[0], fp[1] - 11 * s); o.quadraticCurveTo(fp[0] + 5 * s, fp[1] - 5 * s, fp[0] + 1 * s, fp[1]); o.lineTo(fp[0] - 1 * s, fp[1]); o.quadraticCurveTo(fp[0] - 5 * s, fp[1] - 5 * s, fp[0], fp[1] - 11 * s); o.fill();
  o.fillStyle = K('#F4D27A'); o.beginPath(); o.arc(fp[0] - 0.4 * s, fp[1] - 12.4 * s, 1.5 * s, 0, 7); o.fill(); }

// a round tree (or a blossoming cherry)
// the drum bridge over the river
function japan_bridgeGeo(B) { var S = B.S; return {Dw: 15 * S, kx: 0.32, ky: 0.46, T: 6 * S, RH: 13 * S, WL: -4 * S}; }
function japan_paintBridge(o, B, dk, shadow) {
  var S = B.S, x0 = B.x0, bL = B.x1 - B.x0, y0 = B.y, ah = B.ah, G = japan_bridgeGeo(B), Dw = G.Dw, kx = G.kx, ky = G.ky, T = G.T, RH = G.RH, WL = G.WL, K = japan_tone(dk, 0), i, u, a, b;
  var RED = '#DA452E', Yf = function (u) { return ah * (1 - Math.pow(2 * u - 1, 2)); };
  var Q = function (X, Y, Z) { return [x0 + X + Z * kx, y0 - Y - Z * ky]; }, U = function (u, dy, Z) { return Q(bL * u, Yf(u) + dy, Z); };
  var bot = function (u) { return Math.max(-1.2 * S, Yf(u) - T); }, n = 48, PU = [0.13, 0.25, 0.37, 0.5, 0.63, 0.75, 0.87], RU = [];
  for (i = 0; i <= 14; i++) RU.push(0.025 + i / 14 * 0.95);
  if (shadow) {
    var sp = function (u, dy, Z) { var Y = Yf(u) + dy; return Q(bL * u + Y * 0.3, WL, Z - Y * 0.5); }, A = [], Bk = [];
    for (i = 0; i <= n; i++) { A.push(sp(i / n, 0, 0)); Bk.unshift(sp(i / n, 0, Dw)); } o.fillStyle = dk ? 'rgba(4,4,24,0.3)' : 'rgba(24,46,90,0.2)'; japan_poly(o, A.concat(Bk)); o.fill();
    o.strokeStyle = o.fillStyle; o.lineWidth = 1.6 * S; A = []; for (i = 0; i <= n; i++) A.push(sp(0.02 + i / n * 0.96, RH, 0)); japan_path(o, A); o.stroke();
    o.lineWidth = 1.2 * S; o.beginPath(); RU.forEach(function (u) { var a = sp(u, 0, 0), b = sp(u, RH, 0); o.moveTo(a[0], a[1]); o.lineTo(b[0], b[1]); }); o.stroke();
    [[-7, 4], [bL / S - 4, bL / S + 8]].forEach(function (q) { var g = function (X, Y, Z) { return Q(X * S, Y * S, Z); }; japan_poly(o, [g(q[0], 0, -2.6 * S), g(q[1], 0, -2.6 * S), g(q[1], -2.2, -2.6 * S), g(q[0], -2.2, -2.6 * S)], K('#A79D8D')); japan_poly(o, [g(q[0], 0, -2.6 * S), g(q[1], 0, -2.6 * S), g(q[1], 0, Dw + 2 * S), g(q[0], 0, Dw + 2 * S)], K('#DDD5C8')); }); }
  PU.forEach(function (u) { var X = bL * u, top = Yf(u) - T, Z = Dw - 2 * S; if (top > WL + 1) japan_poly(o, [Q(X - 1.6 * S, WL, Z), Q(X + 1.6 * S, WL, Z), Q(X + 1.6 * S, top, Z), Q(X - 1.6 * S, top, Z)], K(RED, 0.55)); });
  var tieY = ah * 0.32, tie = function (Z, c, w) { var us = PU.filter(function (u) { return Yf(u) - T > tieY + 2 * S; }); if (us.length > 1) japan_path(o, [Q(bL * us[0] - 2 * S, tieY, Z), Q(bL * us[us.length - 1] + 2 * S, tieY, Z)], c, w); };
  tie(Dw - 2 * S, K(RED, 0.6), 1.6 * S);
  var rail = function (Z, c, cs, cap, hl) { var A, k;
    [2.6 * S, RH * 0.55].forEach(function (h) { A = []; for (k = 0; k <= n; k++) A.push(U(0.02 + k / n * 0.96, h, Z)); japan_path(o, A, cs, 1.1 * S); });
    RU.forEach(function (u, j) { var end = j === 0 || j === RU.length - 1, wd = (end ? 2 : 1.1) * S, X = bL * u, b = Yf(u), h = RH + (end ? 3.4 * S : 0.8 * S);
      japan_poly(o, [Q(X - wd, b, Z), Q(X + wd, b, Z), Q(X + wd, b + h, Z), Q(X - wd, b + h, Z)], c); japan_poly(o, [Q(X + wd * 0.3, b, Z), Q(X + wd, b, Z), Q(X + wd, b + h, Z), Q(X + wd * 0.3, b + h, Z)], cs);
      if (end) { var g = Q(X, b + h, Z); o.fillStyle = cap; o.beginPath(); o.moveTo(g[0] - 2.4 * S, g[1]); o.quadraticCurveTo(g[0] - 2.6 * S, g[1] - 3.2 * S, g[0], g[1] - 4.6 * S); o.quadraticCurveTo(g[0] + 2.6 * S, g[1] - 3.2 * S, g[0] + 2.4 * S, g[1]); o.closePath(); o.fill();
        o.beginPath(); o.arc(g[0], g[1] - 5.2 * S, 0.8 * S, 0, 7); o.fill(); } });
    A = []; for (k = 0; k <= n; k++) A.push(U(0.02 + k / n * 0.96, RH, Z)); japan_path(o, A, c, 2.2 * S); japan_path(o, A.map(function (p) { return [p[0], p[1] - 0.6 * S]; }), hl, 0.6 * S); };
  rail(Dw, K(RED, 0.36), K(RED, 0.52), K('#9A7A3A', 0.35), K(RED, 0.25));
  var top = [], far = []; for (i = 0; i <= n; i++) { top.push(U(i / n, 0, 0)); far.unshift(U(i / n, 0, Dw)); }
  japan_poly(o, top.concat(far), K('#A27454')); o.save(); japan_poly(o, top.concat(far)); o.clip();
  var gd = o.createLinearGradient(x0, 0, x0 + bL, 0); gd.addColorStop(0, 'rgba(255,240,220,0.18)'); gd.addColorStop(0.5, 'rgba(255,240,220,0)'); gd.addColorStop(0.52, 'rgba(30,10,20,0.08)'); gd.addColorStop(1, 'rgba(30,10,20,0.3)'); o.fillStyle = gd; o.fill();
  o.strokeStyle = K('#6A4636'); o.lineWidth = 0.5 * S; o.beginPath(); for (i = 1; i < 70; i++) { u = i / 70; a = U(u, 0, 0); b = U(u, 0, Dw); o.moveTo(a[0], a[1]); o.lineTo(b[0], b[1]); } o.stroke();
  o.strokeStyle = K('#5A3A2C'); o.lineWidth = 0.9 * S; o.beginPath(); for (i = 1; i < 26; i++) { u = i / 26; if (Math.abs(u - 0.5) < 0.17) continue; a = U(u, 0.4 * S, 0.4 * S); b = U(u, 0.4 * S, Dw - 0.4 * S); o.moveTo(a[0], a[1]); o.lineTo(b[0], b[1]); } o.stroke(); o.restore();
  var gA = [], gB = [], gs = 3.4 * S; for (i = 0; i <= n; i++) { u = i / n; gA.push(Q(bL * u, bot(u), 0)); gB.unshift(Q(bL * u, Math.max(-1.2 * S, Yf(u) - T - gs), 0.8 * S)); }
  japan_poly(o, gA.concat(gB), K('#6A2018', 0.25));
  o.fillStyle = K('#E8B070', 0.4); for (i = 1; i < 20; i++) { u = i / 20; if (Yf(u) - T - gs * 0.6 < WL) continue; var jp = U(u, -T - gs * 0.55, 0); o.fillRect(jp[0] - 0.6 * S, jp[1] - 0.6 * S, 1.2 * S, 1.2 * S); }
  PU.forEach(function (u) { var X = bL * u; if (Yf(u) - T < WL + 1) return; var f0 = Q(X - 3.2 * S, WL - 1 * S, -1 * S);
    japan_poly(o, [Q(X - 3.2 * S, WL - 1 * S, -1 * S), Q(X + 3.2 * S, WL - 1 * S, -1 * S), Q(X + 3.2 * S, WL + 2.2 * S, -1 * S), Q(X - 3.2 * S, WL + 2.2 * S, -1 * S)], K('#B8B0A2'));
    japan_poly(o, [Q(X - 3.2 * S, WL + 2.2 * S, -1 * S), Q(X + 3.2 * S, WL + 2.2 * S, -1 * S), Q(X + 3.2 * S, WL + 2.2 * S, 2.4 * S), Q(X - 3.2 * S, WL + 2.2 * S, 2.4 * S)], K('#D8D0C2'));
    japan_poly(o, [Q(X + 3.2 * S, WL - 1 * S, -1 * S), Q(X + 3.2 * S, WL - 1 * S, 2.4 * S), Q(X + 3.2 * S, WL + 2.2 * S, 2.4 * S), Q(X + 3.2 * S, WL + 2.2 * S, -1 * S)], K('#B8B0A2', 0.35));
    if (shadow) { o.strokeStyle = dk ? 'rgba(200,210,255,0.25)' : 'rgba(255,255,255,0.7)'; o.lineWidth = 0.6 * S; o.beginPath(); o.ellipse(f0[0] + 3.6 * S, f0[1] + 0.6 * S, 5.4 * S, 1.3 * S, 0, 0, 7); o.stroke(); }
    var bt = Yf(u) - T - gs * 0.4; japan_poly(o, [Q(X - 1.9 * S, WL + 2 * S, 0), Q(X + 1.9 * S, WL + 2 * S, 0), Q(X + 1.9 * S, bt, 0), Q(X - 1.9 * S, bt, 0)], K(RED, 0.08));
    japan_poly(o, [Q(X + 0.6 * S, WL + 2 * S, 0), Q(X + 1.9 * S, WL + 2 * S, 0), Q(X + 1.9 * S, bt, 0), Q(X + 0.6 * S, bt, 0)], K(RED, 0.38));
    var gg = o.createLinearGradient(0, Q(0, bt, 0)[1], 0, Q(0, bt - 6 * S, 0)[1]); gg.addColorStop(0, 'rgba(40,10,10,0.4)'); gg.addColorStop(1, 'rgba(40,10,10,0)'); o.fillStyle = gg; japan_poly(o, [Q(X - 1.9 * S, bt - 6 * S, 0), Q(X + 1.9 * S, bt - 6 * S, 0), Q(X + 1.9 * S, bt, 0), Q(X - 1.9 * S, bt, 0)]); o.fill(); });
  tie(-0.2 * S, K(RED, 0.12), 1.8 * S);
  var bm = [], bb = []; for (i = 0; i <= n; i++) { bm.push(U(i / n, 0, 0)); bb.unshift(Q(bL * i / n, bot(i / n), 0)); } japan_poly(o, bm.concat(bb), K(RED));
  o.save(); japan_poly(o, bm.concat(bb)); o.clip(); var gb = o.createLinearGradient(x0, 0, x0 + bL, 0); gb.addColorStop(0, 'rgba(255,230,200,0.12)'); gb.addColorStop(0.5, 'rgba(0,0,0,0)'); gb.addColorStop(1, 'rgba(40,0,10,0.18)'); o.fillStyle = gb; o.fill(); o.restore();
  japan_path(o, bm, K('#F48A6A', dk ? 0.2 : 0), 0.7 * S); japan_path(o, bb.slice().reverse().map(function (p) { return [p[0], p[1] - 0.3 * S]; }), K('#7A2418'), 0.6 * S);
  o.fillStyle = K('#C8963A', 0.1); for (i = 0; i <= 8; i++) { u = 0.04 + i / 8 * 0.92; var cp = U(u, -T * 0.5, -0.1 * S); o.fillRect(cp[0] - 1.1 * S, cp[1] - T * 0.42, 2.2 * S, T * 0.84); }
  rail(-0.2 * S, K(RED), K(RED, 0.3), K('#C8963A', 0.05), K('#F48A6A', dk ? 0.2 : 0)); }

// Japan
ENGINES.japan = function (A, v, dk) {
  var W = v.bw, H = v.bh, ph = !v.desk, S = A.S, C = A.C, M = A.moon, F = A.fuji, T0 = -99, i, gust = 0;
  var hx = japan_ctx();
  var skyClip = new Path2D(), hp = A.horizon; skyClip.moveTo(hp[0][0], -60); hp.forEach(function (p) { skyClip.lineTo(p[0], p[1]); }); skyClip.lineTo(hp[hp.length - 1][0], -60); skyClip.closePath();
  var river = new Path2D(japan_pg(A.river)), snow = new Path2D(japan_pg(F.snow)), fuji = new Path2D(japan_pg(F.body.concat([[F.body[F.body.length - 1][0], F.base], [F.body[0][0], F.base]])));
  var haloM = japan_rg('rgba(164,154,240,0.4)', [0.5, 0.14]), offFuji = new Path2D(rect(-99, -99, W + 198, H + 198)); offFuji.addPath(fuji);
  var glowM = japan_rg(dk ? 'rgba(255,236,200,0.5)' : 'rgba(255,255,255,0.4)', [0.3, 0.22]), lanG = japan_rg(dk ? 'rgba(255,170,90,0.75)' : 'rgba(255,200,140,0.4)', [0.3, 0.3]);
  var moonSpr = japan_sprite(M[2] * 2.2, M[2] * 2.2, 2, function (o) { var r = M[2], g = o.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r); g.addColorStop(0, '#FFFFF6'); g.addColorStop(0.75, '#FFF2D0'); g.addColorStop(1, '#F4DCA4'); o.fillStyle = g; o.beginPath(); o.arc(0, 0, r, 0, 7); o.fill();
    o.fillStyle = 'rgba(214,190,140,0.3)'; [[-0.3, -0.2, 0.2], [0.28, 0.22, 0.16], [0.05, -0.45, 0.1], [-0.15, 0.42, 0.12]].forEach(function (q) { o.beginPath(); o.arc(q[0] * r, q[1] * r, q[2] * r, 0, 7); o.fill(); }); });
  var CLDS = [[[-84, 8, 11], [-66, 2, 16], [-44, -4, 19], [-18, -9, 23], [8, -4, 20], [32, 3, 17], [52, 7, 14], [74, 9, 11], [92, 12, 7]], [[-94, 12, 7], [-76, 8, 11], [-54, 5, 13], [-34, 0, 17], [-8, -3, 20], [20, -10, 24], [48, -2, 19], [70, 6, 13], [86, 10, 9]]].map(function (p) { return japan_sprite(260, 74, 1.6, function (o) {
      var body = new Path2D('M-118,20Q-92,12 -64,3L56,3Q92,13 116,20Q80,24 0,23.4Q-84,24 -118,20Z'), top = new Path2D(); p.forEach(function (q) { body.moveTo(q[0] + q[2], q[1]); body.arc(q[0], q[1], q[2], 0, 7); top.moveTo(q[0] + q[2] * 0.7, q[1] - q[2] * 0.2); top.arc(q[0] - q[2] * 0.12, q[1] - q[2] * 0.16, q[2] * 0.78, 0, 7); });
      o.beginPath(); o.rect(-130, -37, 260, 60.4); o.clip(); var g = o.createLinearGradient(0, -24, 0, 24); g.addColorStop(0, dk ? '#8780BC' : '#FFFFFF'); g.addColorStop(0.5, dk ? '#69649F' : '#F1F2F9'); g.addColorStop(1, dk ? '#464382' : '#CBD8EC'); o.fillStyle = g; o.fill(body);
      g = o.createLinearGradient(0, -30, 0, 13); g.addColorStop(0, dk ? 'rgba(178,170,222,0.75)' : 'rgba(255,255,255,1)'); g.addColorStop(0.55, dk ? 'rgba(168,160,214,0.35)' : 'rgba(255,255,255,0.85)'); g.addColorStop(1, dk ? 'rgba(168,160,214,0)' : 'rgba(255,255,255,0)'); o.fillStyle = g; o.fill(top); }); });
  var clouds = [0, 1, 2].map(function (k) { return {x: F.x - F.bw * 0.8 + hash(k + 3) * F.bw * 1.8, y: F.top + F.hf * (0.32 + k * 0.1), s: (ph ? 0.6 : 1) * (0.75 + hash(k + 7) * 0.5), v: (5 + hash(k + 5) * 6) * (ph ? 0.6 : 1)}; });
  var BR = A.branch, flowerCols = dk ? ['#D896BA', '#E8B0CC', '#C47EA8'] : ['#F7B4C8', '#FFD0DE', '#F29CB8'];
  function branchSprite(len, seed) { var sc = 2;
    return japan_sprite(len * 2.3, len * 1.0, sc, function (o) { o.translate(-len * 1.15, -len * 0.3);
      var B = japan_branch(len, seed, S); o.fillStyle = C.trunk; o.fill(new Path2D(B.wood)); o.lineCap = 'round'; o.strokeStyle = C.trunkL; o.globalAlpha = 0.7; o.lineWidth = 1.6 * S; o.stroke(new Path2D(B.light)); o.globalAlpha = 1; o.fillStyle = C.lf; o.fill(new Path2D(B.lf));
      B.fl.forEach(function (d, i) { o.fillStyle = C.fl[i]; o.fill(new Path2D(d)); }); o.fillStyle = C.fl[2]; o.fill(new Path2D(B.bd)); o.globalAlpha = 0.8; o.strokeStyle = C.fc; o.lineWidth = 0.6 * S; o.stroke(new Path2D(B.st)); o.globalAlpha = 1; o.fillStyle = C.fc; o.fill(new Path2D(B.ce));
    }); }
  var branches = [{x: BR.x, y: BR.y, len: BR.len, ang: 0.1, ph: 0, spr: branchSprite(BR.len, 11)}];
  if (!ph) branches.push({x: W + 12, y: -4, len: BR.len * 0.6, ang: Math.PI - 0.5, ph: 2, flip: true, spr: branchSprite(BR.len * 0.6, 29)});
  var fall = [], floatP = [], N = ph ? 22 : 42, trees = A.trees;
  function newPetal(top) { var tr = trees[Math.floor(Math.random() * trees.length)], fromBr = Math.random() < 0.45;
    var x = fromBr ? BR.x + Math.random() * BR.len : tr[0] + (Math.random() - 0.5) * tr[2] * 2, y = fromBr ? BR.y + Math.random() * BR.len * 0.25 : tr[1] + (Math.random() - 0.5) * tr[3];
    if (top) { x = Math.random() * W * 0.8; y = -10 - Math.random() * H * 0.3; }
    return {x: x, y: y, vx: 10 + Math.random() * 16, vy: 12 + Math.random() * 12, s: (ph ? 3 : 4) * S * (0.7 + Math.random() * 0.6), ph: Math.random() * 6.28, sp: 1 + Math.random() * 2, c: flowerCols[Math.floor(Math.random() * 3)], land: H * (0.82 + Math.random() * 0.16)}; }
  for (i = 0; i < N; i++) { var p0 = newPetal(i % 2 === 0); p0.y = Math.random() * H; p0.x = Math.random() * W; fall.push(p0); }
  for (i = 0; i < (ph ? 5 : 9); i++) floatP.push({x: A.U[Math.floor(hash(i + 2) * A.U.length)][0] + 30, y: A.U[Math.floor(hash(i + 2) * A.U.length)][1] + 14 + hash(i) * 30, age: hash(i + 5) * 10, s: (ph ? 3 : 4) * S, c: flowerCols[i % 3], rot: hash(i) * 6});
  var her = {x: A.heron[0], y: A.heron[1], dir: -1, step: 0, peck: 0, next: 4};
  function heron(c, t) { var s = (ph ? 0.4 : 0.5) * S, x = her.x, y = her.y, ph2 = Math.sin(her.step * 3.2), pk = japan_ease(Math.min(1, her.peck * 2)) * japan_ease(Math.min(1, (1 - her.peck) * 3)), d = her.dir;
    c.save(); c.translate(x, y); c.scale(d, 1); c.lineCap = 'round'; c.lineJoin = 'round';
    var grey = dk ? '#7A7C9A' : '#9AA2B4', dgrey = dk ? '#4E5070' : '#6A7084', wht = dk ? '#C8C8DC' : '#F4F4F8', leg = dk ? '#8A8460' : '#C8B070';
    c.strokeStyle = leg; c.lineWidth = 1.6 * s; c.beginPath(); c.moveTo(-2 * s, -22 * s); c.lineTo(-3 * s + ph2 * 3 * s, 0); c.moveTo(1 * s, -22 * s); c.lineTo(2 * s - ph2 * 3 * s, -Math.max(0, ph2) * 3 * s); c.stroke();
    c.fillStyle = grey; c.beginPath(); c.moveTo(-14 * s, -24 * s); c.quadraticCurveTo(-4 * s, -40 * s, 8 * s, -34 * s); c.quadraticCurveTo(6 * s, -22 * s, -4 * s, -21 * s); c.closePath(); c.fill();
    c.fillStyle = dgrey; c.beginPath(); c.moveTo(-12 * s, -27 * s); c.quadraticCurveTo(-2 * s, -36 * s, 6 * s, -32 * s); c.quadraticCurveTo(0, -27 * s, -12 * s, -27 * s); c.fill();
    var hx2 = 10 * s + pk * 10 * s, hy = -52 * s + pk * 46 * s;
    c.strokeStyle = wht; c.lineWidth = 3.4 * s; c.beginPath(); c.moveTo(6 * s, -33 * s); c.bezierCurveTo(14 * s, -38 * s - pk * 2 * s, 2 * s + pk * 12 * s, -44 * s + pk * 30 * s, hx2, hy); c.stroke();
    c.fillStyle = wht; c.beginPath(); c.ellipse(hx2 + 1 * s, hy, 3.4 * s, 2.6 * s, 0.2 + pk * 1.2, 0, 7); c.fill();
    c.strokeStyle = '#E2B040'; c.lineWidth = 1.8 * s; c.beginPath(); c.moveTo(hx2 + 3 * s, hy); c.lineTo(hx2 + 3 * s + Math.cos(0.15 + pk * 1.3) * 11 * s, hy + Math.sin(0.15 + pk * 1.3) * 11 * s); c.stroke();
    c.strokeStyle = '#22202C'; c.lineWidth = 1.2 * s; c.beginPath(); c.moveTo(hx2 - 1 * s, hy - 1.6 * s); c.lineTo(hx2 - 9 * s, hy - 3 * s + pk * 4 * s); c.stroke();
    c.fillStyle = '#22202C'; c.beginPath(); c.arc(hx2 + 1.6 * s, hy - 0.6 * s, 0.8 * s, 0, 7); c.fill();
    c.restore(); }
  var K = A.koi, nightC = function (c) { return dk ? mix(c, '#1E2148', 0.4) : c; }, koiCols = [[dk ? '#4A4A64' : '#2E2E3E', nightC('#E8E4F0')], [nightC('#D8402E'), nightC('#FFE0D0')], [nightC('#3A78C8'), nightC('#E0F0FF')]];
  function carp(c, x, y, L, hgt, cols, t, ph3) { var n = 14, up = [], lo = [], k;
    for (k = 0; k <= n; k++) { var u = k / n, wv = Math.sin(t * 4.4 - u * 5 + ph3) * hgt * 0.45 * u + u * hgt * 0.5 * (0.6 + 0.4 * Math.sin(t * 0.7 + ph3)), w = hgt * 0.5 * (1 - 0.25 * u) * (0.85 + 0.15 * Math.sin(t * 6 - u * 7 + ph3)); up.push([x + u * L, y + wv - w]); lo.unshift([x + u * L, y + wv + w]); }
    var tw = Math.sin(t * 4.4 - 5 + ph3) * hgt * 0.45 + hgt * 0.5, tx = x + L;
    c.fillStyle = cols[0]; c.beginPath(); c.moveTo(up[0][0], up[0][1]); up.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.lineTo(tx + hgt * 0.5, y + tw - hgt * 0.7); c.lineTo(tx + hgt * 0.15, y + tw); c.lineTo(tx + hgt * 0.5, y + tw + hgt * 0.7); lo.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.closePath(); c.fill();
    c.strokeStyle = cols[1]; c.globalAlpha = 0.55; c.lineWidth = Math.max(0.8, hgt * 0.08); c.beginPath(); for (k = 3; k < n; k += 2) { c.moveTo(up[k][0], up[k][1] + hgt * 0.2); c.quadraticCurveTo(up[k][0] + hgt * 0.25, (up[k][1] + lo[n - k][1]) / 2, lo[n - k][0], lo[n - k][1] - hgt * 0.2); } c.stroke(); c.globalAlpha = 1;
    c.fillStyle = cols[1]; c.beginPath(); c.arc(x + hgt * 0.45, y - hgt * 0.05, hgt * 0.26, 0, 7); c.fill(); c.fillStyle = '#1A1820'; c.beginPath(); c.arc(x + hgt * 0.45, y - hgt * 0.05, hgt * 0.13, 0, 7); c.fill();
    c.strokeStyle = cols[1]; c.lineWidth = Math.max(1, hgt * 0.1); c.beginPath(); c.moveTo(x + 0.5, y - hgt * 0.5); c.lineTo(x + 0.5, y + hgt * 0.5); c.stroke(); }
  function koinobori(c, t) { var x = K[0], y0 = K[1], h = K[2], s = h / 120;
    c.strokeStyle = dk ? '#2A2830' : '#5A4A40'; c.lineWidth = 2.4 * s; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 - h); c.stroke();
    c.fillStyle = nightC('#E6B23A'); c.beginPath(); c.arc(x, y0 - h - 3 * s, 3 * s, 0, 7); c.fill();
    c.save(); c.translate(x, y0 - h + 3 * s); c.rotate(t * 3); c.strokeStyle = nightC('#E6B23A'); c.lineWidth = 1.2 * s; for (var k = 0; k < 4; k++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(-5 * s, 0); c.lineTo(5 * s, 0); c.stroke(); } c.restore();
    ['#3A78C8', '#F2F2F2', '#D8402E', '#F2C23A', '#3A9A5A'].forEach(function (col, k) { c.strokeStyle = nightC(col); c.lineWidth = 2.4 * s; c.beginPath(); for (var j = 0; j <= 10; j++) { var u = j / 10, xx = x + u * 34 * s, yy = y0 - h + 9 * s + k * 2.3 * s + Math.sin(t * 5 - u * 6 + k * 0.3) * 3 * s * u + u * 4 * s; if (j) c.lineTo(xx, yy); else c.moveTo(xx, yy); } c.stroke(); });
    carp(c, x + 1, y0 - h + 26 * s, 46 * s, 12 * s, koiCols[0], t, 0); carp(c, x + 1, y0 - h + 46 * s, 38 * s, 10 * s, koiCols[1], t, 1.1); carp(c, x + 1, y0 - h + 63 * s, 31 * s, 8 * s, koiCols[2], t, 2.3); }
  var DK = hiK(1), HS = A.hills, TN = A.town, lit = {lamps: []}, pagLights = [];
  var aboveHills = new Path2D(japan_pg(HS.fh1.concat([[HS.fh1[HS.fh1.length - 1][0], -100], [HS.fh1[0][0], -100]])));
  var hillP = new Path2D(japan_pg(HS.HL.concat([[HS.hx1 + 30, H + 10], [-60, H + 10]])));
  var hillsSpr = japan_deco(-60, 0, W + 120, HS.gy + 6, DK, function (o) {
    var sideFaces = function (pts, deep, shade, light) { for (var i = 1; i < pts.length - 1; i++) { if (!(pts[i][1] <= pts[i - 1][1] && pts[i][1] < pts[i + 1][1])) continue;
        var j = i, k = i, pk = pts[i]; while (j < pts.length - 1 && pts[j + 1][1] >= pts[j][1]) j++; while (k > 0 && pts[k - 1][1] >= pts[k][1]) k--;
        var g = o.createLinearGradient(0, pk[1], 0, pk[1] + deep); g.addColorStop(0, shade); g.addColorStop(1, shade.replace(/[\d.]+\)$/, '0)'));
        japan_poly(o, pts.slice(i, j + 1).concat([[pts[j][0], pts[j][1] + deep], [pk[0] + (pts[j][0] - pk[0]) * 0.3, pk[1] + deep * 1.2]])); o.fillStyle = g; o.fill();
        g = o.createLinearGradient(0, pk[1], 0, pk[1] + deep); g.addColorStop(0, light); g.addColorStop(1, light.replace(/[\d.]+\)$/, '0)'));
        japan_poly(o, pts.slice(k, i + 1).concat([[pk[0] - (pk[0] - pts[k][0]) * 0.15, pk[1] + deep * 1.2], [pts[k][0], pts[k][1] + deep]])); o.fillStyle = g; o.fill(); } };
    var f1 = HS.fh1, f2 = HS.fh2, above1 = new Path2D(japan_pg(f1.concat([[f1[f1.length - 1][0], -100], [f1[0][0], -100]]))), below1 = new Path2D(japan_pg(f1.concat([[f1[f1.length - 1][0], H], [f1[0][0], H]])));
    var notF = new Path2D(); notF.rect(-200, -200, W + 400, H + 400); notF.addPath(fuji);
    o.save(); o.clip(skyClip, 'evenodd'); o.clip(above1); o.clip(fuji); var gf = o.createLinearGradient(F.x - F.bw * 0.7, 0, F.x + F.bw * 0.8, 0);
    gf.addColorStop(0, dk ? 'rgba(190,190,255,0.08)' : 'rgba(255,255,255,0.14)'); gf.addColorStop(0.45, 'rgba(255,255,255,0)'); gf.addColorStop(0.6, 'rgba(20,30,80,0)'); gf.addColorStop(1, dk ? 'rgba(4,4,24,0.22)' : 'rgba(30,40,100,0.16)');
    o.fillStyle = gf; o.fillRect(-60, 0, W + 120, H); o.restore();

    o.save(); o.clip(skyClip, 'evenodd'); o.clip(below1); var gh = o.createLinearGradient(0, H * 0.48, 0, HS.gy); gh.addColorStop(0, dk ? 'rgba(140,150,220,0.08)' : 'rgba(255,255,240,0.16)'); gh.addColorStop(1, dk ? 'rgba(4,6,24,0.16)' : 'rgba(30,70,60,0.12)'); o.fillStyle = gh; o.fillRect(-60, 0, W + 120, H);
    var rr = japan_rs(77); for (var x = -40; x < W + 40; x += (ph ? 9 : 13) * S) { var y0 = japan_yAt(f1, x) + 5 * S, y1 = japan_yAt(f2, x) + 6 * S; if (y1 < y0 + 4 * S) continue; var y = y0 + rr() * (y1 - y0), r = (3 + rr() * 2.4) * S * (0.7 + 0.5 * (y - y0) / Math.max(1, y1 - y0));
      o.fillStyle = dk ? 'rgba(6,8,28,0.18)' : 'rgba(30,70,60,0.18)'; o.beginPath(); o.ellipse(x + r * 0.35, y + r * 0.2, r * 1.2, r * 0.85, 0, 0, 7); o.ellipse(x - r * 0.9, y + r * 0.45, r * 0.8, r * 0.6, 0, 0, 7); o.fill();
      o.fillStyle = dk ? 'rgba(120,130,200,0.08)' : 'rgba(230,245,220,0.26)'; o.beginPath(); o.ellipse(x - r * 0.35, y - r * 0.3, r * 0.7, r * 0.5, 0, 0, 7); o.fill(); } o.restore();
    var band = new Path2D(japan_pg(f2.concat([[f2[f2.length - 1][0], HS.gy], [f2[0][0], HS.gy]]))), notHill = new Path2D(); notHill.rect(-200, -200, W + 400, H + 400); notHill.addPath(hillP);
    o.save(); o.clip(band); o.clip(notHill, 'evenodd'); f2.forEach(function (p) { o.fillStyle = dk ? 'rgba(4,6,24,0.16)' : 'rgba(20,60,50,0.18)'; o.beginPath(); o.ellipse(p[0] + 4 * S, p[1] + 5 * S, 5.6 * S, 5 * S, 0, 0, 7); o.fill();
      o.fillStyle = dk ? 'rgba(120,130,200,0.08)' : 'rgba(230,245,220,0.24)'; o.beginPath(); o.ellipse(p[0] - 2.6 * S, p[1] + 2.4 * S, 3 * S, 2.2 * S, 0, 0, 7); o.fill(); }); o.restore();
    o.globalCompositeOperation = 'destination-out'; o.fillStyle = '#000'; o.fill(new Path2D(HS.occ)); o.globalCompositeOperation = 'source-over'; });
  var PG = A.pagoda, ps = PG.s, pagSpr = japan_deco(PG.x - 92 * ps, A.ptop[1] - 8 * ps, 260 * ps, PG.y - A.ptop[1] + 26 * ps, DK, function (o) { japan_paintPagoda(o, PG, dk, hillP, pagLights); });
  var BRG = A.bridge; 
  // the town in front of and behind the carp pole; by night three times, with more and more lights lit
  var tx0 = W * 0.28, ty0 = H * (ph ? 0.488 : 0.466), town = (dk ? [0, 0.5, 1] : [0]).map(function (on) { return ['back', 'front'].map(function (part) { lit.lamps = []; return japan_deco(tx0, ty0, W + 60 - tx0, H * 0.94 - ty0, DK, function (o) { japan_town(japan_pen(o), TN, dk, W, H, S, ph, part, on, lit); }); }); });
  function townOn(c, i, t) { var u = dk ? Math.min(2, t / 1.3) : 0, k = Math.min(1, Math.floor(u)), a = japan_ease(u - k); deco(c, town[a < 1 ? k : k + 1][i]); if (a > 0 && a < 1) { c.save(); c.globalAlpha = a; deco(c, town[k + 1][i]); c.restore(); } }
  var BB = {x0: BRG[0], x1: BRG[1], y: BRG[2], ah: BRG[3] * 1.2, S: S}, BG = japan_bridgeGeo(BB), bReach = BB.ah + BG.RH;
  var bTop = BB.y - bReach - 8 * S - BG.Dw * BG.ky, bBot = BB.y + 12 * S + bReach * 0.3, bLeft = BB.x0 - 10 * S, bRight = BB.x1 + BG.Dw * BG.kx + bReach * 0.35 + 10 * S, yw = BB.y - BG.WL;
  var brSpr = japan_deco(bLeft, bTop, bRight - bLeft, bBot - bTop, DK, function (o) { japan_paintBridge(o, BB, dk, true); });
  var brRef = japan_deco(bLeft, yw, bRight - bLeft, yw - bTop, DK, function (o) { o.translate(0, 2 * yw); o.scale(1, -1); japan_paintBridge(o, BB, dk, false);
    o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-atop'; o.fillStyle = dk ? 'rgba(42,52,104,0.45)' : 'rgba(158,205,226,0.4)'; o.fillRect(0, 0, o.canvas.width, o.canvas.height);
    o.globalCompositeOperation = 'destination-in'; var g = o.createLinearGradient(0, 0, 0, o.canvas.height); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0.15)'); o.fillStyle = g; o.fillRect(0, 0, o.canvas.width, o.canvas.height); });
  function deco(c, cv) { c.drawImage(cv, cv.x0, cv.y0, cv.w, cv.h); }
  function bridgeRefl(c, t) { var k = brRef.width / brRef.w, st = 2 * S; c.save(); c.globalAlpha = dk ? 0.55 : 0.6;
    for (var yy = 0; yy < brRef.h; yy += st) { var off = Math.sin(t * 1.7 + (yw + yy) * 0.16) * (0.6 + yy / brRef.h * 2.2) * S, hh = Math.min(st, brRef.h - yy);
      c.drawImage(brRef, 0, yy * k, brRef.width, hh * k, brRef.x0 + off, brRef.y0 + yy, brRef.w, hh + 0.4); } c.restore(); }
  function lamps(c, t, list) { c.save(); c.globalCompositeOperation = 'lighter'; list.forEach(function (l, k) { japan_dot(c, lanG, l[0], l[1], l[2] * 6, 0.16 + 0.16 * flick(t, k * 1.3)); }); c.restore(); }
  var PL = A.paper, SL = A.stone;
  var toriiMask = (A.toriiPolys || []).map(function (p) { var m = new Path2D(); m.rect(-500, -500, W + 1000, H + 1000); m.addPath(new Path2D(japan_pg(p))); return m; });
  function behindTorii(c) { toriiMask.forEach(function (m) { c.clip(m, 'evenodd'); }); }
  function flag(c, t) { var F2 = A.flag, top = [], bot = [], k, u, wv = function (u2) { return Math.sin(u2 * Math.PI * 1.6 - t * 2.2) * 2.4 * S * u2; };
    for (k = 0; k <= 16; k++) { u = k / 16; top.push([F2[0] + F2[2] * u, F2[1] + wv(u)]); bot.unshift([F2[0] + F2[2] * u * (1 - 0.02 * Math.sin(t * 2.2)), F2[1] + F2[3] + wv(u)]); }
    var cl = new Path2D(japan_pg(top.concat(bot)));
    c.fillStyle = dk ? '#F4F2F8' : '#FFFFFF'; c.fill(cl); c.strokeStyle = dk ? 'rgba(20,16,40,0.35)' : 'rgba(80,70,70,0.22)'; c.lineWidth = 0.8; c.stroke(cl);
    c.fillStyle = dk ? '#D23A3A' : '#D8402E'; c.beginPath(); c.arc(F2[0] + F2[2] * 0.5, F2[1] + F2[3] * 0.5 + wv(0.5), F2[3] * 0.3, 0, 7); c.fill(); }
  function paperLantern(c, x, y, s, t, k) { var sw = Math.sin(t * 1.3 + k * 1.7) * 0.07 + Math.sin(t * 0.5 + k) * 0.04, L = 6 * s;
    c.save(); c.translate(x, y); c.rotate(sw); c.strokeStyle = '#2A2228'; c.lineWidth = 1 * s; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, L); c.stroke(); c.translate(0, L + 7 * s);
    var lit = dk ? 0.85 + 0.15 * flick(t, k * 1.9) : 0;
    var g = c.createLinearGradient(-6 * s, 0, 6 * s, 0); g.addColorStop(0, dk ? 'rgba(255,170,90,1)' : '#F2E6DA'); g.addColorStop(0.5, dk ? '#FFE6B0' : '#FFFAF2'); g.addColorStop(1, dk ? 'rgba(240,140,70,1)' : '#E6D6C6');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 5.4 * s, 7.4 * s, 0, 0, 7); c.fill();
    c.fillStyle = dk ? 'rgba(220,60,40,0.75)' : '#D8402E'; c.fillRect(-5 * s, -1.6 * s, 10 * s, 3.2 * s);
    c.strokeStyle = dk ? 'rgba(160,70,30,0.5)' : 'rgba(120,90,70,0.35)'; c.lineWidth = 0.6 * s; c.beginPath(); for (var j = -2; j <= 2; j++) { if (!j) continue; c.moveTo(-5.2 * s * Math.sqrt(1 - j * j / 9), j * 2.4 * s); c.lineTo(5.2 * s * Math.sqrt(1 - j * j / 9), j * 2.4 * s); } c.stroke();
    c.fillStyle = '#2A2228'; c.fillRect(-2.6 * s, -8.6 * s, 5.2 * s, 2 * s); c.fillRect(-2.6 * s, 6.8 * s, 5.2 * s, 2 * s);
    c.restore(); return lit; }
  var cranes = [];
  return {
    step: function (dt, t, f) {
      gust = Math.max(0, japan_env(t - T0, 0.4, 1.4, 4.5, 7.5));
      clouds.forEach(function (c) { c.x += c.v * dt * f.s; if (c.x > W + 200) c.x = -200; });
      her.next -= dt * f.s; if (her.peck > 0) { her.peck += dt * 0.7; if (her.peck >= 1) her.peck = 0; }
      else if (her.walk > 0) { her.walk -= dt * f.s; her.step += dt * f.s; her.x += her.dir * 6 * S * dt * f.s; if (Math.abs(her.x - A.heron[0]) > 40 * S) her.dir = her.x > A.heron[0] ? -1 : 1; }
      else if (her.next <= 0) { her.next = 3 + Math.random() * 4; if (Math.random() < 0.4) her.peck = 0.001; else { her.walk = 1.6 + Math.random() * 2; if (Math.random() < 0.3) her.dir = -her.dir; } }
      var wind = 1 + gust * 2.5;
      fall.forEach(function (p) { if (p.gust) { if (t < p.t0) return; var g2 = Math.max(gust, 0.25); p.x += (p.vx * g2 + Math.sin(t * p.sp + p.ph) * 70 * g2) * dt * f.s; p.y += (p.vy - p.lift * g2 + Math.cos(t * p.sp + p.ph) * 60 * g2) * dt * f.s; p.ph += dt * f.s * 1.2; }
        else { p.x += (p.vx * wind + Math.sin(t * p.sp + p.ph) * 14) * dt * f.s; p.y += (p.vy * (1 - gust * 0.5)) * dt * f.s; p.ph += dt * f.s * 0.6; }
        if (!p.gust && p.y > p.land && hx.isPointInPath(river, p.x, p.y)) { floatP.push({x: p.x, y: p.y, age: 0, s: p.s, c: p.c, rot: p.ph}); Object.assign(p, newPetal(false)); }
        else if (p.y > H + 20 || p.x > W + 30 || p.y < -H * 0.6) { if (p.gust) p.dead = true; else Object.assign(p, newPetal(Math.random() < 0.4)); } });
      fall = fall.filter(function (p) { return !p.dead; });
      floatP.forEach(function (p) { p.age += dt * f.s; p.x -= 9 * S * dt * f.s; p.y += 4.5 * S * dt * f.s; p.rot += dt * 0.2; });
      floatP = floatP.filter(function (p) { return p.age < 26 && hx.isPointInPath(river, p.x, p.y); });
      if (floatP.length < (ph ? 4 : 7) && Math.random() < dt * 0.4) { var j = Math.floor(Math.random() * A.U.length * 0.6); floatP.push({x: A.U[j][0] + 10, y: A.U[j][1] + 10 + Math.random() * 20, age: 0, s: (ph ? 3 : 4) * S, c: flowerCols[0], rot: Math.random() * 6}); }
      cranes.forEach(function (c) { c.x += c.v * dt * f.s; });
      cranes = cranes.filter(function (c) { return c.x < W + 160; });
    },
    draw: function (ca, cb, t, f) {
      var tt = t * f.s, T = t - T0, glowK = japan_env(T, 0.2, 2.2, 7, 10.5), k;
      // canvas A: the shading of the hills, the sky things over the mountain
      deco(ca, hillsSpr);
      ca.save(); ca.clip(skyClip, 'evenodd');
      if (dk) { var rise = japan_ease(Math.min(1, t / 14)), my = M[1] + H * 0.16 * (1 - rise);
        ca.save(); ca.clip(offFuji, 'evenodd'); ca.clip(aboveHills); japan_dot(ca, haloM, M[0], my, H * (ph ? 0.3 : 0.5), 1); ca.restore();
        ca.save(); ca.globalCompositeOperation = 'lighter'; japan_dot(ca, glowM, M[0], my, M[2] * 4, 0.55 + 0.05 * Math.sin(tt * 0.6)); ca.restore();
        ca.drawImage(moonSpr, M[0] - moonSpr.w / 2, my - moonSpr.h / 2, moonSpr.w, moonSpr.h); }
      if (glowK > 0) { ca.save(); ca.clip(aboveHills); ca.globalAlpha = glowK * (dk ? 0.42 : 0.55); var gg = ca.createLinearGradient(0, F.top, 0, F.ys + F.hf * 0.16); gg.addColorStop(0, 'rgba(255,120,150,0.75)'); gg.addColorStop(0.5, 'rgba(255,150,170,0.5)'); gg.addColorStop(1, 'rgba(255,190,200,0.15)'); ca.fillStyle = gg; ca.fill(snow); ca.globalAlpha = glowK * (dk ? 0.14 : 0.18); ca.fillStyle = '#F08AA6'; ca.fill(fuji); ca.restore(); }
      clouds.forEach(function (c, i) { ca.drawImage(CLDS[i % 2], c.x - 130 * c.s, c.y - 37 * c.s, 260 * c.s, 74 * c.s); });
      ca.restore();
      cranes.forEach(function (c) { var y = c.y + Math.sin(c.x * 0.01 + c.ph) * 10 * S, fl = Math.sin(tt * 4.2 + c.ph); japan_crane(ca, c.x, y, c.s, fl, dk); });
      deco(ca, pagSpr); if (dk) pagLights.forEach(function (l) { ca.save(); ca.globalCompositeOperation = 'lighter'; japan_dot(ca, lanG, l[0], l[1], l[2], 0.45 + 0.1 * flick(tt, 3)); ca.restore(); });
      townOn(ca, 0, t);
      koinobori(ca, tt);
      townOn(ca, 1, t); if (dk) lamps(ca, tt, lit.lamps);
      ca.save(); ca.clip(river);
      bridgeRefl(ca, tt);
      if (dk) { ca.save(); ca.globalCompositeOperation = 'lighter'; var top = A.U.reduce(function (m, p) { return Math.abs(p[0] - M[0]) < Math.abs(m[0] - M[0]) ? p : m; }, A.U[0])[1];
        for (k = 0; k < 14; k++) { var yy = top + 4 + k * 5 * S, w = M[2] * (0.9 + k * 0.08) * (0.6 + 0.4 * Math.sin(tt * 1.4 + k * 1.9)), xx = M[0] + Math.sin(tt * 0.9 + k) * 4; ca.fillStyle = 'rgba(255,236,190,' + Math.max(0, 0.42 - k * 0.025) * japan_ease(Math.min(1, t / 14)) + ')'; ca.fillRect(xx - w / 2, yy, w, 1.8 * S); } ca.restore(); }
      else { for (k = 0; k < 18; k++) { var gx = W * hash(k * 3.3), gy = H * (0.72 + hash(k * 7.1) * 0.28), ga = Math.max(0, Math.sin(tt * (0.8 + hash(k) * 0.8) + k * 2.1)); if (ga > 0.3) { ca.fillStyle = 'rgba(255,255,255,' + (ga - 0.3) * 1.2 + ')'; ca.beginPath(); ca.ellipse(gx, gy, 5 * S * ga, 1 * S, 0, 0, 7); ca.fill(); } } }
      floatP.forEach(function (p) { var a = Math.min(1, p.age * 2, (26 - p.age) / 4); ca.globalAlpha = a; ca.strokeStyle = dk ? 'rgba(200,210,255,0.35)' : 'rgba(255,255,255,0.6)'; ca.lineWidth = 0.8; ca.beginPath(); ca.ellipse(p.x, p.y + 1, p.s * 1.8 * (1 + (p.age % 3) * 0.3), p.s * 0.5, 0, 0, 7); ca.stroke(); ca.fillStyle = p.c; ca.save(); ca.translate(p.x, p.y); ca.rotate(p.rot); ca.scale(1, 0.55); japan_petal(ca, p.s); ca.restore(); }); ca.globalAlpha = 1;
      ca.save(); ca.globalAlpha = 0.25; ca.translate(0, her.y * 2 + 2); ca.scale(1, -1); heron(ca, tt); ca.restore();
      ca.strokeStyle = dk ? 'rgba(200,210,255,0.3)' : 'rgba(255,255,255,0.7)'; ca.lineWidth = 1; for (k = 0; k < 2; k++) { var ru = (tt * 0.5 + k * 0.5) % 1; ca.globalAlpha = 1 - ru; ca.beginPath(); ca.ellipse(her.x, her.y + 1, 6 * S + ru * 16 * S, 1.5 * S + ru * 3 * S, 0, 0, 7); ca.stroke(); } ca.globalAlpha = 1;
      ca.restore();
      deco(ca, brSpr);
      heron(ca, tt);
      // canvas B: lanterns, branches and falling petals over everything
      if (A.flag) flag(cb, tt);
      SL.forEach(function (l, k2) { if (!dk) return; if (l[3]) { cb.save(); behindTorii(cb); } cb.save(); cb.globalCompositeOperation = 'lighter'; japan_dot(cb, lanG, l[0], l[1], 14 * l[2], 0.7 + 0.2 * flick(tt, k2 + 5)); cb.fillStyle = 'rgba(255,200,120,0.8)'; cb.fillRect(l[0] - 3 * l[2], l[1] - 3 * l[2], 6 * l[2], 6 * l[2]); cb.restore(); if (l[3]) cb.restore(); });
      PL.forEach(function (p) { if (p[4]) { cb.save(); behindTorii(cb); } var lit = paperLantern(cb, p[0], p[1], p[2], tt, p[3]); if (lit > 0) { cb.save(); cb.globalCompositeOperation = 'lighter'; japan_dot(cb, lanG, p[0], p[1] + 13 * p[2], 24 * p[2], lit * 0.8); cb.restore(); } if (p[4]) cb.restore(); });
      branches.forEach(function (b) { var sw = (Math.sin(tt * 0.9 + b.ph) * 0.025 + Math.sin(tt * 2.1 + b.ph * 2) * 0.008) * f.a + gust * 0.05 * Math.sin(tt * 5 + b.ph); cb.save(); cb.translate(b.x, b.y); if (b.flip) { cb.scale(-1, 1); } cb.rotate((b.flip ? 0.42 : 0) + sw); cb.drawImage(b.spr, -b.spr.w / 2 + b.len * 1.15, -b.spr.h / 2 + b.len * 0.3, b.spr.w, b.spr.h); cb.restore(); });
      fall.forEach(function (p) { if (p.gust && t < p.t0) return; cb.save(); cb.translate(p.x, p.y); cb.rotate(p.ph * 0.7); cb.scale(Math.cos(p.ph * 2.2), 1); cb.fillStyle = p.c; japan_petal(cb, p.s); cb.restore(); });
    },
    finish: function (t) { T0 = t;
      for (var k = 0; k < (ph ? 70 : 140); k++) { var p = newPetal(false); p.gust = true; p.t0 = t + 0.3 + Math.random() * 1.6; p.vx = 50 + Math.random() * 70; p.vy = -10 + Math.random() * 20; p.lift = 25 + Math.random() * 45; p.sp = 1.5 + Math.random() * 2.5; p.s *= 1.1; fall.push(p); }
      var cy = F.top + F.hf * (ph ? 0.32 : 0.24), s = (ph ? 0.9 : 1.6) * S;
      cranes.push({x: -40, y: cy, v: (ph ? 70 : 130) * S, s: s, ph: 0}, {x: -210, y: cy + 50 * S, v: (ph ? 70 : 130) * S, s: s * 0.86, ph: 1.4}); }
  };
};
UIC.japan = {L: ['#34477A', '#22305A', 'rgba(255,252,252,0.86)', '#26233A', '#6A6478', '#C8442E', '#C8442E', '#D8607A', '#FFFFFF'], D: ['#2A2D5A', '#14183A', 'rgba(24,26,60,0.8)', '#F4F0FA', '#B9B4D6', '#F4A0B8', '#F4A0B8', '#F8C8A8', '#1A1838']};
// end of engines_japan.js

// engines_morocco.js
function setAnim(a) { ANIM = a; }
// buildScene at any size
// ---- founder themes: made by scripts/founder-scenes.js from pack-src/founder-scenes (don't edit by hand) ----
function buildSceneAt(theme, dk, bw, bh, desk) {
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var s = SCENES[theme](bw, bh, dk, SR(seed + (desk ? 7 : 13)));
  var u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0), sh = dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', ln = dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)';
  return {W: bw, H: bh, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: '-40 -40 ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf, ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'} :
      {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'}};
}
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, setScale: setScale, UIC: UIC};
})(),
(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function circ(x, y, r) { return 'M' + PT(x - r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + 2 * n1(r) + ' 0 a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + -2 * n1(r) + ' 0 '; }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + 2 * n1(rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + -2 * n1(rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function pline(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' '; }
function rotp(pts, cx, cy, ang) { var a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(function (p) { return [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]; }); }
function leaf(x, y, len, w, ang) { var pts = [], i; for (i = 0; i <= 12; i++) { var t = i / 12; pts.push([t * len, w * Math.sin(Math.PI * t) * (1 - 0.35 * t)]); } for (i = 11; i > 0; i--) { var u = i / 12; pts.push([u * len, -w * 0.7 * Math.sin(Math.PI * u) * (1 - 0.35 * u)]); } return poly(rotp(pts, x, y, ang)); }
// the same leaf, wound the same way as b7_blades' blades, so a leaf and grass in one path add up instead of cutting holes in each other
function rect(x, y, w, h) { return 'M' + PT(x, y) + ' h' + n1(w) + ' v' + n1(h) + ' h' + n1(-w) + ' Z '; }
function rrect(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); return 'M' + PT(x + r, y) + ' h' + n1(w - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(r) + ' v' + n1(h - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(r) + ' h' + n1(-(w - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(-r) + ' v' + n1(-(h - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(-r) + ' Z '; }
function seg(x1, y1, x2, y2) { return 'M' + PT(x1, y1) + ' L' + PT(x2, y2) + ' '; }
function spread(x0, y0, w, h, cw, ch, rnd, jit) { var nx = Math.max(1, Math.round(w / cw)), ny = Math.max(1, Math.round(h / ch)), gx = w / nx, gy = h / ny, out = []; for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var sh = (j % 2) ? gx * 0.25 : -gx * 0.25; out.push({x: x0 + (i + 0.5) * gx + sh * 0.6 + (rnd() - 0.5) * gx * jit, y: y0 + (j + 0.5) * gy + (rnd() - 0.5) * gy * jit, r: rnd(), q: rnd(), k: rnd(), i: i, j: j}); } return out; }
function ridge(W, base, waves, step, sharp) { var pts = []; for (var x = -60; x <= W + 60; x += step) { var y = base; for (var k = 0; k < waves.length; k++) { var w = waves[k], v = Math.sin(x / w[1] + w[2]); y += sharp ? w[0] * Math.abs(v) : w[0] * v; } pts.push([x, y]); } return pts; }
function E() { return {d: '', c: 'none'}; }
function S() { return {d: '', c: 'none', w: 1}; }
// Fills a..h, then the extra fills i..p (drawn after h, before the strokes), then strokes s and t
function Lay(blur) { return {blur: blur, a: E(), b: E(), c: E(), d: E(), e: E(), f: E(), g: E(), h: E(), i: E(), j: E(), k: E(), l: E(), m: E(), n: E(), o: E(), p: E(), s: S(), t: S()}; }
function add(L, k, d, c) { L[k].d += d; if (c) L[k].c = c; }
function stk(L, k, d, c, w) { L[k].d += d; if (c) L[k].c = c; if (w) L[k].w = w; }

var ANIM = null;
var SCENES = {};

// ---- quality kit (q_): drawing helpers for redrawn scenes. A layer's raw markup is drawn after its a..p, s and t slots, in the order it is added, with as many fills as needed ----
var q_base = 'q' + (typeof self !== 'undefined' ? (self.SBqn = (self.SBqn || 0) + 1).toString(36) : '') + 'z', q_num = 0;
function q_id() { return q_base + (++q_num); }
function q_p(L, d, c, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="' + c + '"' + (x ? ' ' + x : '') + '/>'; }
function q_k(L, d, c, w, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (x ? ' ' + x : '') + '/>'; }
// what a layer holds so far, as markup (its slots, then its raw markup), leaving it empty
function q_take(L) { var o = ''; 'abcdefghijklmnop'.split('').forEach(function (k) { if (L[k].d) { o += '<path d="' + L[k].d + '" fill="' + L[k].c + '"/>'; L[k] = E(); } }); ['s', 't'].forEach(function (k) { if (L[k].d) { o += '<path d="' + L[k].d + '" fill="none" stroke="' + L[k].c + '" stroke-width="' + L[k].w + '" stroke-linecap="round" stroke-linejoin="round"/>'; L[k] = S(); } }); o += L.raw || ''; L.raw = ''; return o; }
// everything in G goes under what L holds (G: a Lay(0) of its own, drawn with the q_ helpers); q_flat(L) turns L's slots into raw markup, so what is added next lies over them
function q_flat(L) { L.raw = q_take(L); }
function q_g(L, attrs, fn) { L.raw = (L.raw || '') + '<g ' + attrs + '>'; fn(); L.raw += '</g>'; }
function q_stops(st) { return st.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join(''); }
// a gradient in scene units: returns the fill to pass to q_p (or to add, for a slot of the same layer). stops: [[0, '#hex', opacity], ...]
function q_lin(L, x1, y1, x2, y2, st) { var i = q_id(); L.raw = (L.raw || '') + '<linearGradient id="' + i + '" gradientUnits="userSpaceOnUse" x1="' + n1(x1) + '" y1="' + n1(y1) + '" x2="' + n1(x2) + '" y2="' + n1(y2) + '">' + q_stops(st) + '</linearGradient>'; return 'url(#' + i + ')'; }
function q_rad(L, x, y, r, st, ky) { var i = q_id(); L.raw = (L.raw || '') + '<radialGradient id="' + i + '" gradientUnits="userSpaceOnUse" cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + n1(r) + '"' + (ky ? ' gradientTransform="translate(0 ' + n1(y * (1 - ky)) + ') scale(1 ' + ky + ')"' : '') + '>' + q_stops(st) + '</radialGradient>'; return 'url(#' + i + ')'; }
// a soft light with no edge (use it in place of a blurred disc). ky flattens it (light on the ground)
function q_glow(L, x, y, r, c, a, ky) { q_p(L, ell(x, y, r, r * (ky || 1)), q_rad(L, x, y, r, [[0, c, a], [0.18, c, a * 0.72], [0.4, c, a * 0.36], [0.68, c, a * 0.1], [1, c, 0]], ky)); }
// the sun or the moon in the sky's own background: a sharp disc (c: 'r,g,b', or '' for none) of radius r in a glow (g: 'r,g,b', a: how strong) that fades to nothing at R
function q_clip(L, d, fn) { var i = q_id(); L.raw = (L.raw || '') + '<clipPath id="' + i + '"><path d="' + d + '"/></clipPath>'; q_g(L, 'clip-path="url(#' + i + ')"', fn); }
// a smooth curve through points (closed or open), as path data
function q_smooth(p, closed) { var n = p.length, d = 'M' + PT(p[0][0], p[0][1]); function g(i) { return closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; }
  for (var i = 0; i < (closed ? n : n - 1); i++) { var a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2); d += 'C' + PT(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6) + ' ' + PT(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6) + ' ' + PT(c[0], c[1]); } return d + (closed ? 'Z ' : ' '); }
// a leafy outline: bumps of uneven size round an ellipse (foliage, bushes, moss)
function q_blob(x, y, rx, ry, rnd, n) { n = n || Math.max(7, Math.round((rx + ry) / 5)); var p = [], a = rnd() * 6.28, i; for (i = 0; i < n; i++) { a += Math.PI * 2 / n * (0.7 + rnd() * 0.6); var k = 0.86 + rnd() * 0.24; p.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
  p.sort(function (s, t) { return Math.atan2((s[1] - y) / ry, (s[0] - x) / rx) - Math.atan2((t[1] - y) / ry, (t[0] - x) / rx); });
  var d = 'M' + PT(p[0][0], p[0][1]); for (i = 0; i < n; i++) { var q = p[(i + 1) % n], o = p[i], l = Math.hypot(q[0] - o[0], q[1] - o[1]), r = n1(l * (0.52 + rnd() * 0.14)); d += 'A' + r + ' ' + r + ' 0 0 1 ' + PT(q[0], q[1]); } return d + 'Z '; }
// a broadleaf tree standing on (x, y), h tall. o: {trunk, trunkL, dark, mid, light, w (crown width / h), lean}. Light comes from the left unless o.sun = 1
function b7_blades(d, w0, w1) { var tk = d.match(/[MQqLl]|-?[\d.]+/g) || [], i = 0, x = 0, y = 0, out = ''; function num() { return parseFloat(tk[i++]); }
  function blade(x0, y0, cx, cy, x1, y1) { var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, a = w0 / 2, b = w1 / 2, m = (a + b) / 2;
    out += 'M' + PT(x0 - nx * a, y0 - ny * a) + ' Q' + PT(cx - nx * m, cy - ny * m) + ' ' + PT(x1 - nx * b, y1 - ny * b) + (b > 0.05 ? ' L' + PT(x1 + nx * b, y1 + ny * b) : '') + ' Q' + PT(cx + nx * m, cy + ny * m) + ' ' + PT(x0 + nx * a, y0 + ny * a) + ' Z '; }
  while (i < tk.length) { var c = tk[i++];
    if (c === 'M') { x = num(); y = num(); }
    else if (c === 'q') { var cx = x + num(), cy = y + num(), ex = x + num(), ey = y + num(); blade(x, y, cx, cy, ex, ey); x = ex; y = ey; }
    else if (c === 'Q') { var qx = num(), qy = num(), fx = num(), fy = num(); blade(x, y, qx, qy, fx, fy); x = fx; y = fy; }
    else if (c === 'l') { var lx = x + num(), ly = y + num(); blade(x, y, (x + lx) / 2, (y + ly) / 2, lx, ly); x = lx; y = ly; }
    else if (c === 'L') { var mx = num(), my = num(); blade(x, y, (x + mx) / 2, (y + my) / 2, mx, my); x = mx; y = my; } }
  return out; }
// Stars that would sit on top of a (see-through) cloud are left out
function pad(x, y, r, a0) { var pts = [[x, y]]; for (var i = 0; i <= 26; i++) { var a = a0 + 0.3 + i / 26 * (Math.PI * 2 - 0.6); pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } return poly(pts); }
// Koi seen from above. Half width of the body along its length (0 nose, 1 tail root), in body lengths
function italy_area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }
function italy_pg(p) { return p.length < 3 ? '' : poly(italy_area(p) < 0 ? p.slice().reverse() : p); }
function italy_e(x, y, rx, ry) { rx = +n1(rx); return 'M' + PT(+n1(x) - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + 2 * n1(rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + -2 * n1(rx) + ' 0 Z '; }
function italy_c(x, y, r) { return italy_e(x, y, r, r); }
// piecewise-linear lookup in a list of points sorted by coordinate a (0 = x, 1 = y)
function italy_lin(pts, v, a) { var b = 1 - a, n = pts.length; if (v <= pts[0][a]) return pts[0][b]; if (v >= pts[n - 1][a]) return pts[n - 1][b];
  for (var i = 1; i < n; i++) if (v <= pts[i][a]) { var f = (v - pts[i - 1][a]) / ((pts[i][a] - pts[i - 1][a]) || 1); return pts[i - 1][b] + (pts[i][b] - pts[i - 1][b]) * f; } return pts[n - 1][b]; }
// a window with a round arched top
function italy_arch(x, y, w, h) { var r = w / 2; return 'M' + PT(x, y + h) + ' L' + PT(x, y + r) + ' A' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + PT(x + w, y + r) + ' L' + PT(x + w, y + h) + ' Z '; }
// a dome (half ellipse) standing on (x, y), r wide, h tall, with a little point on top
function italy_dome(x, y, r, h) { var p = []; for (var i = 0; i <= 16; i++) { var a = Math.PI * i / 16; p.push([x - Math.cos(a) * r, y - Math.sin(a) * h - Math.pow(Math.sin(a), 12) * h * 0.08]); } return italy_pg(p); }
// the right-hand half of a dome (its shaded side)
function italy_domeR(x, y, r, h) { var p = [[x, y]]; for (var i = 8; i <= 16; i++) { var a = Math.PI * i / 16; p.push([x - Math.cos(a) * r, y - Math.sin(a) * h]); } return italy_pg(p); }
// a cypress: a tall slim flame from the ground (x, y)
function italy_cypress(x, y, h, w) { var p = []; for (var i = 0; i <= 10; i++) { var u = i / 10; p.push([x - w * Math.sin(Math.PI * Math.pow(u, 0.8)) * (1 - u * 0.25), y - u * h]); } for (i = 9; i > 0; i--) { u = i / 10; p.push([x + w * Math.sin(Math.PI * Math.pow(u, 0.8)) * (1 - u * 0.25), y - u * h]); } return italy_pg(p); }
// a bougainvillea clump
function italy_bougain(x, y, r, rnd) { var d = '', n = Math.max(4, Math.round(r * 0.9)); for (var i = 0; i < n; i++) { var a = rnd() * 6.28, q = Math.sqrt(rnd()) * r; d += italy_c(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.75, r * (0.18 + rnd() * 0.14)); } return d; }
// a tuft of scrub
function italy_tuft(x, y, r, k) { return italy_e(x, y, r * 1.3, r * 0.8) + italy_e(x - r * (0.8 + k * 0.4), y + r * 0.25, r * 0.85, r * 0.6) + italy_e(x + r * 0.9, y + r * 0.2, r * 0.75, r * 0.55); }
// a crescent moon (lit side to the lower left)
function italy_cres(x, y, r) { var qx = x + r * 0.42, qy = y - r * 0.3, qr = r * 0.86, p = [], i, a, q = [];
  for (i = 0; i <= 72; i++) { a = i / 72 * Math.PI * 2; var px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (Math.hypot(px - qx, py - qy) > qr) p.push([px, py, a]); }
  p.sort(function (m, n) { return ((m[2] - 5.66 + 6.283) % 6.283) - ((n[2] - 5.66 + 6.283) % 6.283); });
  for (i = 0; i <= 72; i++) { a = i / 72 * Math.PI * 2; var ix = qx + Math.cos(a) * qr, iy = qy + Math.sin(a) * qr; if (Math.hypot(ix - x, iy - y) < r) q.push([ix, iy, a]); }
  q.sort(function (m, n) { return ((n[2] - 5.66 + 6.283) % 6.283) - ((m[2] - 5.66 + 6.283) % 6.283); });
  return italy_pg(p.map(function (m) { return [m[0], m[1]]; }).concat(q.map(function (m) { return [m[0], m[1]]; }))); }
// roughen a polygon
function italy_wob(p, amp, n, rnd) { var o = []; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; o.push(a);
  for (var k = 1; k < n; k++) { var f = k / n, d = (rnd() - 0.5) * 2 * amp; o.push([a[0] + (b[0] - a[0]) * f + nx * d, a[1] + (b[1] - a[1]) * f + ny * d]); } } return o; }
// drop points that sit on the straight line between their neighbours
function italy_simp(p) { var o = []; p.forEach(function (c) { var n = o.length; if (n && Math.abs(o[n - 1][0] - c[0]) < 0.05 && Math.abs(o[n - 1][1] - c[1]) < 0.05) return;
  if (n >= 2) { var A = o[n - 2], B = o[n - 1], L = Math.hypot(c[0] - A[0], c[1] - A[1]); if (L > 0 && Math.abs((B[0] - A[0]) * (c[1] - A[1]) - (B[1] - A[1]) * (c[0] - A[0])) / L < 0.08) { o[n - 1] = c; return; } } o.push(c); }); return o; }
// Occlusion buffer for drawing a hillside town front to back
function italy_occ(W, y0, q) {
  var n = Math.ceil((W + 160) / q), a = [], o = {}; for (var i = 0; i < n; i++) a.push(y0);
  function ci(x) { return Math.max(0, Math.min(n - 1, Math.floor((x + 80) / q))); }
  // the outline itself on a finer grid, with the height at both ends of every column, so that cut edges run straight
  var fq = 0.5, fn = Math.ceil((W + 160) / fq), fa = [], fb = []; for (i = 0; i < fn; i++) { fa.push(y0); fb.push(y0); }
  function fi(x) { return Math.max(0, Math.min(fn - 1, Math.floor((x + 80) / fq))); }
  function fs(i, x) { return fa[i] + (fb[i] - fa[i]) * (x + 80 - i * fq) / fq + 0.3; }
  o.fit = function (x0, x1, tf) { for (var i = fi(x0 + fq / 2); i <= fi(x1 - fq / 2); i++) { var u = tf(i * fq - 80), v = tf((i + 1) * fq - 80); if (u + v < fa[i] + fb[i]) { fa[i] = u; fb[i] = v; } } };
  o.at = function (x) { return a[ci(x)]; };
  o.min = function (x0, x1) { var i0 = ci(x0 + q / 2), i1 = Math.max(i0, ci(x1 - q / 2)), m = 1e9; for (var i = i0; i <= i1; i++) m = Math.min(m, a[i]); return m; };
  o.vis = function (x0, x1, yb) { return o.min(x0, x1) >= yb - 0.6; };
  o.put = function (x0, x1, tf, own) { if (!own) o.fit(x0, x1, tf); for (var i = ci(x0 + q / 2); i <= ci(x1 - q / 2); i++) { var v = tf(i * q - 80 + q / 2); if (v < a[i]) a[i] = v; } };
  o.band = function (x0, x1, tf, bf) {
    if (x1 - x0 < 0.4) return '';
    var xs = [x0], runs = [], run = null, any = false, k; for (k = fi(x0) + 1; k <= fi(x1); k++) { var xb = k * fq - 80; if (xb > x0 + 0.01 && xb < x1 - 0.01) xs.push(xb); } xs.push(x1);
    for (k = 0; k < xs.length - 1; k++) { var xa = xs[k], xc = xs[k + 1], s = fi((xa + xc) / 2), ta = tf(xa), tc = tf(xc), ba = Math.max(ta, Math.min(bf(xa), fs(s, xa))), bc = Math.max(tc, Math.min(bf(xc), fs(s, xc)));
      if (ba - ta > 0.65 || bc - tc > 0.65) any = true; if (ba - ta > 0.31 || bc - tc > 0.31) { if (!run) { run = [xa, ta, 0, 0, []]; runs.push(run); } run[2] = xc; run[3] = tc; run[4].push([xa, ba], [xc, bc]); } else run = null; }
    if (!any) return '';
    return runs.map(function (r) { return italy_pg([[r[0], r[1]], [r[2], r[3]]].concat(italy_simp(r[4].reverse()))); }).join('');
  };
  return o;
}

// a gradient that fits each shape it fills, top to bottom, or left to right with hz
function italy_grad(L, st, hz) { var i = q_id(); L.raw = (L.raw || '') + '<linearGradient id="' + i + '" x1="0" y1="0" x2="' + (hz ? 1 : 0) + '" y2="' + (hz ? 0 : 1) + '">' + q_stops(st) + '</linearGradient>'; return 'url(#' + i + ')'; }
// a small ragged patch of n corners
function italy_bit(x, y, R, r, n, k) { var i, a, q, px, py, d = '', ox = 0, oy = 0, f = r() * 6; for (i = 0; i < n; i++) { a = f + (i + r() * 0.5) / n * 6.283; q = R * (0.72 + r() * 0.5); px = Math.cos(a) * q; py = Math.sin(a) * q * (k || 0.86); d += i ? 'l' + PT(px - ox, py - oy) : 'M' + PT(x + px, y + py); ox = px; oy = py; } return d + 'z'; }
// one pointed leaf
function italy_lf(x, y, l, w, a) { var c = Math.cos(a), s = Math.sin(a); return 'M' + PT(x, y) + 'q' + PT(c * l * 0.45 - s * w, s * l * 0.45 + c * w) + ' ' + PT(c * l, s * l) + 'q' + PT(-c * l * 0.55 + s * w, -s * l * 0.55 - c * w) + ' ' + PT(-c * l, -s * l) + 'Z'; }
// a flat ripple, pointed at both ends
function italy_rip(x, y, w, h) { return 'M' + PT(x, y) + 'q' + PT(w * 0.5, -h) + ' ' + PT(w, 0) + 'q' + PT(-w * 0.5, h * 0.7) + ' ' + PT(-w, 0) + 'z'; }
// a mountain range with lit and shaded spurs that fade into the haze at its foot. P: its ridge, from left to right
function italy_range(L, P, yb, gap, c, r, S) { var top = 1e9, x, j, sh = '', li = '', sb = '', n = P.length, x1 = P[n - 1][0]; P.forEach(function (p) { top = Math.min(top, p[1]); });
  q_p(L, pline(P) + 'L' + PT(x1, yb) + 'L' + PT(P[0][0], yb) + 'Z', q_lin(L, 0, top, 0, yb, [[0, c.a], [0.55, c.b], [1, c.c]]));
  for (x = P[0][0] + gap * 0.3; x < x1 - 6 * S; x += gap * (0.55 + r() * 0.8)) { var y = italy_lin(P, x, 0) + 1.5 * S, h = yb - y; if (h < 12 * S) continue; var ln = (0.1 + r() * 0.34) * h * (r() < 0.24 ? -0.7 : 1), w = gap * (0.34 + r() * 0.4), A = [], B = [], C = [], f = r() * 6, m = 7, deep = 0.72 + r() * 0.28; for (j = 0; j <= m; j++) { var u = j / m, X = x + ln * u + Math.sin(u * 8 + f) * gap * 0.05 * (0.3 + u), Yy = y + h * deep * u; A.push([X, Yy]); var X2 = Math.min(x1 - 1, X + w * Math.pow(u, 0.6) * (1 - 0.5 * u * u) + Math.sin(u * 11 + f) * 2.4 * S * u); B.unshift([X2, Math.max(Yy - h * 0.03 * u, italy_lin(P, X2, 0) + 2 * S)]); C.unshift([X - w * 0.34 * Math.sin(u * 3) - 0.5 * S, Yy + h * 0.02]); } sh += pline(A.concat(B)) + 'Z'; li += pline(A.concat(C)) + 'Z';
    if (r() < 0.8) { var u0 = 0.2 + r() * 0.3, gx = x + ln * u0 + w * 0.3, gy = y + h * u0, gh = h * (0.2 + r() * 0.24); sb += 'M' + PT(gx, gy) + 'q' + PT(gap * 0.05, gh * 0.4) + ' ' + PT(gap * 0.02, gh) + 'q' + PT(gap * 0.12, -gh * 0.5) + ' ' + PT(-gap * 0.02, -gh) + 'Z'; } }
  q_p(L, li, q_lin(L, 0, top, 0, yb, [[0, c.li, 0.55], [1, c.li, 0.05]])); q_p(L, sh, q_lin(L, 0, top, 0, yb, [[0, c.sh, 0.62], [0.6, c.sh, 0.4], [1, c.sh, 0.06]])); q_p(L, sb, c.sh, 'opacity="0.35"'); if (!c.veg) return;
  var v = ''; for (j = 0; j < c.n; j++) { x = P[0][0] + r() * (x1 - P[0][0]); y = italy_lin(P, x, 0) + 4 * S; h = yb - y; if (h < 8 * S) continue; y += h * Math.pow(r(), 0.7) * 0.96; var z = (1.8 + r() * 3.4) * S; v += ell(x, y, z * 1.4, z * 0.8) + ell(x + z * (r() - 0.5) * 2.4, y + z * 0.34, z, z * 0.6); } q_p(L, v, c.veg, 'opacity="' + c.va + '"'); }
// a beach umbrella over (x, y), where its pole meets the sand. r: half its width
function italy_shade(L, x, y, r, c, dk) { var cy = y - r * 1.36, h = r * 0.66, A = '', B = '', D = '', i, n = 7, k = dk ? ['#B9BCD6', '#6A5870', '#0A0A24'] : ['#FFFBF2', '#8A6446', '#5A2A3A']; function rim(a) { return [x + Math.sin(a) * r, cy + Math.cos(a) * r * 0.13]; }
  q_k(L, seg(x, cy - h * 0.3, x, y), k[1], n1(r * 0.12)); q_p(L, 'M' + PT(x - r * 0.98, cy) + 'Q' + PT(x, cy + r * 0.3) + ' ' + PT(x + r * 0.98, cy) + 'Q' + PT(x, cy - r * 0.2) + ' ' + PT(x - r * 0.98, cy) + 'Z', k[2], 'opacity="0.55"');
  for (i = 0; i < n; i++) { var a = -1.5708 + i / n * 3.1416, b = a + 3.1416 / n, p = rim(a), q = rim(b), m = rim((a + b) / 2), d = 'M' + PT(x, cy - h) + 'Q' + PT(x + (p[0] - x) * 0.7, cy - h * 0.86) + ' ' + PT(p[0], p[1]) + 'Q' + PT(m[0], m[1] - r * 0.07) + ' ' + PT(q[0], q[1]) + 'Q' + PT(x + (q[0] - x) * 0.7, cy - h * 0.86) + ' ' + PT(x, cy - h) + 'Z'; if (i % 2) B += d; else A += d; if (i > 4) D += d; } q_p(L, A, c); q_p(L, B, k[0]); q_p(L, D, k[2], 'opacity="0.16"'); q_k(L, seg(x, cy - h, x, cy - h - r * 0.14), k[1], n1(r * 0.1)); }
// a sun bed on the sand, its head to the right (d = 1) or left (d = -1)
function italy_bed(L, x, y, s, c, d, dk) { var X = function (a, b) { return PT(x + a * s * d, y + b * s); }; q_k(L, 'M' + X(1.5, -2.6) + 'L' + X(1, 0) + 'M' + X(10, -2.6) + 'L' + X(10.6, 0), dk ? '#5A4A60' : '#9A7450', n1(0.9 * s)); q_p(L, 'M' + X(0, -4) + 'L' + X(10.4, -4) + 'L' + X(15.4, -8.2) + 'L' + X(16.4, -7) + 'L' + X(11, -2.4) + 'L' + X(0, -2.4) + 'Z', dk ? '#A9ACC8' : '#FFFDF8'); q_p(L, 'M' + X(0.4, -4.4) + 'L' + X(5.6, -4.4) + 'L' + X(5.6, -3.2) + 'L' + X(0.4, -3.2) + 'Z' + 'M' + X(12.4, -6.3) + 'L' + X(15, -8.5) + 'L' + X(15.7, -7.6) + 'L' + X(13.2, -5.4) + 'Z', c); }
// a wooden boat pulled up on the sand, its bow to the right (d = 1)
function italy_boat(L, x, y, l, c, d, dk) { var B = function (a, b) { return PT(x + a * l * d, y + b * l); }; q_p(L, 'M' + B(-0.56, 0.03) + 'Q' + B(0, 0.12) + ' ' + B(0.56, 0.02) + 'Q' + B(0.1, -0.06) + ' ' + B(-0.56, 0.03) + 'Z', dk ? '#0A0A24' : '#7A5A3A', 'opacity="0.35"');
  q_p(L, 'M' + B(-0.5, -0.2) + 'Q' + B(0, -0.12) + ' ' + B(0.54, -0.3) + 'Q' + B(0.48, -0.04) + ' ' + B(0.32, 0.03) + 'Q' + B(0, 0.075) + ' ' + B(-0.38, 0.035) + 'Q' + B(-0.48, -0.03) + ' ' + B(-0.5, -0.2) + 'Z', italy_grad(L, dk ? [[0, '#C2C6DE'], [1, '#7C809E']] : [[0, '#FFFFFF'], [1, '#D3DCDF']])); q_p(L, 'M' + B(-0.5, -0.2) + 'Q' + B(0, -0.12) + ' ' + B(0.54, -0.3) + 'Q' + B(0.02, -0.235) + ' ' + B(-0.5, -0.2) + 'Z', dk ? '#4A3A4C' : '#A8764A'); q_k(L, 'M' + B(-0.48, -0.135) + 'Q' + B(0, -0.055) + ' ' + B(0.5, -0.21), c, n1(l * 0.045)); q_k(L, 'M' + B(-0.5, -0.2) + 'Q' + B(0, -0.12) + ' ' + B(0.54, -0.3), dk ? '#5A4650' : '#8A5E3E', n1(l * 0.03)); q_k(L, 'M' + B(-0.2, -0.205) + 'L' + B(-0.19, -0.155) + 'M' + B(0.12, -0.225) + 'L' + B(0.13, -0.165), dk ? '#7A6670' : '#D9AE7C', n1(l * 0.045)); }
// bougainvillea bracts: three papery petals round a pale heart. adds to o.a, o.b, o.c (dark, middle and light pink) and o.h
function italy_brac(o, x, y, s, r) { var a = r() * 6.28, i, k = r(), t = k < 0.3 ? 'a' : k < 0.72 ? 'b' : 'c'; for (i = 0; i < 3; i++) o[t] += italy_lf(x, y, s * (0.85 + r() * 0.3), s * 0.52, a + i * 2.094 + (r() - 0.5) * 0.4); if (s > 3.2 && r() < 0.5) o.h += circ(x, y, s * 0.13); }
function italy_bracs(L, o, dk) { q_p(L, o.g, dk ? '#1E3A3A' : '#3B7F46'); q_p(L, o.k, dk ? '#2C5148' : '#69A855'); q_p(L, o.a, dk ? '#6E1E56' : '#B81C70'); q_p(L, o.b, dk ? '#962A6C' : '#DD3088'); q_p(L, o.c, dk ? '#B94A88' : '#F468AC'); q_p(L, o.h, dk ? '#CFC8E0' : '#FFF3D8'); }
// long thin clouds, warm underneath
function italy_wisp(L, x, y, w, r, c, c2, a) { var d = '', d2 = ''; for (var i = 0; i < 5; i++) { var l = w * (0.3 + r() * 0.6), px = x + (r() - 0.5) * w * 0.8, py = y + (i - 2) * w * 0.022 + r() * 3, h = l * (0.03 + r() * 0.026); d += 'M' + PT(px - l / 2, py) + 'C' + PT(px - l * 0.24, py - h * 1.7) + ' ' + PT(px + l * 0.16, py - h * 1.5) + ' ' + PT(px + l / 2, py - h * 0.3) + 'C' + PT(px + l * 0.2, py + h * 0.5) + ' ' + PT(px - l * 0.2, py + h * 0.8) + ' ' + PT(px - l / 2, py) + 'Z'; d2 += 'M' + PT(px - l * 0.36, py + h * 0.1) + 'C' + PT(px - l * 0.1, py - h * 0.5) + ' ' + PT(px + l * 0.2, py - h * 0.6) + ' ' + PT(px + l * 0.46, py - h * 0.24) + 'C' + PT(px + l * 0.2, py + h * 0.42) + ' ' + PT(px - l * 0.16, py + h * 0.66) + ' ' + PT(px - l * 0.36, py + h * 0.1) + 'Z'; } q_p(L, d, c, 'opacity="' + a + '"'); q_p(L, d2, c2, 'opacity="' + n1(a * 7) / 10 + '"'); }

// Amalfi Coast
var italy_C = {
  L: {coast: '#BCCBE4', head: '#93B5C2', headSh: 'rgba(40,70,110,0.18)', sea: '#2C8EC2', haze: 'rgba(236,246,250,0.55)', deep: 'rgba(16,60,130,0.16)', tower: '#E8E2D4',
    back: '#A4C0BC', backSh: 'rgba(40,74,96,0.17)', cove: '#3EC2D0', shallow: '#86E0DA', rock: '#DEC3A0', veg: '#6FA25C', shade: 'rgba(76,52,96,0.26)', sand: '#F3E7D2', light: '#FFFDF0', shine: 'rgba(255,255,255,0.7)', strata: 'rgba(130,96,70,0.3)',
    white: '#FFF9EE', pink: '#F9B3C0', lemonW: '#FCDC6C', peach: '#FCC495', coral: '#F08A6C', mint: '#B4E4D2', roof: '#D96A48', mshade: 'rgba(86,44,92,0.25)', haze2: 'rgba(226,238,246,0.45)', rail: '#43333E', line: 'rgba(255,255,255,0.85)',
    win: '#4C4262', pure: '#FFFFFF', green: '#2A9A70', leaf: '#4E9450', red: '#E4553C', bougain: '#E2378C', lemon: '#F9CF2E', blue: '#2F70C2', wood: '#7A5A44', foam: 'rgba(255,255,255,0.9)'},
  D: {coast: '#2E3866', head: '#2A3660', headSh: 'rgba(5,8,30,0.32)', sea: '#14295A', haze: 'rgba(120,110,170,0.22)', deep: 'rgba(0,0,20,0.22)', tower: '#4A4E78',
    back: '#28325C', backSh: 'rgba(6,8,32,0.34)', cove: '#1A4670', shallow: '#296488', rock: '#5E5A7C', veg: '#2A4454', shade: 'rgba(8,6,30,0.38)', sand: '#504E68', light: 'rgba(255,246,220,0.95)', shine: 'rgba(200,215,255,0.28)', strata: 'rgba(0,0,15,0.3)',
    white: '#AEB0C8', pink: '#9C7090', lemonW: '#A89374', peach: '#A47E82', coral: '#905A64', mint: '#6E8E98', roof: '#7C4650', mshade: 'rgba(10,8,34,0.42)', haze2: 'rgba(36,40,86,0.42)', rail: '#1B1626', line: 'rgba(255,255,255,0.16)',
    win: '#2C2842', pure: '#C8CCE0', green: '#1E6A58', leaf: '#22423E', red: '#A8423E', bougain: '#A02A6A', lemon: '#FFD27A', blue: '#2C4E8A', wood: '#3A2A2A', foam: 'rgba(200,220,255,0.45)'}
};
SCENES.italy = function (W, H, dk, rnd) {
  var ph = H > W, C = italy_C[dk ? 'D' : 'L'], i, j, k, x, y, S0, R = SR(ph ? 41 : 42), RL = SR(7);
  var far = Lay(0), sea = Lay(0), bg = Lay(0), mid = Lay(0), near = Lay(0);
  var S = ph ? 0.78 : Math.max(0.6, Math.min(1.15, H / 820)); S0 = S;
  var hz = H * (ph ? 0.33 : 0.4), yV = H * (ph ? 0.8 : 0.79);
  var sun = [W * (ph ? 0.2 : 0.15), H * (ph ? 0.16 : 0.13), (ph ? 24 : 32) * S], pc = function (v) { return Math.round(v * 1000) / 10 + '%'; };
  var sky = dk ? 'radial-gradient(circle at ' + pc(sun[0] / W) + ' ' + pc(sun[1] / H) + ',rgba(205,215,255,0.34) 0%,rgba(170,170,235,0.12) 9%,rgba(150,150,220,0) 22%),linear-gradient(180deg,#0D1736 0%,#1C2A56 ' + pc(hz / H * 0.55) + ',#45386C ' + pc(hz / H) + ',#2A2850 100%)'
    : 'radial-gradient(circle at ' + pc(sun[0] / W) + ' ' + pc(sun[1] / H) + ',rgba(255,252,234,0.95) 0%,rgba(255,246,214,0.6) 7%,rgba(255,240,205,0) 22%),linear-gradient(180deg,#86C8EE 0%,#BDE3F3 ' + pc(hz / H * 0.55) + ',#FBEBD2 ' + pc(hz / H) + ',#FBEBD2 100%)';
  var G = {a: '', b: '', c: '', d: '', e: '', f: '', g: '', h: ''}, M = {a: '', b: '', c: '', d: '', e: '', f: '', g: '', h: ''}, N = {a: '', b: '', c: '', d: '', e: '', f: '', g: '', h: ''};
  var gT = '', mRail = '', mLine = '', nWood = '', nFoam = '';

  // the lie of the land
  var y0 = H * (ph ? 0.1 : 0.08), bH = H * (ph ? 0.05 : 0.065), yFoot = yV + bH * 0.8;
  var SP = (ph ? [[0.64, 0.1], [0.5, 0.22], [0.35, 0.4], [0.2, 0.62], [0.09, 0.86]] : [[0.5, 0.08], [0.44, 0.24], [0.37, 0.44], [0.305, 0.64], [0.265, 0.86]]).map(function (p) { return [p[0] * W, p[1] * H]; });
  function Sx(y) { return italy_lin(SP, y, 1) + 2.5 * S * Math.sin(y / 23) + 1.5 * S * Math.sin(y / 9 + 1); }
  var Rr = W * (ph ? 0.34 : 0.2), Dk = Rr * 0.3, thMax = 1.38;
  function xcOf(yb) { return Sx(yb - Dk) + Rr; }
  function thetaAt(yb, x) { var u = (xcOf(yb) - x) / Rr; return u <= 0 ? 0 : u >= 1 ? Math.PI / 2 : Math.asin(u); }
  function cY(yb, x) { var u = Math.min(1, Math.max(0, (xcOf(yb) - x) / Rr)); return yb - Dk * (1 - Math.sqrt(1 - u * u)); }
  var yE = yFoot - Dk, xE = Sx(yE), xbL = xcOf(yFoot) - Rr * 0.3;
  function shoreY(x) { var u = Math.max(0, Math.min(1, (x - xbL) / (W + 20 - xbL))); return cY(yFoot, x) + bH * 0.4 * Math.sin(Math.PI * Math.pow(u, 0.8)) + 1.5 * S * Math.sin(x / 31); }
  var RC = ph ? [[Sx(y0), y0], [0.74 * W, 0.07 * H], [0.84 * W, 0.095 * H], [0.93 * W, 0.06 * H], [W + 30, 0.08 * H]]
    : [[Sx(y0), y0], [0.56 * W, 0.04 * H], [0.63 * W, 0.085 * H], [0.71 * W, 0.03 * H], [0.8 * W, 0.075 * H], [0.9 * W, 0.02 * H], [W + 30, 0.05 * H]];
  var ridgeP = []; for (x = RC[0][0]; x < W + 30; x += 8) ridgeP.push([x, italy_lin(RC, x, 0) + 3 * S * Math.sin(x / 17) + 2 * S * Math.sin(x / 7.3) * Math.min(1, (x - RC[0][0]) / 20)]); ridgeP.push([W + 30, RC[RC.length - 1][1]]);
  function ridgeY(x) { return italy_lin(ridgeP, x, 0); }
  function inLand(x, y) { if (y <= yE) return x > Sx(Math.max(y, y0)) - 2; return x > xE && y < shoreY(x) + 2; }
  function inMassif(x, y) { return y > ridgeY(x) + 2 && inLand(x, y); }
  function isSea(x, y) { return y > hz + 3 && !inLand(x, y); }

  // these draws keep the town's random sequence as it was
  for (i = 0; i < (ph ? 104 : 180); i++) rnd(); spread(0, hz + 10, W, H - hz, ph ? 60 : 90, 22, rnd, 1);

  // the sun or moon and a few thin clouds
  if (dk) { spread(0, 0, W, hz - 10, 34, 30, R, 1).forEach(function (c) { if (c.q < 0.34 && Math.hypot(c.x - sun[0], c.y - sun[1]) > sun[2] * 1.6) G.h += circ(c.x, c.y, 0.5 + c.r * 0.9); }); q_p(sea, G.h, '#FFF6DC', 'opacity="0.85"'); q_p(sea, italy_cres(sun[0], sun[1], sun[2] * 0.8), '#FFF3D2'); }
  else { q_glow(sea, sun[0], sun[1], sun[2] * 4.6, '#FFF6D2', 0.6); q_p(sea, circ(sun[0], sun[1], sun[2]), q_rad(sea, sun[0] - sun[2] * 0.2, sun[1] - sun[2] * 0.2, sun[2] * 1.2, [[0, '#FFFFFA'], [0.7, '#FFFBE2'], [1, '#FFEFB4']]));
    (ph ? [[0.3, 0.235, 0.34, 0.6]] : [[0.285, 0.215, 0.16, 0.75], [0.07, 0.235, 0.11, 0.55], [0.37, 0.07, 0.12, 0.55]]).forEach(function (q) { italy_wisp(sea, W * q[0], H * q[1], W * q[2], R, '#F4CDB6', '#FFFBF0', q[3]); }); }
  // across the bay: a hazy coast, a headland with villages and a watchtower, then the mountain behind the town
  var dense = function (C0, a) { var o = []; for (var x = C0[0][0]; x < C0[C0.length - 1][0]; x += 6 * S) o.push([x, italy_lin(C0, x, 0) + a * S * (1.5 * Math.sin(x / (17 * S)) + 1.1 * Math.sin(x / (7.3 * S) + 1) + 0.8 * Math.sin(x / (3.7 * S))) * Math.min(1, (hz - italy_lin(C0, x, 0)) / (20 * S))]); o.push(C0[C0.length - 1]); return o; };
  italy_range(sea, dense([[W * 0.1, hz], [W * 0.2, hz - H * 0.03], [W * 0.27, hz - H * 0.044], [W * 0.33, hz - H * 0.03], [W * 0.42, hz - H * 0.04], [W * 0.56, hz]], 1), hz + 1, 40 * S, dk ? {a: '#3A4274', b: '#3E4478', c: '#46487E', sh: '#262C58', li: '#535A92'} : {a: '#B3C7DD', b: '#BFD1E2', c: '#D3DFE8', sh: '#90AACB', li: '#DCE8F0'}, R, S);
  var hdC = ph ? [[-50, hz - 0.066 * H], [-10, hz - 0.074 * H], [0.08 * W, hz - 0.08 * H], [0.18 * W, hz - 0.05 * H], [0.28 * W, hz - 0.022 * H], [0.36 * W, hz - 0.006 * H], [0.4 * W, hz]] : [[-50, hz - 0.13 * H], [0.015 * W, hz - 0.118 * H], [0.05 * W, hz - 0.136 * H], [0.1 * W, hz - 0.1 * H], [0.14 * W, hz - 0.078 * H], [0.16 * W, hz - 0.074 * H], [0.22 * W, hz - 0.034 * H], [0.265 * W, hz - 0.012 * H], [0.29 * W, hz]], hdP = dense(hdC, 1.5);
  italy_range(sea, hdP, hz + 1, (ph ? 26 : 34) * S, dk ? {a: '#2C3766', b: '#303A6A', c: '#3C4376', sh: '#171E44', li: '#47538A', veg: '#1B2A4C', va: 0.6, n: ph ? 26 : 56} : {a: '#86ABB6', b: '#93B6BC', c: '#B4CDCF', sh: '#527E98', li: '#C6D9D4', veg: '#5F8F86', va: 0.5, n: ph ? 34 : 74}, R, S);
  var vf = '', vs = '', vr = '', vw = ''; for (i = 0; i < (ph ? 12 : 26); i++) { var hu = 0.46 + 0.5 * R(); x = hdC[1][0] + (hdC[hdC.length - 1][0] - hdC[1][0]) * hu; y = italy_lin(hdP, x, 0); y += (hz - y) * (0.45 + R() * 0.5); var hs = (2.4 + R() * 1.8) * S; vf += rect(x, y - hs, hs * 1.1, hs); vs += rect(x + hs * 1.1, y - hs, hs * 0.5, hs); vr += rect(x - 0.3, y - hs - 0.9 * S, hs * 1.7, 1.1 * S); if (R() < 0.7) vw += rect(x + hs * 0.35, y - hs * 0.7, 0.9 * S, 1.1 * S); }
  q_p(sea, vf, dk ? '#565A88' : '#F6EFE2'); q_p(sea, vs, dk ? '#3A3E6C' : '#C9C4C6'); q_p(sea, vr, dk ? '#4A4468' : '#D79A80'); q_p(sea, vw, dk ? '#FFD07A' : '#7A92A0');
  var twX = hdC[hdC.length - 3][0], twY = italy_lin(hdP, twX, 0) + 2 * S; q_p(sea, poly([[twX - 3.6 * S, twY], [twX - 3 * S, twY - 12 * S], [twX + 3 * S, twY - 12 * S], [twX + 3.6 * S, twY]]) + rect(twX - 3.8 * S, twY - 14.4 * S, 7.6 * S, 2.8 * S), q_lin(sea, twX - 4 * S, 0, twX + 4 * S, 0, dk ? [[0, '#5A5E8C'], [1, '#363A66']] : [[0, '#F0E6D4'], [1, '#B9ADA6']])); q_p(sea, rect(twX - 0.8 * S, twY - 9 * S, 1.6 * S, 2.4 * S), dk ? '#FFD07A' : '#6A7A88');
  var BM = ph ? [[0.27 * W, hz], [0.33 * W, hz - 0.045 * H], [0.38 * W, hz - 0.1 * H], [0.425 * W, 0.19 * H], [0.46 * W, 0.15 * H], [0.52 * W, 0.075 * H], [0.57 * W, 0.05 * H], [0.7 * W, 0.034 * H], [0.84 * W, 0.045 * H], [W + 50, 0.02 * H]] : [[0.265 * W, hz], [0.295 * W, hz - 0.045 * H], [0.335 * W, hz - 0.12 * H], [0.36 * W, 0.235 * H], [0.39 * W, 0.165 * H], [0.42 * W, 0.12 * H], [0.455 * W, 0.058 * H], [0.49 * W, 0.034 * H], [0.52 * W, 0.006 * H], [0.57 * W, 0.022 * H], [0.63 * W, 0.034 * H], [0.7 * W, -0.01 * H], [W + 50, -0.02 * H]];
  italy_range(sea, dense(BM, 2.2), hz + 1, (ph ? 30 : 44) * S, dk ? {a: '#2E3864', b: '#2A3460', c: '#39406F', sh: '#121938', li: '#46517F', veg: '#1C3044', va: 0.75, n: ph ? 60 : 130} : {a: '#B9CBBE', b: '#A3BEB2', c: '#BCD2CC', sh: '#5E8189', li: '#E2E6D2', veg: '#6E9C74', va: 0.6, n: ph ? 70 : 160}, R, S);

  // the sea: pale at the horizon, deep blue in the bay, clear and turquoise over the sand
  q_p(sea, rect(-50, hz, W + 100, H - hz + 50), q_lin(sea, 0, hz, 0, H, dk ? [[0, '#454B86'], [0.05, '#343F7A'], [0.18, '#22316A'], [0.5, '#16275A'], [1, '#12214E']] : [[0, '#C2E0E6'], [0.06, '#86C2DA'], [0.2, '#4A9FCC'], [0.45, '#2F86BF'], [1, '#2A7CB6']]));
  var tq = dk ? '#1F5C80' : '#3CC1CE', ta = dk ? 0.85 : 1; q_p(sea, rect(-50, hz, W + 100, H), ph ? q_lin(sea, -W * 0.25, H * 0.5, W * 0.3, H * 0.86, [[0, tq, 0], [0.3, tq, 0.24 * ta], [0.55, tq, 0.6 * ta], [0.8, tq, 0.93 * ta], [1, tq, ta]]) : q_lin(sea, W * 0.11, H * 0.5, W * 0.235, H * 0.93, [[0, tq, 0], [0.3, tq, 0.25 * ta], [0.55, tq, 0.62 * ta], [0.8, tq, 0.95 * ta], [1, tq, ta]]));
  q_p(sea, rect(-50, yFoot, W + 100, H - yFoot + 50), q_lin(sea, 0, yFoot, 0, H, [[0, dk ? '#0E2A52' : '#1F9BBC', 0], [0.45, dk ? '#0E2A52' : '#1F9BBC', 0.04], [1, dk ? '#0E2A52' : '#1F9BBC', dk ? 0.5 : 0.42]]));
  // sand and sea grass showing through the clear water
  var wd = ''; for (i = 0; i < (ph ? 12 : 26); i++) { x = W * (ph ? 0.1 + R() : 0.16 + R() * 0.9); y = yFoot + (0.22 + R() * 0.8) * (H - yFoot); if (x < xE) y = yE + (R() - 0.2) * (H - yE) * 0.8; var pr = (18 + R() * 34) * S, pp = []; for (k = 0; k < 9; k++) { var pa0 = k / 9 * 6.283, pq = pr * (0.62 + R() * 0.6); pp.push([x + Math.cos(pa0) * pq * 1.5, y + Math.sin(pa0) * pq * 0.24]); } wd += q_smooth(pp, true); } q_p(sea, wd, dk ? '#123C5E' : '#2199AE', 'opacity="0.24"');
  // shoal water along the beach, in soft uneven steps
  [[46, 0.22], [28, 0.26], [16, 0.34], [8, 0.5]].forEach(function (q, n) { var a = [], b = []; for (x = xE + 1 * S; x <= W + 50; x += 14) { var u = Math.min(1, 0.22 + (x - xE) / (W * 0.3)), sy = shoreY(x); a.push([x, sy - (x < xE + 20 * S ? 0 : 6 * S)]); b.unshift([x, sy + q[0] * S * u * (0.8 + 0.22 * Math.sin(x / (43 * S) + n * 2) + 0.12 * Math.sin(x / (17 * S) + n))]); } q_p(sea, q_smooth(a) + 'L' + q_smooth(b).slice(1) + 'Z', dk ? '#4C93AC' : '#A6F0E4', 'opacity="' + (dk ? q[1] * 0.6 : q[1]) + '"'); });
  // ripples, the sun's path and the hill's reflection
  var r1 = '', r2 = '', r3 = '', r4 = '', r5 = ''; for (i = 0; i < (ph ? 120 : 260); i++) { var v = Math.pow(R(), 0.85), w = (8 + R() * 26) * S * (0.35 + v), h = (0.8 + v * 1.7) * S; x = R() * (W + 40) - 20; y = hz + 5 * S + v * (H - hz); if (!isSea(x, y) || !isSea(x + w, y)) continue; if (R() < 0.52) r1 += italy_rip(x, y, w, h); else r2 += italy_rip(x, y, w * 1.2, h * 1.1); }
  for (i = 0; i < (ph ? 22 : 40); i++) { v = i / (ph ? 22 : 40); y = hz + 4 * S + Math.pow(v, 1.4) * H * 0.42; w = (8 + R() * 22) * S * (0.6 + v); x = sun[0] + (R() - 0.5) * (18 + v * 70) * S - w / 2; if (isSea(x, y) && isSea(x + w, y)) r3 += italy_rip(x, y, w, (1 + v * 1.4) * S); }
  for (i = 0; i < (ph ? 24 : 60); i++) { x = xE - 6 * S + R() * (xbL - xE + W * 0.05); w = (10 + R() * 26) * S; y = shoreY(Math.max(xE, x)) + (3 + R() * R() * 34) * S; if (R() < 0.6) r4 += italy_rip(x - w / 2, y, w, 1.5 * S); else r5 += italy_rip(x - w / 2, y, w, 1.5 * S); }
  q_p(sea, r2, dk ? '#0C1A44' : '#1E7FB0', 'opacity="0.3"'); q_p(sea, r4, dk ? '#1A3A44' : '#5B9C74', 'opacity="0.4"'); q_p(sea, r5, dk ? '#C08A6A' : '#F3B99E', 'opacity="0.5"'); q_p(sea, r1, dk ? '#8FA6DC' : '#FFFFFF', 'opacity="' + (dk ? 0.36 : 0.62) + '"'); q_p(sea, r3, dk ? '#E6EAFF' : '#FFFDF0', 'opacity="' + (dk ? 0.4 : 0.8) + '"');
  if (dk) { r1 = ''; for (i = 0; i < (ph ? 26 : 70); i++) { x = xbL + R() * (W - xbL); w = (5 + R() * 16) * S; y = shoreY(x) + (7 + R() * R() * 60) * S; r1 += italy_rip(x - w / 2, y, w, 1.3 * S); } q_p(sea, r1, '#FFC876', 'opacity="0.5"'); }

  // the hill: limestone under green macchia, gullies in shade
  var ms = ridgeP.slice(); ms.push([W + 30, shoreY(W + 30)]); for (x = W + 30; x > xE; x -= 6) ms.push([x, shoreY(x)]); ms.push([xE, yE]);
  for (y = yE - 4; y > y0; y -= 6) ms.push([Sx(y), y]);
  G.d += italy_pg(ms);
  var rocky = function (x, y) { return Math.sin(x / 47 + 1.3) * Math.sin(y / 31 + 0.7) + 0.45 * Math.sin((x + y) / 19) > 0.7; };
  spread(Sx(yE) - 20, Math.min.apply(null, RC.map(function (p) { return p[1]; })) - 10, W - Sx(yE) + 50, yFoot - y0 + H * 0.06, 24 * S, 16 * S, rnd, 1).forEach(function (c) {
    if (!inMassif(c.x, c.y) || c.y < ridgeY(c.x) + 7 * S) return; var sea = c.y > yE - 30 * S ? shoreY(c.x) : 1e9; if (c.y > sea - 12 * S || rocky(c.x, c.y)) return;
    var r = (8 + c.r * 8) * S; G.e += italy_tuft(c.x, c.y, r * 0.75, c.k); if (c.q < 0.55) G.f += italy_e(c.x + r * 0.45, c.y + r * 0.42, r * 0.7, r * 0.3); });
  for (y = y0 + 6 * S; y < yE - 4 * S; y += (6 + rnd() * 6) * S) { var tr0 = (3 + rnd() * 4) * S; G.e += italy_tuft(Sx(y) + tr0 * 0.4, y, tr0, rnd()); if (rnd() < 0.4) G.f += italy_e(Sx(y) + tr0 * 1.2, y + tr0 * 0.5, tr0 * 0.7, tr0 * 0.3); }
  for (k = 1; k < RC.length - 1; k++) { var pk = RC[k], sd = RC[k + 1]; if (sd[1] < pk[1]) continue; var gb = Math.min(H * 0.28, H * 0.2 + (sd[1] - pk[1]));
    G.f += italy_pg(italy_wob([[pk[0] + 2, ridgeY(pk[0] + 2) + 2], [sd[0], ridgeY(sd[0]) + 2], [sd[0] - W * 0.006, sd[1] + gb * 0.5], [pk[0] + W * 0.05, pk[1] + gb]], 6 * S, 6, rnd).map(function (p) { return [p[0], Math.max(p[1], ridgeY(p[0]) + 2)]; })); }
  for (x = xE + 3 * S; x < xbL + 20 * S; x += (6 + rnd() * 8) * S) { var sy0 = shoreY(x); gT += seg(x, sy0 - (4 + rnd() * 6) * S, x + (5 + rnd() * 8) * S, sy0 - (3 + rnd() * 6) * S); }
  var wet = []; for (x = xE; x <= xbL + 10 * S; x += 6) wet.push([x, shoreY(x)]); G.f += italy_pg(wet.concat(wet.slice().reverse().map(function (p) { return [p[0], p[1] - 3 * S]; })));
  var rocks = [];
  function boulder(bx, by, r) { var bp = []; for (i = 0; i < 9; i++) { var a = i / 9 * 6.283, rr = r * (0.82 + rnd() * 0.3); bp.push([bx + Math.cos(a) * rr, by + Math.sin(a) * rr * (Math.sin(a) > 0 ? 0.35 : 0.72)]); }
    rocks.push([bx, by + r * 0.3, r]); }
  for (x = xE + 4 * S; x < xbL + 12 * S; x += (7 + rnd() * 12) * S) if (rnd() < 0.75) { var th0 = thetaAt(yFoot, x), br = (2.5 + rnd() * 4) * S * (1 - 0.35 * (1 - Math.cos(th0))); boulder(x, shoreY(x) + br * 0.1, br); }
  boulder(xE - 10 * S, yE + 6 * S, 3 * S); boulder(xE + Rr * 0.25, cY(yFoot, xE + Rr * 0.25) + 9 * S, 4.4 * S); boulder(xE + Rr * 0.3, cY(yFoot, xE + Rr * 0.3) + 12 * S, 2.6 * S);
  var bchTop = yV - 1.5 * S, bch = [], bchB = [];
  for (x = xbL; x <= W + 30; x += 8) { var tp0 = Math.min(1, (x - xbL) / (W * 0.08)), sb2 = shoreY(x), tb2 = cY(bchTop, x); bch.push([x, sb2 - (sb2 - tb2) * tp0 * tp0 * (3 - 2 * tp0)]); bchB.push([x, sb2]); }
  spread(xbL, bchTop + 3 * S, W - xbL, yFoot + bH * 0.4 - bchTop, 9 * S, 6 * S, rnd, 1);

  // the coast road along the top of the town, following the same contour round the shoulder
  var roadY0 = H * (ph ? 0.2 : 0.2), rw = 8 * S, rp = [], rx0 = Sx(roadY0 - Dk) + 3 * S;
  for (x = rx0; x <= W + 40; x += 8) rp.push([x, cY(roadY0, x) + 3 * S * Math.sin(x / 90)]);
  function roadAt(x) { return italy_lin(rp, x, 0); }
  G.g += italy_pg(rp.map(function (p) { return [p[0], p[1] - rw / 2]; }).concat(rp.slice().reverse().map(function (p) { return [p[0], p[1] + rw / 2]; })));
  G.f += italy_pg(rp.map(function (p) { return [p[0], p[1] + rw / 2]; }).concat(rp.slice().reverse().map(function (p) { return [p[0], p[1] + rw / 2 + 6 * S]; })));

  // the town
  var O = italy_occ(W, H + 60, 2), gap = (ph ? 26 : 30) * S, wins = [], shutA = [], lemons = [], ldry = [], cols = ['a', 'a', 'a', 'b', 'b', 'b', 'c', 'c', 'c', 'd', 'd', 'e', 'e'];
  function band(x0, x1, t0, t1, b0, b1) { var d = x1 - x0 || 1; return O.band(x0, x1, function (X) { return t0 + (t1 - t0) * (X - x0) / d; }, function (X) { return b0 + (b1 - b0) * (X - x0) / d; }); }
  function vis(x0, x1, yb) { return O.vis(x0, x1, yb); }
  function oLine(pts) { var d = '', run = []; for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[i + 1] || a, n = i < pts.length - 1 ? Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5)) : 1;
      for (var k = 0; k < n; k++) { var u = i < pts.length - 1 ? k / n : 0, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u; if (y <= O.at(x) + 0.3) run.push([x, y]); else { if (run.length > 1) d += pline(run); run = []; } } }
    if (run.length > 1) d += pline(run); return d; }
  var HW = {a: '', c: '', g: '', h: ''}, HS = {a: '', g: ''}, HA = {b: '', e: '', h: ''};
  function mark() { return [HW.a.length, HW.c.length, HW.g.length, HW.h.length, HS.a.length, HS.g.length, N.d.length, N.f.length, wins.length, shutA.length]; }
  function undo(p, q) { function cut(o, k, j) { o[k] = o[k].slice(0, p[j]) + o[k].slice(q[j]); } cut(HW, 'a', 0); cut(HW, 'c', 1); cut(HW, 'g', 2); cut(HW, 'h', 3); cut(HS, 'a', 4); cut(HS, 'g', 5); cut(N, 'd', 6); cut(N, 'f', 7); wins.splice(p[8], q[8] - p[8]); for (var j = p[9]; j < q[9]; j++) shutA[j] = null; }
  function windowAt(wx, wy, ww, wh, arch, dark) { var sh = arch ? italy_arch(wx, wy, ww, wh) : rect(wx, wy, ww, wh); var lit = dk && !dark && RL() < 0.62; if (lit) { HW.g += sh; wins.push([wx + ww / 2, wy + wh / 2, ww]); } else HW.a += sh; }
  function bougainDrape(x, y, len) { for (var q = 0; q < len; q += 4 * S) { var bx = x + Math.sin(q * 0.4) * 2 * S, by = y + q, r = (4.6 - q / len * 2.2) * S; if (vis(bx - r, bx + r, by + r)) { N.f += italy_bougain(bx, by, r, rnd); if (q < 6 * S) N.d += italy_e(bx + 2 * S, by + 1.5 * S, r * 0.8, r * 0.5); } } }
  function house(o) {
    var x = o.x, w = o.w, top = o.top, base = o.base, x1 = x + w, sx = o.sx || o.d * 0.8, sy = o.sy || o.d * 0.55, col = o.col, hgt = base - top, kk = o.k || 1, th = o.th || 0;
    if (O.min(x, x1 + sx) < top - sy * 2 - 10 * S) return;
    if (o.perch) { var sub = gap * (o.row < 0 ? 0.25 : 0.6) * kk, sb0 = base, sb1 = base + sub;
      M.a += band(x + 1.5 * S, x1 - 1 * S, sb0, sb0, sb1 - 3 * S, sb1); M.g += band(x1 - 4 * S, x1 - 1 * S, sb0, sb0, sb1, sb1) + band(x + 1.5 * S, x1 - 1 * S, sb0, sb0, sb0 + 1.8 * S, sb0 + 1.8 * S);
      var cat = sub < 12 * S ? 2 * S : 3 * S, cah = Math.min(8 * S, sub - cat - 2.6 * S), caw = Math.min(6 * S, cah * 1.1); if (cah >= 3.5 * S && vis(x + w * 0.3, x + w * 0.3 + caw, sb0 + cat + cah)) N.a += italy_arch(x + w * 0.3, sb0 + cat, caw, cah);
      M.g += O.band(x1 - 1 * S, x1 + 7 * S, function (X) { return sb0 + (X - x1) * 0.5; }, function () { return sb1 + 4 * S; });
      O.put(x + 1.5 * S, x1 - 1 * S, function () { return sb0; }); }
    var fr = band(x, x1, top, top, base, base), sd = band(x1, x1 + sx, top, top - sy, base, base - sy);
    M[col] += fr + sd; M.g += sd + band(x, x1, top, top, top + 2 * S * kk, top + 2 * S * kk); if (o.haze) M.h += fr + sd;
    var pitched = o.pitch && vis(x - 2 * S, x1 + sx + 2 * S, top + 1), roofTop = top - sy, flatVis = vis(x, x1 + sx, top + 1);
    if (pitched) { var e = 1.6 * S * kk, rh = Math.min(w * 0.22 + sx * 0.3, 9 * S * kk), rl = x + Math.min(w * 0.3, 10 * S) + sx * 0.5, rr = x1 - Math.min(w * 0.3, 10 * S) + sx * 0.5, ry = top - sy * 0.5 - rh;
      M.f += italy_pg([[x - e, top + 1.4 * S], [x1 + e, top + 1.4 * S], [x1 + sx + e * 0.6, top - sy + 0.6 * S], [rr, ry], [rl, ry]]);
      M.g += italy_pg([[x1 + e, top + 1.4 * S], [x1 + sx + e * 0.6, top - sy + 0.6 * S], [rr, ry]]) + band(x, x1, top + 1.4 * S, top + 1.4 * S, top + 3.4 * S, top + 3.4 * S);
      for (var tl = 1; tl < 3; tl++) { var ty = top + 1.4 * S - (top + 1.4 * S - ry) * tl / 3, f0 = tl / 3; mLine += seg(x - e + (rl - x + e) * f0 + 1, ty, x1 + e + (rr - x1 - e) * f0 - 1, ty); }
      if (o.haze) M.h += italy_pg([[x - e, top + 1.4 * S], [x1 + e, top + 1.4 * S], [x1 + sx + e * 0.6, top - sy + 0.6 * S], [rr, ry], [rl, ry]]);
      roofTop = ry; }
    else { var tc = col === 'a' ? 'f' : 'a';
      var tpf = band(x, x + sx, top, top - sy, top, top) + band(x + sx, x1, top - sy, top - sy, top, top) + band(x1, x1 + sx, top - sy, top - sy, top, top - sy); M[tc] += tpf; if (o.haze) M.h += tpf;
      if (tc === 'a' && flatVis) M.g += italy_pg([[x1, top], [x1 + sx, top - sy], [x1 + sx, top - sy + 1.2 * S], [x1, top + 1.2 * S]]);
      if (flatVis) mLine += seg(x + 0.5, top + 0.7, x1 - 0.5, top + 0.7); }
    var sq = Math.max(0.5, o.sq || 1), fh = (ph ? 11 : 12.5) * S * kk, ww = (ph ? 4 : 4.6) * S * kk * sq, wh = (ph ? 6.4 : 7.4) * S * kk, nw = Math.max(1, Math.round((w - 5 * S * kk) / ((ph ? 10.5 : 12) * S * kk * sq))), arch = rnd() < 0.55, shc = rnd() < 0.6 ? (rnd() < 0.3 ? 'h' : 'c') : null, loggia = !o.church && rnd() < 0.12 && w > 30 * S, gwin = [];
    for (var fl = 0; th < 1.2; fl++) { var wy = top + (pitched ? 4.5 : 4) * S * kk + fl * fh; if (wy + wh > base - 2 * S * kk) break;
      var ground = o.row === 0 && th < 0.3 && wy + wh + fh > base - 2 * S;
      if (fl === 0 && loggia && vis(x + 3 * S, x1 - 3 * S, wy + wh + 1)) { var na = Math.max(3, Math.round((w - 6 * S) / (7 * S))), aw = (w - 6 * S) / na; for (i = 0; i < na; i++) windowAt(x + 3 * S + i * aw + aw * 0.12, wy - 1 * S, aw * 0.76, wh + 2 * S, true, true); M.g += band(x + 2 * S, x1 - 2 * S, wy + wh + 1 * S, wy + wh + 1 * S, wy + wh + 2.2 * S, wy + wh + 2.2 * S); if (dk) wins.push([x + w / 2, wy + wh / 2, w * 0.4]); continue; }
      var bal = !ground && th < 0.7 && rnd() < 0.22, flower = rnd() < 0.25, swing = 0;
      for (i = 0; i < nw; i++) { var wx = x + w * (i + 0.5) / nw - ww / 2, pad = shc ? ww * 0.62 : 0.5 * S;
        if (!vis(wx - pad, wx + ww + pad, wy + wh + (flower ? 2.5 * S : 0.6))) continue;
        if (ground && i === 0) { var dw = ww * 1.5, dx2 = x + Math.min(w * 0.3, 10 * S) - dw / 2; if (vis(dx2, dx2 + dw, base)) { if (rnd() < 0.4) HW.h += italy_arch(dx2, base - 11 * S, dw, 11 * S); else HW.a += italy_arch(dx2, base - 11 * S, dw, 11 * S); continue; } }
        var m0 = mark(); windowAt(wx, wy, ww, wh, arch);
        if (shc) { if (shc === 'c' && swing === 0 && shutA.length < (ph ? 5 : 9) && rnd() < 0.2 && wy > H * (ph ? 0.35 : 0.45)) { shutA.push([wx, wy, ww, wh]); swing = 1; HS.a += HW.a.slice(m0[0]); HW.a = HW.a.slice(0, m0[0]); HS.g += HW.g.slice(m0[2]); HW.g = HW.g.slice(0, m0[2]); }
          else HW[shc] += rect(wx - ww * 0.58, wy, ww * 0.5, wh) + rect(wx + ww * 1.08, wy, ww * 0.5, wh); }
        if (flower && !bal) { N.d += rect(wx - 0.6 * S, wy + wh, ww + 1.2 * S, 1.6 * S); N.f += italy_c(wx + ww * 0.2, wy + wh, 1.2 * S) + italy_c(wx + ww * 0.75, wy + wh - 0.2 * S, 1.3 * S); }
        if (ground) gwin.push([wx - pad, wx + ww + pad, m0, mark()]);
      }
      if (bal) { var bx0 = x + 2.5 * S, bx1 = x1 - 2.5 * S, by = wy + wh + 0.6 * S; if (vis(bx0 - S, bx1 + S, by + 2.5 * S)) {
        mRail += seg(bx0, wy + wh * 0.45, bx1, wy + wh * 0.45); for (var px = bx0; px <= bx1 + 0.1; px += 2.4 * S) mRail += seg(px, wy + wh * 0.45, px, by);
        mLine += seg(bx0 - S, by, bx1 + S, by); M.g += band(bx0 - S, bx1 + S, by + 0.4 * S, by + 0.4 * S, by + 2.4 * S, by + 2.4 * S);
        if (rnd() < 0.6) N.f += italy_bougain(bx0 + 2 * S, wy + wh * 0.5, 3 * S, rnd); if (rnd() < 0.5) N.d += italy_tuft(bx1 - 2.5 * S, wy + wh * 0.55, 1.8 * S, 0.5); } }
      if (fl === 0 && !pitched && th < 0.7 && rnd() < 0.09 && w > 22 * S) { var ax0 = x + 2 * S, ax1 = x1 - 2 * S, ay = wy - 1.5 * S, ah = 5 * S; if (vis(ax0 - 1.5 * S, ax1 + 1.5 * S, ay + ah)) { var ns = Math.max(3, Math.round((ax1 - ax0) / (3.5 * S))), aw2 = (ax1 - ax0) / ns, ac = rnd() < 0.5 ? 'h' : 'e';
        for (i = 0; i < ns; i++) { var s0 = ax0 + i * aw2, sp = italy_pg([[s0, ay], [s0 + aw2, ay], [s0 + aw2 + (i - ns / 2 + 1) * 0.3 * S, ay + ah], [s0 + (i - ns / 2) * 0.3 * S, ay + ah]]); if (i % 2) HA.b += sp; else HA[ac] += sp; } } }
    }
    if (o.row === 0 && th < 0.3 && rnd() < 0.5 && w > 26 * S) { var aX = x + w * 0.5, aY = base - 13 * S; if (vis(aX - 9 * S, aX + 9 * S, aY + 5 * S)) { var ac2 = rnd() < 0.5 ? 'h' : 'e', dr = x + Math.min(w * 0.3, 10 * S) + ww * 0.75 + 1.2 * S, ak = Math.max(0.5, Math.min(1, (x1 - 1.5 * S - dr) / (18.4 * S))) * S; aX = Math.min(x1 - 1.5 * S - 9.8 * ak, Math.max(aX, dr + 8.6 * ak));
      for (i = gwin.length - 1; i >= 0; i--) if (gwin[i][1] > aX - 9 * ak && gwin[i][0] < aX + 10 * ak) undo(gwin[i][2], gwin[i][3]);
      HW[dk ? 'g' : 'a'] += rect(aX - 6.8 * ak, aY + 2 * S, 7 * ak, 9.6 * S) + rect(aX + 1 * ak, aY + 2 * S, 7 * ak, 9.6 * S); if (dk) wins.push([aX, aY + 7 * S, 10 * ak]);
      for (i = 0; i < 5; i++) { var sq = italy_pg([[aX - 8 * ak + i * 3.2 * ak, aY], [aX - 4.8 * ak + i * 3.2 * ak, aY], [aX - 4.2 * ak + i * 3.4 * ak, aY + 5 * S], [aX - 7.6 * ak + i * 3.4 * ak, aY + 5 * S]]); if (i % 2) HA.b += sq; else HA[ac2] += sq; } } }
    if (rnd() < 0.2 && th < 1) bougainDrape(rnd() < 0.5 ? x + 2.5 * S : x1 - 2.5 * S, top + 2 * S, Math.min(hgt * 0.7, 26 * S));
    if (!pitched && flatVis && th < 0.9) { var rk = rnd(), rcx = x + w * 0.5 + sx * 0.5, rcy = top - sy * 0.5;
      if (rk < 0.18 && w > 22 * S) { var cr = Math.min(w * 0.2, 7 * S); M.a += italy_dome(rcx, rcy + 0.5 * S, cr, cr * 0.8); M.g += italy_domeR(rcx, rcy + 0.5 * S, cr, cr * 0.8); roofTop = Math.min(roofTop, rcy - cr * 0.85); O.put(rcx - cr, rcx + cr, function () { return rcy - cr * 0.6; }, 1); O.fit(rcx - cr, rcx + cr, function (X) { var u = (X - rcx) / cr; return rcy + 0.5 * S - cr * 0.8 * Math.sqrt(Math.max(0, 1 - u * u)); }); }
      else if (rk < 0.32 && w > 24 * S) { var p0 = x + 4 * S, p1 = x1 - 3 * S, pt = top - sy * 0.3 - 8 * S; nWood += seg(p0, top - 0.5, p0, pt) + seg(p1, top - 0.5, p1, pt) + seg(p0 - 2 * S, pt, p1 + 2 * S, pt); for (var vx = p0; vx < p1; vx += 5 * S) N.d += italy_e(vx + 2 * S, pt - 0.5 * S, 3.4 * S, 2 * S); roofTop = Math.min(roofTop, pt - 2.5 * S); }
      else if (rk < 0.5) { N.d += italy_tuft(x + 4 * S, top - sy * 0.4 - 1.5 * S, 2.2 * S, 0.4); if (rnd() < 0.5) N.f += italy_bougain(x1 - 2 * S, top - sy * 0.6 - 2 * S, 3.4 * S, rnd); }
      if (rk > 0.6 && rk < 0.75 && w > 34 * S && hgt > 2 * fh && ldry.length < 4) { var lcp = []; for (var lcx = x1 + 3 * S; lcx >= x - 3 * S; lcx -= 2) lcp.push([lcx, Math.min(base, O.at(lcx))]); ldry.push([x + 3 * S, top + 2.6 * S, w - 6 * S, top + 2.6 * S, poly([[x - 3 * S, top - 6 * S], [x1 + 3 * S, top - 6 * S]].concat(lcp))]); } }
    O.put(x, x1 + sx, function (X) { return X < x + sx ? top - (X - x) * sy / sx : top - sy; });
    if (pitched) { O.put(x + w * 0.25, x1 + sx * 0.5 - w * 0.25, function () { return roofTop; }, 1); [[x - e, top + 1.4 * S, rl, ry], [rl, ry, rr, ry], [rr, ry, x1 + sx + e * 0.6, top - sy + 0.6 * S]].forEach(function (q) { O.fit(q[0], q[2], function (X) { return q[1] + (q[3] - q[1]) * (X - q[0]) / (q[2] - q[0]); }); }); }
    var xr = x1 + sx, L = Math.min(20 * S * kk, hgt * 0.75); M.g += O.band(xr, xr + L, function (X) { return top - sy + (X - xr) * 0.85; }, function () { return base; });
  }
  function terrace(x0, x1, b0, b1) { var th = 6 * S, yb = (b0 + b1) / 2, ts = yb - th;
    M.a += band(x0, x1, b0 - th, b1 - th, b0, b1); for (var tx = x0 + 3 * S; tx < x1 - 2 * S; tx += 6 * S) M.g += band(tx, tx + 3.5 * S, ts + 1.6 * S + (tx % 2) * S, ts + 1.6 * S + (tx % 2) * S, ts + 2.4 * S + (tx % 2) * S, ts + 2.4 * S + (tx % 2) * S);
    M.g += band(x0, x1, b0 - th, b1 - th, b0 - th + 1.2 * S, b1 - th + 1.2 * S); if (vis(x0, x1, Math.max(b0, b1) - th + 1)) mLine += seg(x0, b0 - th + 0.5, x1, b1 - th + 0.5);
    O.put(x0, x1, function (X) { return b0 - th + (b1 - b0) * (X - x0) / (x1 - x0); });
    for (var tx2 = x0 + 8 * S; tx2 < x1 - 6 * S; tx2 += 15 * S) { var tsx2 = b0 - th + (b1 - b0) * (tx2 - x0) / (x1 - x0), cy2 = tsx2 - 9 * S, tr = (6.5 + rnd() * 1.5) * S; if (!vis(tx2 - tr, tx2 + tr, tsx2)) continue;
      N.d += italy_e(tx2, cy2, tr, 6.5 * S) + italy_e(tx2 - 4 * S, cy2 + 2 * S, 4.6 * S, 4.2 * S) + italy_e(tx2 + 4.2 * S, cy2 + 1.6 * S, 4.6 * S, 4.2 * S); nWood += seg(tx2, tsx2, tx2, cy2 + 3 * S);
      for (i = 0; i < 4; i++) lemons.push([tx2 + (rnd() - 0.5) * tr * 1.5, cy2 + (rnd() - 0.3) * 5.5 * S, 1.8 * S]); }
    if (vis(x0, x1, Math.max(b0, b1) - th)) { var pgA = b0 - th - gap * 0.72, pgB = b1 - th - gap * 0.72, pgy = function (X) { return pgA + (pgB - pgA) * (X - x0) / (x1 - x0); }; for (var px2 = x0 + 1; px2 <= x1; px2 += 24 * S) nWood += seg(px2, pgy(px2) + gap * 0.72, px2, pgy(px2)); nWood += seg(x0 + 1, pgA, x1, pgB); for (var nx = x0 + 4 * S; nx < x1 - 3 * S; nx += 6 * S) nFoam += seg(nx, pgy(nx), nx + 4 * S, pgy(nx + 4 * S) + 1.8 * S); }
  }
  function stairs(x0, x1, yb) { var top = yb - gap * 1.1; M.a += band(x0, x1, top, top, yb, yb); for (var sy2 = yb - 2.4 * S; sy2 > top + 1; sy2 -= 2.8 * S) M.g += band(x0, x1, sy2, sy2, sy2 + 0.9 * S, sy2 + 0.9 * S);
    M.g += band(x0, x0 + 1.4 * S, top, top, yb, yb); O.put(x0, x1, function () { return top; }); }
  function green(x0, x1, yb, kg) { var cx = (x0 + x1) / 2, kd = rnd(), S = (kg || 1) * S0;
    if (kd < 0.4) { var hh = (30 + rnd() * 20) * S; if (vis(cx - 5 * S, cx + 5 * S, yb - gap * 0.3)) N.d += italy_cypress(cx, yb - gap * 0.3, hh, 5 * S); }
    else if (kd < 0.7) { var r = Math.min((x1 - x0) * 0.5, 9 * S), cy = yb - gap * 0.55; if (vis(cx - r, cx + r, cy + r * 0.6)) { N.d += italy_tuft(cx, cy, r * 0.75, 0.5); for (i = 0; i < 3; i++) lemons.push([cx + (rnd() - 0.5) * r * 1.4, cy + (rnd() - 0.4) * r * 0.8, 1.7 * S]); } }
    else { var r2 = (x1 - x0) * 0.45; if (vis(cx - r2, cx + r2, yb - gap * 0.45)) { N.d += italy_tuft(cx, yb - gap * 0.6, r2 * 0.6, 0.3); N.f += italy_bougain(cx + r2 * 0.2, yb - gap * 0.7, r2 * 0.6, rnd); } } }

  var rC = ph ? 3 : 2, cyB = yV - 1.5 * S - rC * gap, cw = (ph ? 50 : 64) * S, cX = Math.max(xcOf(cyB) + W * 0.06 + cw * 0.5, W * (ph ? 0.6 : 0.62)), tW = 20 * S, tX = cX - cw / 2 - tW - 2 * S, cSpan = [tX - 3 * S, cX + cw / 2 + 14 * S];
  var bells = [], belfry = '', domeA = [0, 0, 1], churchA = [cX, cyB - gap, cw];
  function church() { var ch = gap * 2.1, top = cyB - ch, d = 18 * S, sx = d * 0.8, sy = d * 0.55, x0 = cX - cw / 2, x1 = cX + cw / 2;
    M.c += band(x0, x1, top, top, cyB, cyB) + band(x1, x1 + sx, top, top - sy, cyB, cyB - sy); M.g += band(x1, x1 + sx, top, top - sy, cyB, cyB - sy);
    M.f += italy_pg([[x0 - 2 * S, top + 0.5], [cX, top - 15 * S], [x1 + 2 * S, top + 0.5], [x1 + 2 * S + sx, top + 0.5 - sy], [cX + sx, top - 15 * S - sy], [x0 - 2 * S + sx, top + 0.5 - sy]]); O.fit(cX, cX + sx, function (X) { return top - 15 * S - (X - cX) * sy / sx; }); O.fit(cX + sx, x1 + 2 * S + sx, function (X) { return top - 15 * S - sy + (X - cX - sx) * (15 * S + 0.5) / (x1 + 2 * S - cX); });
    var pd = italy_pg([[x0 - 2 * S, top + 0.5], [cX, top - 15 * S], [x1 + 2 * S, top + 0.5]]); M.c += pd; M.g += italy_pg([[cX, top - 15 * S], [x1 + 2 * S, top + 0.5], [x1 + 2 * S + sx, top + 0.5 - sy], [cX + sx, top - 15 * S - sy]]);
    mLine += oLine([[x0 - 2 * S, top + 0.5], [cX, top - 15 * S], [x1 + 2 * S, top + 0.5]]) + oLine([[x0, top + 2 * S], [x1, top + 2 * S]]) + oLine([[x0 + 2 * S, top], [x0 + 2 * S, cyB]]) + oLine([[x1 - 2 * S, top], [x1 - 2 * S, cyB]]) + oLine([[x0, cyB - ch * 0.48], [x1, cyB - ch * 0.48]]);
    windowAt(cX - 5.5 * S, top - 6 * S, 11 * S, 11 * S, true, true); N.b += italy_c(cX, top - 0.5 * S, 1.6 * S);
    if (vis(cX - 8 * S, cX + 8 * S, cyB)) { N.h += italy_arch(cX - 6.5 * S, cyB - 18 * S, 13 * S, 18 * S); mLine += 'M' + PT(cX - 8 * S, cyB) + ' L' + PT(cX - 8 * S, cyB - 13 * S) + ' A' + n1(8 * S) + ' ' + n1(8 * S) + ' 0 0 1 ' + PT(cX + 8 * S, cyB - 13 * S) + ' L' + PT(cX + 8 * S, cyB) + ' '; }
    [-0.33, 0.33].forEach(function (f) { var wx = cX + cw * f - 3 * S; if (vis(wx, wx + 6 * S, top + ch * 0.4)) windowAt(wx, top + ch * 0.12 + 3 * S, 6 * S, 12 * S, true); });
    for (i = 0; i < 3; i++) M.a += band(cX - 10 * S - i * 3 * S, cX + 10 * S + i * 3 * S, cyB - 1 + i * 2 * S, cyB - 1 + i * 2 * S, cyB + 1 + i * 2 * S, cyB + 1 + i * 2 * S);
    var dR = cw * 0.4, dX = cX + sx * 0.5, dY = top - sy * 0.5 - 11 * S;
    M.a += rect(dX - dR, dY, dR * 2, 12 * S);
    var pedY = function (X) { return top + 0.5 - (15 * S + 0.5) * Math.max(0, 1 - Math.abs(X - cX) / (cw / 2 + 2 * S)); };
    for (i = -2; i <= 0; i++) { var dwx = dX + i * dR * 0.3 - 1.8 * S, dwb = Math.min(dY + 8 * S, pedY(dwx) - 0.6 * S, pedY(dwx + 3.6 * S) - 0.6 * S); if (dwb - dY - 2 * S >= 3 * S) windowAt(dwx, dY + 2 * S, 3.6 * S, dwb - dY - 2 * S, true, true); }
    var dh = dR * 1.08; N.c += italy_dome(dX, dY, dR, dh);
    var dia = ''; for (j = 0; j < 5; j++) for (i = -6; i <= 6; i++) { var qx = dX + (i + (j % 2) * 0.5) * dR * 0.27, qy = dY - dR * 0.16 - j * dR * 0.2, qr = dR * 0.085, ex = (qx - dX) / dR, ey = (dY - qy) / dh; if (ex * ex + ey * ey < 0.76) dia += italy_pg([[qx, qy - qr * 1.3], [qx + qr, qy], [qx, qy + qr * 1.3], [qx - qr, qy]]); }
    N.g += dia + rect(dX - dR, dY - 1.6 * S, dR * 2, 2 * S);
    N.b += rect(dX - 3.4 * S, dY - dh - 8 * S, 6.8 * S, 9 * S) + italy_dome(dX, dY - dh - 8 * S, 4.4 * S, 4.6 * S) + italy_c(dX, dY - dh - 15 * S, 1.8 * S);
    domeA = [dX, dY - dh * 0.5, dR];
    O.put(x0, x1 + sx, function (X) { return X < x0 + sx ? top - (X - x0) * sy / sx : top - sy; }); O.put(cX - 3 * S, cX + 3 * S, function () { return top - 15 * S; }, 1); O.fit(x0 - 2 * S, x1 + 2 * S, pedY);
    O.put(dX - dR, dX + dR, function (X) { var u = (X - dX) / dR; return dY - dh * Math.sqrt(Math.max(0, 1 - u * u)); });
    var tH = gap * 3.4, tt = cyB - tH, td = 10 * S, tsx = td * 0.8, tsy = td * 0.55;
    M.a += band(tX, tX + tW, tt, tt, cyB, cyB) + band(tX + tW, tX + tW + tsx, tt, tt - tsy, cyB, cyB - tsy); M.g += band(tX + tW, tX + tW + tsx, tt, tt - tsy, cyB, cyB - tsy);
    for (i = 1; i < 4; i++) mLine += oLine([[tX, tt + tH * i / 4], [tX + tW, tt + tH * i / 4]]);
    belfry = italy_arch(tX + tW * 0.1, tt + 5 * S, tW * 0.36, 13 * S) + italy_arch(tX + tW * 0.54, tt + 5 * S, tW * 0.36, 13 * S);
    windowAt(tX + tW / 2 - 2.5 * S, tt + tH * 0.42, 5 * S, 9 * S, true);
    if (vis(tX, tX + tW, cyB - tH * 0.3)) { N.b += italy_c(tX + tW / 2, tt + tH * 0.27, 4.4 * S); nWood += seg(tX + tW / 2, tt + tH * 0.27, tX + tW / 2, tt + tH * 0.27 - 3 * S) + seg(tX + tW / 2, tt + tH * 0.27, tX + tW / 2 + 2.4 * S, tt + tH * 0.27); }
    M.a += italy_pg([[tX - 1.5 * S, tt], [tX + tW + 1.5 * S, tt], [tX + tW + tsx + 1.5 * S, tt - tsy], [tX + tsx - 1.5 * S, tt - tsy]]);
    N.c += italy_dome(tX + tW / 2 + tsx * 0.5, tt - tsy * 0.5, tW * 0.5, 11 * S); N.g += italy_c(tX + tW / 2 + tsx * 0.5, tt - tsy * 0.5 - 12.5 * S, 2.1 * S);
    bells = [[tX + tW * 0.28, tt + 9 * S], [tX + tW * 0.72, tt + 9 * S]];
    O.put(tX, tX + tW + tsx, function () { return tt - tsy - 10 * S; }, 1); O.fit(tX - 1.5 * S, tX + tW + tsx + 1.5 * S, function (X) { return tt - tsy * Math.max(0, Math.min(1, (X - tX + 1.5 * S) / tsx)); }); O.fit(tX + tsx * 0.5, tX + tW + tsx * 0.5, function (X) { var u = (X - tX - tsx * 0.5) / (tW * 0.5) - 1; return tt - tsy * 0.5 - 11 * S * Math.sqrt(Math.max(0, 1 - u * u)); });
  }

  var swL = xcOf(bchTop) - Rr * 0.12;
  M.a += band(swL, W + 30, bchTop, bchTop, yV + 2.5 * S, yV + 2.5 * S); mLine += seg(swL, bchTop + 0.5, W + 30, bchTop + 0.5); M.g += band(swL, W + 30, yV + 1.2 * S, yV + 1.2 * S, yV + 2.5 * S, yV + 2.5 * S);
  O.put(swL, W + 30, function () { return bchTop; });
  var tRows = 4, roadBot = function (x) { return roadAt(x) + rw / 2 + 2 * S; }, r, yb, lastCol = '';
  for (r = -1; r < 40; r++) {
    yb = r < 0 ? yFoot - 2 * S : bchTop - r * gap; if (r >= 0 && yb - gap * 0.55 < roadBot(W)) break;
    var xcR = xcOf(yb), inT = r > 0 && yb - gap * 0.9 < roadBot(W) + tRows * gap * 0.92, tR = xcR + W * (ph ? 0.08 : 0.1), tL = xcR - Rr * 0.45, xx = W + 20 - rnd() * 8 * S;
    for (var guard = 0; guard < 400; guard++) {
      var th = thetaAt(yb, xx); if (th > thMax || xx < -20) break;
      var kk = 1 - 0.34 * (1 - Math.cos(th)), cs = Math.max(0.16, Math.cos(th)), sn = Math.sin(th);
      if (r < 0 && (th < 0.35 || xx > xbL)) { xx -= 6 * S; continue; }
      if (inT && xx <= tR && xx > tL + 10 * S) { terrace(tL, xx, cY(yb, tL), cY(yb, xx)); xx = tL - 3 * S; continue; }
      if (r === rC && xx <= cSpan[1] && xx > cSpan[0]) { church(); xx = cSpan[0] - 2 * S; continue; }
      var gk = rnd();
      if (r < 0 && gk < 0.4) { xx -= (12 + rnd() * 20) * S * cs; continue; }
      if (r >= 0 && gk < 0.05 && th < 0.5) { var sw = (8 + rnd() * 4) * S; stairs(xx - sw, xx, cY(yb, xx - sw / 2)); xx -= sw; continue; }
      if (r >= 0 && gk < 0.1 + 0.36 * th / thMax) { var gw = ((10 + rnd() * 14) * cs + 6 * sn) * S * kk; green(xx - gw, xx, cY(yb, xx - gw / 2), kk); xx -= gw; continue; }
      var w = (ph ? 18 + rnd() * 24 : 24 + rnd() * 36) * S, fw = Math.max(3 * S, w * kk * cs), x0 = xx - fw, bse = cY(yb, xx - fw * 0.5) - (r > 0 && rnd() < 0.3 ? rnd() * gap * 0.25 * kk : 0);
      var hh2 = gap * (1.05 + rnd() * 0.65) * kk; if (rnd() < 0.12) hh2 = gap * (1.8 + rnd() * 0.5) * kk; if (r < 0) hh2 = gap * (0.75 + rnd() * 0.45) * kk;
      var top = bse - hh2, lim = Math.max(roadBot(x0), roadBot(xx)) + 2 * S; if (top < lim) top = lim;
      if (r >= 0 && r < rC && xx > cSpan[0] - 6 * S && x0 < cSpan[1]) top = Math.max(top, cyB + (rC - r - 1) * 2 * S - 2 * S);
      if (bse - top > gap * 0.45 * kk) { var col = cols[Math.floor(rnd() * cols.length)]; if (col === lastCol) col = cols[Math.floor(rnd() * cols.length)]; lastCol = col; var dd = (7 + rnd() * 5) * S * kk;
        house({x: x0, w: fw, top: top, base: bse, col: col, d: dd, sx: dd * 0.8 + w * kk * sn * 0.42, sy: dd * 0.55, pitch: rnd() < 0.3, row: r, k: kk, sq: cs, th: th, haze: th > 0.78, perch: r < 0 || (th > 0.6 && rnd() < 0.3)}); }
      xx = x0 - (rnd() < 0.25 ? (1 + rnd() * 5) * S * cs : 0);
    }
  }
  for (k = rp.length - 2; k >= 0; k--) { var pa = rp[k], pb = rp[k + 1]; N.b += band(pa[0], pb[0], pa[1] + rw / 2 - 0.5, pb[1] + rw / 2 - 0.5, pa[1] + rw / 2 + 3.2 * S, pb[1] + rw / 2 + 3.2 * S); if (k % 3 === 0 && vis(pa[0] - 1.6 * S, pa[0] + 1.6 * S, pa[1] + rw / 2 + 3 * S)) N.b += rect(pa[0] - 1.6 * S, pa[1] + rw / 2 - 2 * S, 3.2 * S, 3 * S); }
  O.put(rp[0][0], W + 40, function (X) { return roadAt(X) + rw / 2 - 2 * S; });
  var up = []; for (x = rx0 + 8 * S; x < W - 4; x += (26 + rnd() * 44) * S) up.push(x);
  for (k = up.length - 1; k >= 0; k--) { x = up[k]; var rt = roadAt(x) - rw / 2 - 0.5, kd = rnd(), thu = thetaAt(roadY0, x), ku = 1 - 0.34 * (1 - Math.cos(thu));
    if (kd < 0.5) { var w2 = (20 + rnd() * 22) * S * ku * Math.max(0.3, Math.cos(thu)), h2 = (16 + rnd() * 12) * S * ku; if (rt - h2 > ridgeY(x) + 8 * S) house({x: x, w: w2, top: rt - h2, base: rt, col: cols[Math.floor(rnd() * cols.length)], d: 8 * S * ku, sx: 8 * S * ku * 0.8 + 20 * S * ku * Math.sin(thu) * 0.42, pitch: rnd() < 0.5, row: 9, k: ku, sq: Math.cos(thu), th: thu, haze: thu > 0.78}); }
    else if (kd < 0.75) { if (vis(x - 5 * S, x + 5 * S, rt)) N.d += italy_cypress(x, rt, (24 + rnd() * 14) * S * ku, 4.6 * S * ku); }
    else if (vis(x - 3 * S, x + 3 * S, rt) && rt - 26 * S > ridgeY(x)) { var pu = ku * S; N.d += italy_e(x, rt - 22 * pu, 17 * pu, 6 * pu) + italy_e(x - 9 * pu, rt - 20 * pu, 9 * pu, 4.6 * pu) + italy_e(x + 10 * pu, rt - 21 * pu, 9.5 * pu, 4.6 * pu); nWood += 'M' + PT(x, rt) + ' Q' + PT(x - 2 * pu, rt - 12 * pu) + ' ' + PT(x + 3 * pu, rt - 19 * pu) + ' '; }
  }
  for (y = y0 + H * 0.04; y < yE - 8 * S; y += (18 + rnd() * 26) * S) { var px = Sx(y) + (5 + rnd() * 16) * S, ps = (0.65 + rnd() * 0.35) * S; if (!vis(px - 4 * S, px + 4 * S, y) || y - 22 * ps < ridgeY(px)) continue;
    if (rnd() < 0.6) { var lean = -(3 + rnd() * 6) * ps; nWood += 'M' + PT(px, y) + ' Q' + PT(px + lean * 0.3, y - 10 * ps) + ' ' + PT(px + lean, y - 18 * ps) + ' ';
      N.d += italy_e(px + lean, y - 21 * ps, 13 * ps, 4.6 * ps) + italy_e(px + lean - 7 * ps, y - 19 * ps, 7 * ps, 3.6 * ps) + italy_e(px + lean + 7 * ps, y - 20 * ps, 8 * ps, 3.8 * ps); }
    else N.d += italy_cypress(px, y, (24 + rnd() * 14) * ps, 4.4 * ps); }

  // the land, the beach and the town in one stack; nothing of the town reaches past the water's edge
  add(bg, 'd', G.d, C.rock); add(bg, 'e', G.e, C.veg); add(bg, 'f', G.f, C.shade); add(bg, 'g', G.g, C.sand); stk(bg, 't', gT, C.strata, 1.2);
  add(mid, 'a', M.a, C.white); add(mid, 'b', M.b, C.pink); add(mid, 'c', M.c, C.lemonW); add(mid, 'd', M.d, C.peach); add(mid, 'e', M.e, C.coral); add(mid, 'f', M.f, C.roof); add(mid, 'g', M.g, C.mshade); add(mid, 'h', M.h, C.haze2);
  stk(mid, 't', mLine, C.line, 0.9); q_p(mid, belfry + HS.a, C.win); q_p(mid, HS.g, C.lemon);
  var town = q_take(mid); mid.raw = q_take(bg);
  var bsh = bchB.slice(), wetP = bsh.map(function (p) { return [p[0], p[1] - (6 + 1.6 * Math.sin(p[0] / 23) + 1.2 * Math.sin(p[0] / 9)) * S * Math.min(1, (p[0] - xbL) / (W * 0.06))]; });
  q_p(mid, poly(bch.concat(bsh.slice().reverse())), q_lin(mid, 0, bchTop, 0, yFoot + bH * 0.4, dk ? [[0, '#5E5B78'], [1, '#4A4864']] : [[0, '#FAF0DC'], [0.6, '#F3E2C3'], [1, '#E9D0A6']])); q_p(mid, poly(wetP.concat(bsh.slice().reverse())), dk ? '#35395A' : '#CDAF86', 'opacity="0.6"');
  var pb = ['', '', '']; for (i = 0; i < (ph ? 90 : 300); i++) { x = xbL + W * 0.02 + R() * (W - xbL); y = bchTop + 4 * S + R() * (shoreY(x) - bchTop - 5 * S); if (y < cY(bchTop, x) + 4 * S || y > shoreY(x) - 2 * S || (x < xbL + W * 0.06 && y < shoreY(x) - 8 * S)) continue; pb[Math.floor(R() * 3)] += italy_bit(x, y, (0.8 + R() * 1.5) * S, R, 5, 0.6); } [dk ? '#3C3A56' : '#C9AD88', dk ? '#7A7896' : '#FFFAEE', dk ? '#4A4766' : '#B7A08C'].forEach(function (c, n) { q_p(mid, pb[n], c, 'opacity="0.75"'); });
  var cp = [[-60, -60], [W + 60, -60], [W + 60, shoreY(W + 30)]]; for (x = W + 30; x > xE; x -= 6) cp.push([x, shoreY(x) + 1]); cp.push([xE - 2 * S, yE + 1], [-60, yE + 1]); q_clip(mid, poly(cp), function () { mid.raw += town; });
  add(near, 'a', N.a, C.win); add(near, 'b', N.b, C.pure); add(near, 'c', N.c, C.green); add(near, 'd', N.d, C.leaf); add(near, 'e', N.e, C.red); add(near, 'f', N.f, C.bougain); add(near, 'g', N.g, C.lemon); add(near, 'h', N.h, C.blue);
  stk(near, 's', nWood, C.wood, 1.3 * S); stk(near, 't', nFoam, C.foam, 1.1 * S); q_flat(near);
  var hs = Lay(0); q_p(hs, HW.a, C.win); q_p(hs, HW.g, C.lemon); q_p(hs, HW.c, C.green); q_p(hs, HW.h, C.blue); q_k(hs, mRail, C.rail, 0.8); q_p(hs, HA.b, C.pure); q_p(hs, HA.e, C.red); q_p(hs, HA.h, C.blue); near.raw = (hs.raw || '') + near.raw;

  // rocks under the headland, where the houses' walls meet the sea, with foam in front of them
  var rk = dk ? {a: '#4A4868', b: '#6E6C90', d: '#26243E', f: '#A9C4E6'} : {a: '#C9A888', b: '#EFDABA', d: '#8A6C5E', f: '#FFFFFF'}, rd = '', ra = '', rb = '', rf = '', rf2 = ''; function stone(x, y, r) { var t = (R() - 0.5) * 0.3; rd += poly([[x - r * 1.05, y + r * 0.34], [x - r * 0.8, y - r * 0.4], [x - r * 0.3, y - r * (0.86 + t)], [x + r * 0.3, y - r * (0.9 - t)], [x + r * 0.86, y - r * 0.36], [x + r * 1.1, y + r * 0.34]]); ra += poly([[x - r * 0.98, y + r * 0.14], [x - r * 0.78, y - r * 0.42], [x - r * 0.3, y - r * (0.86 + t)], [x + r * 0.26, y - r * (0.88 - t)], [x + r * 0.12, y - r * 0.3], [x + r * 0.24, y + r * 0.14]]); rb += poly([[x - r * 0.72, y - r * 0.4], [x - r * 0.3, y - r * (0.86 + t)], [x + r * 0.26, y - r * (0.88 - t)], [x - r * 0.04, y - r * 0.5]]); rf += italy_rip(x - r * 1.3, y + r * 0.42, r * 2.7, r * 0.42); if (R() < 0.6) rf2 += italy_rip(x - r * 1.5, y + r * 0.42 + 2.6 * S, r * 2.4, r * 0.24); }
  for (x = xE + 1 * S; x < xbL + W * (ph ? 0.05 : 0.035); x += (4 + R() * 6) * S) stone(x, shoreY(x) + 0.6 * S, (3.2 + R() * 4.4) * S); rocks.slice(-3).forEach(function (q) { stone(q[0], q[1], q[2] * 1.25); }); q_p(near, rd, rk.d); q_p(near, ra, rk.a); q_p(near, rb, rk.b); q_p(near, rf2, rk.f, 'opacity="0.4"'); q_p(near, rf, rk.f, 'opacity="' + (dk ? 0.6 : 0.92) + '"');

  // the lido: steps from the promenade, rows of umbrellas in blocks of one color, sun beds, boats pulled up in the gaps
  var bLeft = xcOf(yFoot) - Rr * 0.05, uc = dk ? ['#8E4650', '#3A5C96', '#A88C50', '#2F7466'] : ['#E4553C', '#2F70C2', '#F2B22E', '#2A9A70'], ur = (ph ? 9.5 : 13) * S, pit = ur * 3.5, blk = ph ? 3 : 4, gapW = ph ? 26 * S : 34 * S, gaps = [], sd = dk ? '#1C1A38' : '#8A6A52', bT = function (u) { return bchTop + (shoreY(W * 0.7) - bchTop) * u; };
  var items = [], x0b = bLeft + (ph ? 22 : 30) * S, bn = 0; for (x = x0b; x < W + 20 * S; bn++) { for (j = 0; j < blk; j++) { var ux = x + j * pit; if (ux < W + 10 * S) [0.36, 0.72].forEach(function (u, q) { var yy = bT(u) + (R() - 0.5) * 2 * S, xx = ux + (q ? pit * 0.26 : 0) + (R() - 0.5) * 3 * S; if (yy < shoreY(xx) - 9 * S) items.push({x: xx, y: yy, c: uc[bn % 4], n: R()}); }); } x += blk * pit + pit * 0.26; gaps.push(x - pit * 0.5 + gapW * 0.42); x += gapW; }
  gaps.forEach(function (gx) { if (gx > W - 8 * S) return; var st = '', st2 = '', sw = 8 * S, yT = bchTop, yB = yV + 9 * S; for (k = 0; k < 4; k++) { y = yT + (yB - yT) * k / 4; st += rect(gx - sw - k * 0.7 * S, y, sw * 2 + k * 1.4 * S, (yB - yT) / 4 + 0.3); st2 += rect(gx - sw - k * 0.7 * S, y + (yB - yT) / 4 * 0.55, sw * 2 + k * 1.4 * S, (yB - yT) / 4 * 0.45); } q_p(near, st, dk ? '#A4A6C2' : '#FFF9EE'); q_p(near, st2, dk ? '#74769A' : '#D9C9BE'); });
  var shd = ''; items.forEach(function (o) { shd += ell(o.x + ur * 0.5, o.y + 0.6 * S, ur * 1.25, ur * 0.2); }); q_p(near, shd, sd, 'opacity="0.26"'); items.sort(function (a, b) { return a.y - b.y; });
  items.forEach(function (o) { var s = ur / 13; italy_bed(near, o.x + 3.4 * s, o.y + 1.2 * S, s, o.c, 1, dk); if (o.n < 0.7) italy_bed(near, o.x - 3.4 * s, o.y + 1.2 * S, s, o.c, -1, dk); italy_shade(near, o.x, o.y, ur, o.c, dk); });
  gaps.forEach(function (gx, n) { if (gx > W - 16 * S) return; italy_boat(near, gx + (n % 2 ? -2 : 2) * S, shoreY(gx) - 9 * S, (ph ? 26 : 34) * S, dk ? ['#3A5C96', '#8E4650', '#2F7466'][n % 3] : ['#2F70C2', '#D9503A', '#2A9A70'][n % 3], n % 2 ? -1 : 1, dk); });

  // the landing stage: stone foot on the sand, planks on posts out over the water
  var pX = xbL + (W - xbL) * 0.24, pY = shoreY(pX) - 5 * S, pL = ph ? 0 : H * 0.085, pdx = -pL * 0.18, pwd = 14 * S, pier = null;
  if (pL) { var PX = function (e, u) { return pX + pdx * u + e * pwd * (1 + u * 0.12); }, PY = function (u) { return pY + pL * u; }, ps = '', pr1 = '', wd2 = dk ? ['#7C6E86', '#6C5E78', '#887A92', '#3C3148'] : ['#D8B48A', '#C9A277', '#E3C49C', '#7A5638'];
    pier = [[PX(-0.05, 0), PY(0)], [PX(1.05, 0), PY(0)], [PX(1.05, 1), PY(1) + 8 * S], [PX(-0.05, 1), PY(1) + 8 * S]];
    q_p(near, poly([[PX(1, 0.1), PY(0.1) + 4 * S], [PX(1, 1), PY(1) + 6 * S], [PX(0, 1), PY(1) + 6 * S], [PX(0.05, 1) + 6 * S, PY(1) + 11 * S], [PX(1, 1) + 7 * S, PY(1) + 11 * S], [PX(1, 0.1) + 7 * S, PY(0.1) + 8 * S]]), dk ? '#081634' : '#14708A', 'opacity="0.4"');
    [0.22, 0.48, 0.74, 0.97].forEach(function (u) { [0, 1].forEach(function (e) { x = PX(e, u); y = PY(u); ps += rect(x - 1.3 * S, y, 2.6 * S, 9 * S); pr1 += italy_rip(x - 4 * S, y + 9 * S, 8 * S, 1.2 * S); }); }); q_p(near, ps, wd2[3]); q_p(near, pr1, rk.f, 'opacity="0.8"');
    q_p(near, poly([[PX(0, 1), PY(1)], [PX(1, 1), PY(1)], [PX(1, 1), PY(1) + 3.4 * S], [PX(0, 1), PY(1) + 3.4 * S]]) + poly([[PX(1, 0), PY(0)], [PX(1, 1), PY(1)], [PX(1, 1), PY(1) + 3 * S], [PX(1, 0) + 1 * S, PY(0) + 3 * S]]), wd2[3]); q_p(near, poly([[PX(0, 0), PY(0)], [PX(1, 0), PY(0)], [PX(1, 1), PY(1)], [PX(0, 1), PY(1)]]), wd2[1]);
    for (k = 0; k < 13; k++) { var u0 = k / 13 + 0.008, u1 = (k + 0.86) / 13; q_p(near, poly([[PX(-0.05 - R() * 0.03, u0), PY(u0)], [PX(1.04 + R() * 0.04, u0), PY(u0)], [PX(1.04, u1), PY(u1)], [PX(-0.05, u1), PY(u1)]]), wd2[Math.floor(R() * 3)]); } q_p(near, poly([[PX(-0.2, 0) - 2 * S, PY(0) - 3 * S], [PX(1.2, 0) + 2 * S, PY(0) - 3 * S], [PX(1.16, 0.05), PY(0.05)], [PX(-0.16, 0.05), PY(0.05)]]), dk ? '#9A9CB8' : '#F4EADB');
    ps = ''; [0, 1].forEach(function (e) { ps += rrect(PX(e, 0.93) - 1.5 * S, PY(0.93) - 5 * S, 3 * S, 6 * S, 1.2 * S); }); q_p(near, ps, dk ? '#4C3E54' : '#8A6242'); q_k(near, 'M' + PT(PX(1, 0.93), PY(0.93) - 3 * S) + 'q' + PT(9 * S, 5 * S) + ' ' + PT(13 * S, 11 * S), dk ? '#A9A6C4' : '#E9D9BC', n1(1 * S)); q_p(near, ell(PX(1, 0.93) + 13 * S, PY(0.93) + 9.6 * S, 3 * S, 2.6 * S), dk ? '#A8524E' : '#E8573E'); q_p(near, italy_rip(PX(1, 0.93) + 8 * S, PY(0.93) + 11.6 * S, 10 * S, 1.2 * S), rk.f, 'opacity="0.8"'); }

  // our terrace: a white balustrade with a lemon tree in a pot
  var bx1T = W * (ph ? 0.3 : 0.17), byT = H * 0.885, wh = dk ? ['#D3D6E8', '#B4B8D2', '#8286A8', '#5A5E84'] : ['#FFFFFF', '#FAF4EA', '#D8CDC4', '#A99C9C'], fpX = bx1T * (ph ? 0.32 : 0.3), fpT = byT - (ph ? 86 : 100) * S, fW = (ph ? 32 : 40) * S, fH = fW * 0.66;
  q_k(near, seg(fpX, byT - 1 * S, fpX, fpT), q_lin(near, fpX - 1.4 * S, 0, fpX + 1.4 * S, 0, [[0, wh[0]], [1, wh[2]]]), n1(2.8 * S)); q_p(near, circ(fpX, fpT - 2 * S, 2.8 * S), dk ? '#D9B660' : '#F0BE3A'); q_p(near, circ(fpX - 0.8 * S, fpT - 2.8 * S, 1 * S), '#FFF0B8');
  q_p(near, rect(-50, H - 11 * S, bx1T + 50, 40), wh[1]); q_p(near, rect(-50, H - 11 * S, bx1T + 50, 2.6 * S), wh[0]);
  var bh = H - 11 * S - byT - 8 * S, b0 = byT + 8 * S, prof = [[0, 3.8], [0.06, 3.8], [0.07, 2.4], [0.15, 1.7], [0.32, 2.2], [0.52, 3.5], [0.68, 4.1], [0.8, 3.4], [0.88, 2], [0.92, 2.9], [0.95, 3.9], [1, 3.9]], bg1 = italy_grad(near, [[0, wh[1]], [0.3, wh[0]], [0.68, wh[1]], [1, wh[2]]], 1);
  for (x = bx1T - 15 * S; x > -12 * S; x -= 14 * S) { q_p(near, 'M' + PT(x - prof[0][1] * S, b0) + prof.slice(1).map(function (q, n) { var p = prof[n]; return n > 1 && n < 8 ? 'C' + PT(x - p[1] * S, b0 + (p[0] * 0.5 + q[0] * 0.5) * bh) + ' ' + PT(x - q[1] * S, b0 + (p[0] * 0.5 + q[0] * 0.5) * bh) + ' ' + PT(x - q[1] * S, b0 + q[0] * bh) : 'L' + PT(x - q[1] * S, b0 + q[0] * bh); }).join('') + prof.slice().reverse().map(function (q, n) { var p = prof[prof.length - n]; return n > 3 && n < 10 ? 'C' + PT(x + p[1] * S, b0 + (p[0] * 0.5 + q[0] * 0.5) * bh) + ' ' + PT(x + q[1] * S, b0 + (p[0] * 0.5 + q[0] * 0.5) * bh) + ' ' + PT(x + q[1] * S, b0 + q[0] * bh) : 'L' + PT(x + q[1] * S, b0 + q[0] * bh); }).join('') + 'Z', bg1); q_p(near, rect(x - 3.8 * S, b0, 7.6 * S, 3 * S), wh[3], 'opacity="0.35"'); }
  q_p(near, rect(-50, byT, bx1T + 50, 8 * S), wh[1]); q_p(near, rect(-50, byT, bx1T + 50, 3 * S), wh[0]); q_p(near, rect(-50, byT + 6.2 * S, bx1T + 50, 1.8 * S), wh[2]); q_p(near, rect(fpX - 4 * S, byT - 3.4 * S, 8 * S, 3.4 * S), wh[1]); q_p(near, rect(fpX + 1 * S, byT - 3.4 * S, 3 * S, 3.4 * S), wh[2]);
  q_p(near, rect(bx1T - 6 * S, byT - 1 * S, 15 * S, H - byT + 20), q_lin(near, bx1T - 6 * S, 0, bx1T + 9 * S, 0, [[0, wh[1]], [0.55, wh[1]], [0.72, wh[2]], [1, wh[2]]])); q_p(near, rrect(bx1T - 3.4 * S, byT + 12 * S, 6 * S, H - byT - 26 * S, 1 * S), wh[2], 'opacity="0.6"'); q_p(near, rect(bx1T - 8.4 * S, byT - 5 * S, 20 * S, 5 * S), wh[1]); q_p(near, rect(bx1T - 8.4 * S, byT - 5 * S, 20 * S, 2 * S), wh[0]); q_p(near, rect(bx1T - 6 * S, byT, 15 * S, 1.8 * S), wh[3], 'opacity="0.4"');
  // the pot and the tree; the lemons are painted over it
  var ptX = bx1T - 25 * S, ptY = byT + 1 * S, tc = dk ? ['#7A3E3E', '#B0604E', '#5A2C34'] : ['#C4532F', '#EE8A5C', '#96391F']; q_p(near, ell(ptX + 3 * S, ptY, 14 * S, 1.4 * S), wh[3], 'opacity="0.5"'); q_p(near, 'M' + PT(ptX - 12 * S, ptY - 18 * S) + 'Q' + PT(ptX - 11 * S, ptY - 6 * S) + ' ' + PT(ptX - 8.4 * S, ptY) + 'H' + n1(ptX + 8.4 * S) + 'Q' + PT(ptX + 11 * S, ptY - 6 * S) + ' ' + PT(ptX + 12 * S, ptY - 18 * S) + 'Z', q_lin(near, ptX - 12 * S, 0, ptX + 12 * S, 0, [[0, tc[0]], [0.32, tc[1]], [0.6, tc[0]], [1, tc[2]]])); q_p(near, rrect(ptX - 13.6 * S, ptY - 21.6 * S, 27.2 * S, 5 * S, 1.6 * S), q_lin(near, ptX - 13.6 * S, 0, ptX + 13.6 * S, 0, [[0, tc[0]], [0.32, tc[1]], [0.64, tc[0]], [1, tc[2]]])); q_k(near, 'M' + PT(ptX - 11.4 * S, ptY - 12 * S) + 'q' + PT(11.4 * S, 3 * S) + ' ' + PT(22.8 * S, 0), tc[2], n1(1 * S), 'opacity="0.6"');
  q_p(near, 'M' + PT(ptX - 2 * S, ptY - 21 * S) + 'Q' + PT(ptX - 0.6 * S, ptY - 30 * S) + ' ' + PT(ptX - 2.4 * S, ptY - 42 * S) + 'H' + n1(ptX + 2.4 * S) + 'Q' + PT(ptX + 1 * S, ptY - 30 * S) + ' ' + PT(ptX + 2.2 * S, ptY - 21 * S) + 'Z', dk ? '#4A3A40' : '#7E5C40'); var crown = [[0, -46, 24, 17], [-15, -40, 14, 11], [15, -41, 15, 11], [2, -59, 15, 10]], cg = ['', '', '', ''];
  crown.forEach(function (q) { cg[0] += q_blob(ptX + q[0] * S, ptY + q[1] * S, q[2] * S, q[3] * S, R, 12); cg[1] += q_blob(ptX + (q[0] - 1.6) * S, ptY + (q[1] - 2) * S, q[2] * 0.76 * S, q[3] * 0.74 * S, R, 11); }); for (i = 0; i < 90; i++) { var cq = crown[Math.floor(R() * 4)], ca0 = R() * 6.28, cr0 = 0.35 + R() * 0.72; cg[2 + (R() < 0.45 ? 1 : 0)] += italy_lf(ptX + (cq[0] + Math.cos(ca0) * cq[2] * cr0) * S, ptY + (cq[1] + Math.sin(ca0) * cq[3] * cr0) * S, (4.4 + R() * 2.6) * S, 1.5 * S, ca0 + (R() - 0.5) * 1.4); } [dk ? '#19343A' : '#2F6B3C', dk ? '#24494A' : '#47894A', dk ? '#2A5450' : '#5C9E52', dk ? '#3E6E60' : '#8CC468'].forEach(function (c, n) { q_p(near, cg[n], c); });
  var lem0 = lemons.length; for (i = 0; i < 400 && lemons.length - lem0 < 9; i++) { var lx3 = ptX + (hash(i * 3.7 + 31) * 2 - 1) * 30 * S, ly3 = ptY + (-68 + hash(i * 5.3 + 37) * 38) * S;
    if (!crown.some(function (c) { var u = (lx3 - ptX - c[0] * S) / ((c[2] - 4) * S), v = (ly3 - ptY - c[1] * S) / ((c[3] - 3.5) * S); return u * u + v * v < 1; })) continue;
    if (lemons.slice(lem0).some(function (l) { return Math.hypot(l[0] - lx3, l[1] - ly3) < 8.5 * S; })) continue;
    lemons.push([lx3, ly3, 3.2 * S]); }
  // bougainvillea: a bough that leaves the picture at both ends, and more spilling over the rail
  var bo = {g: '', k: '', a: '', b: '', c: '', h: ''}, bp = ph ? [[-60, H * 0.105], [W * 0.04, H * 0.085], [W * 0.18, H * 0.062], [W * 0.33, H * 0.045], [W * 0.46, H * 0.012], [W * 0.54, -30]] : [[-60, H * 0.075], [W * 0.03, H * 0.066], [W * 0.09, H * 0.05], [W * 0.155, H * 0.036], [W * 0.22, H * 0.01], [W * 0.26, -30]], bd = q_smooth(bp), tw = '', by = function (x) { return italy_lin(bp, x, 0); }, bz = (ph ? 0.8 : 1) * S;
  function spray(x, y, len, sway) { tw += 'M' + PT(x, y) + 'Q' + PT(x + sway * 0.1, y + len * 0.5) + ' ' + PT(x + sway, y + len); for (var q = 0; q < len; q += 3.4 * bz) { var u = q / len, X = x + sway * u * u, Yy = y + q; if (R() < 0.6) bo[R() < 0.5 ? 'g' : 'k'] += italy_lf(X, Yy, (6 + R() * 3) * bz * (1 - u * 0.4), 2 * bz, (R() < 0.5 ? 0.6 : 2.5) + (R() - 0.5) * 0.8); for (var m = 0; m < 2; m++) italy_brac(bo, X + (R() - 0.5) * 9 * bz * (1 - u * 0.6), Yy + (R() - 0.5) * 3 * bz, (4.4 - u * 1.5) * bz, R); } }
  for (x = -10; x < bp[4][0] + 6 * S; x += 5 * bz) { y = by(x); for (k = 0; k < 2; k++) bo[R() < 0.55 ? 'g' : 'k'] += italy_lf(x, y, (8 + R() * 5) * bz, 2.8 * bz, R() * 6.28); if (Math.sin(x / (21 * bz)) + 0.6 * Math.sin(x / (9 * bz)) > -0.35) for (k = 0; k < 3; k++) italy_brac(bo, x + (R() - 0.5) * 9 * bz, y + (R() - 0.25) * 11 * bz, (3.8 + R() * 1.8) * bz, R); }
  (ph ? [0.05, 0.17, 0.3, 0.41] : [0.025, 0.062, 0.1, 0.135, 0.178, 0.212]).forEach(function (f, n) { spray(W * f, by(W * f), [26, 15, 30, 12, 20, 13][n] * bz, (R() - 0.3) * 9 * bz); });
  q_k(near, bd, dk ? '#3E2E38' : '#7A5A44', n1(2.4 * bz)); q_k(near, tw, dk ? '#3E2E38' : '#7A5A44', n1(1.1 * bz)); italy_bracs(near, bo, dk);
  bo = {g: '', k: '', a: '', b: '', c: '', h: ''}; tw = ''; [[0.62, 17, 1], [0.12, 13, 0.85]].forEach(function (q) { var cx = bx1T * q[0]; for (i = 0; i < 16; i++) bo[R() < 0.5 ? 'g' : 'k'] += italy_lf(cx + (R() - 0.5) * 18 * S * q[2], byT + (1 + R() * 3) * S, (6 + R() * 4) * S, 2.2 * S, -3.14 + R() * 3.14); for (i = 0; i < 18; i++) italy_brac(bo, cx + (R() - 0.5) * 24 * S * q[2], byT + (-5 + R() * 8) * S, (3 + R() * 1.4) * S, R); spray(cx - 6 * S, byT, q[1] * S, -4 * S); spray(cx + 5 * S, byT, q[1] * 1.5 * S, 3 * S); }); q_k(near, tw, dk ? '#3E2E38' : '#7A5A44', n1(1.1 * S)); italy_bracs(near, bo, dk);
  if (!ANIM) { var fy = function (u) { return Math.sin(u * 3.4 - 0.4) * fH * 0.06 * u + u * u * fH * 0.06; }, fpart = function (u0, u1) { var p = [], q; for (q = 0; q <= 8; q++) { var u = u0 + (u1 - u0) * q / 8; p.push([fpX + 1.3 * S + u * fW, fpT + 2 * S + fy(u)]); } for (q = 8; q >= 0; q--) { u = u0 + (u1 - u0) * q / 8; p.push([fpX + 1.3 * S + u * fW, fpT + 2 * S + fH + fy(u)]); } return italy_pg(p); };
    q_p(near, fpart(0, 1), dk ? '#A6AAC4' : '#FBF8F0'); q_p(near, fpart(0, 1 / 3), dk ? '#245E4C' : '#2E9A5E'); q_p(near, fpart(2 / 3, 1), dk ? '#8C3C48' : '#D8443F'); var lm = ''; lemons.forEach(function (l) { lm += italy_e(l[0], l[1], l[2] * 1.15, l[2] * 0.85); }); q_p(near, lm, C.lemon); lm = ''; shutA.forEach(function (s) { if (s) lm += rect(s[0] - s[2] * 0.58, s[1], s[2] * 0.5, s[3]) + rect(s[0] + s[2] * 1.08, s[1], s[2] * 0.5, s[3]); }); q_p(near, lm, C.green); }
  // boats at anchor (they bob on the canvas; the still picture draws them here)
  var bs = ph ? [[0.12, 0.6], [0.2, 0.7], [0.06, 0.5], [0.6, 0.95]] : [[0.28, 0.95], [0.1, 0.64], [0.24, 0.73], [0.04, 0.53], [0.6, 0.955], [0.84, 0.95]], boats = [];
  bs.forEach(function (b) { var bx = W * b[0], by = H * b[1], s = (ph ? 0.7 : 1) * S * (0.7 + (by - hz) / (H - hz) * 0.6); if (isSea(bx - 30 * s, by) && isSea(bx + 30 * s, by) && isSea(bx, by + 6 * s) && !(bx < bx1T + 30 * s && by > byT - 20 * S) && !(Math.abs(bx - pX) < 50 * s && by < pY + pL + 20 * S)) boats.push([bx, by, s]); });
  if (!ANIM) boats.forEach(function (b, n) { italy_boat(near, b[0], b[1], 46 * b[2], dk ? ['#2F5A94', '#2C7A62', '#9A4A44', '#2F5A94'][n % 4] : ['#2A6FB8', '#2C9A70', '#E8644A', '#2A6FB8'][n % 4], n % 2 ? -1 : 1, dk); q_p(near, italy_rip(b[0] - 26 * b[2], b[1] + 2 * b[2], 52 * b[2], 2 * b[2]), dk ? '#A9C4E6' : '#FFFFFF', 'opacity="0.6"'); });
  if (ANIM) {
    var shore = []; for (x = xbL + W * 0.03; x <= W + 20; x += 12) shore.push([x, shoreY(x)]); ANIM.pier = pier;
    ANIM.C = C; ANIM.S = S; ANIM.gz = hz; ANIM.yV = yV; ANIM.sun = sun; ANIM.shore = shore; ANIM.road = rp.filter(function (p) { return thetaAt(roadY0, p[0]) < 0.95; }); ANIM.bells = bells; ANIM.belfry = belfry; ANIM.dome = domeA; ANIM.church = churchA;
    ANIM.wins = wins; ANIM.shut = shutA.filter(function (q) { return q; }); ANIM.lemons = lemons; ANIM.fap = gap; ANIM.boats = boats; ANIM.isSea = isSea; ANIM.rocks = rocks; ANIM.flag = [fpX + 1.3 * S, fpT + 2 * S, fW, fH];
    var ld = ldry.filter(function (l) { return l[1] > H * (ph ? 0.4 : 0.45); }); ANIM.ldry = (ld.length ? ld : ldry)[0] || null;
  }
  return {sky: sky, far: far, refl: sea, mid: mid, near: near};
};
// end of scenes_italy.js

// scenes_greece.js
var UIC = {"balloons":{"L":["#2F6E9E","#1E4A73","rgba(255,255,255,0.84)","#1B2B3A","#566878","#B8483A","#B8483A","#C9692E","#FFFFFF"],"D":["#2A2556","#16132F","rgba(26,22,50,0.78)","#F3EEFA","#B5ABCB","#F2A25C","#F2A25C","#F7C27A","#1D1733"]}};
var PAL = {};
function hexA(c, a) { if (!/^#[0-9A-Fa-f]{6}$/.test(c)) return c; var n = parseInt(c.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
function buildScene(theme, mode, device) {
  var desk = device !== 'phone', W = desk ? 1280 : 390, H = desk ? 800 : 844, bw = desk ? W - 80 : W, bh = H, dk = mode === 'dark';
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var fn = SCENES[theme] || SCENES.balloons, s = fn(bw, bh, dk, SR(seed + (desk ? 7 : 13))), u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0);
  return {W: W, H: H, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: (-40) + ' ' + (-40) + ' ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf,
       ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'} :
       {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'}};
}


// engines_seed.js
var ENGINES = {};
// How many pixels one unit of the scene covers on this screen (the app says so before it makes an engine). The pictures an engine
// draws once and then moves about are made at least that fine: made coarser, they looked blurry on sharp and on big screens
var PXS = 2;
function setScale(s) { PXS = Math.max(1, Math.min(4, s || 2)); }
function hiK(k) { return Math.max(k || 1, PXS); }
function hash(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  // animation engines

function italy_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function italy_env(T, a, b, c, d) { if (T < a || T > d) return 0; if (T < b) return italy_ease((T - a) / (b - a)); if (T <= c) return 1; return 1 - italy_ease((T - c) / (d - c)); }
var italy_gc = null;
function italy_ctx() { return italy_gc || (italy_gc = document.createElement('canvas').getContext('2d')); }
// radial glow centred on 0,0 with radius 1 that fades to transparent
function italy_rg(col, mid) { var g = italy_ctx().createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col); if (mid) g.addColorStop(mid[0], col.replace(/[\d.]+\)$/, mid[1] + ')')); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); return g; }
function italy_dot(c, g, x, y, r, a) { if (a <= 0.003 || r <= 0) return; c.save(); c.globalAlpha = Math.min(1, a); c.translate(x, y); c.scale(r, r); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }
// small offscreen canvas, drawn at k times the size, centred on (w/2, h/2)
function italy_sprite(w, h, k, fn) { k = hiK(k); var cv = document.createElement('canvas'); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k); var o = cv.getContext('2d'); o.scale(k, k); o.translate(w / 2, h / 2); o.lineJoin = o.lineCap = 'round'; fn(o); cv.w = w; cv.h = h; return cv; }
// a little wooden gozzo boat (bow to the right), its waterline at y = 0
function italy_gozzo(o, stripe, dk) {
  var g = o.createLinearGradient(0, -9, 0, 3); g.addColorStop(0, dk ? '#C9CDDE' : '#FFFFFF'); g.addColorStop(1, dk ? '#8A8EA6' : '#DDE6EA'); o.fillStyle = g;
  o.beginPath(); o.moveTo(-22, -8); o.lineTo(20, -9.5); o.quadraticCurveTo(26, -11, 27, -15); o.quadraticCurveTo(26, -4, 18, 1.5); o.lineTo(-17, 1.5); o.quadraticCurveTo(-22, -2, -22, -8); o.closePath(); o.fill();
  o.fillStyle = stripe; o.beginPath(); o.moveTo(-21.6, -5.6); o.lineTo(22.6, -7.4); o.lineTo(22, -5.2); o.lineTo(-20.6, -3.4); o.closePath(); o.fill();
  o.strokeStyle = dk ? '#4A3434' : '#8A5E3E'; o.lineWidth = 1.6; o.beginPath(); o.moveTo(-22, -8); o.lineTo(20, -9.5); o.quadraticCurveTo(26, -11, 27, -15); o.stroke();
  o.fillStyle = dk ? '#5A4040' : '#B07A50'; o.fillRect(-12, -11, 3, 3); o.fillRect(4, -11.5, 3, 3);
  o.fillStyle = 'rgba(0,0,0,0.12)'; o.fillRect(-17, 0, 35, 1.5); }
// a sailboat (bow to the right), waterline at y = 0
function italy_sailboat(o, dk) {
  o.fillStyle = dk ? '#2A3A6A' : '#1F4E79'; o.beginPath(); o.moveTo(-24, -6); o.lineTo(26, -6); o.quadraticCurveTo(22, 2, 16, 2.5); o.lineTo(-18, 2.5); o.closePath(); o.fill();
  o.fillStyle = dk ? '#C9CDDE' : '#FFFFFF'; o.fillRect(-24, -7.6, 50, 2);
  o.strokeStyle = dk ? '#8A7A6A' : '#6A4A34'; o.lineWidth = 1.6; o.beginPath(); o.moveTo(0, -6); o.lineTo(0, -62); o.stroke();
  var g = o.createLinearGradient(-20, -60, 10, -8); g.addColorStop(0, dk ? '#E8EAF6' : '#FFFFFF'); g.addColorStop(1, dk ? '#A8ACC6' : '#EDE6D6'); o.fillStyle = g;
  o.beginPath(); o.moveTo(-2, -60); o.quadraticCurveTo(-14, -34, -22, -10); o.lineTo(-2, -10); o.closePath(); o.fill();
  o.beginPath(); o.moveTo(2, -56); o.quadraticCurveTo(14, -32, 24, -10); o.lineTo(2, -10); o.closePath(); o.fill();
  o.fillStyle = dk ? '#D8B040' : '#F7CB34'; o.beginPath(); o.moveTo(-6.4, -50); o.quadraticCurveTo(-12, -38, -15.6, -28); o.lineTo(-13, -26); o.quadraticCurveTo(-8, -38, -4.6, -46); o.closePath(); o.fill();
  o.save(); o.beginPath(); o.moveTo(0.8, -63); o.quadraticCurveTo(6, -61.5, 11, -60.4); o.quadraticCurveTo(6, -59.2, 0.8, -57.6); o.closePath(); o.fillStyle = dk ? '#A6AAC4' : '#FBF8F0'; o.fill(); o.clip();
  o.fillStyle = dk ? '#245E4C' : '#2E9A5E'; o.fillRect(0, -64, 4.2, 8); o.fillStyle = dk ? '#8C3C48' : '#D8443F'; o.fillRect(7.4, -64, 5, 8); o.restore(); }
// the little red scooter (facing right), wheels on y = 0
function italy_scooter(o, dk) {
  o.fillStyle = '#2A2228'; [[-9, -3.4], [9, -3.4]].forEach(function (w) { o.beginPath(); o.arc(w[0], w[1], 3.4, 0, 7); o.fill(); });
  o.fillStyle = '#B8BCC8'; [[-9, -3.4], [9, -3.4]].forEach(function (w) { o.beginPath(); o.arc(w[0], w[1], 1.3, 0, 7); o.fill(); });
  var g = o.createLinearGradient(0, -16, 0, -2); g.addColorStop(0, '#FF6A5A'); g.addColorStop(1, '#C8282A'); o.fillStyle = g;
  o.beginPath(); o.moveTo(-14, -5); o.quadraticCurveTo(-15, -13, -7, -13); o.lineTo(0, -12); o.lineTo(2, -5); o.closePath(); o.fill();
  o.beginPath(); o.moveTo(2, -5); o.lineTo(6, -16); o.lineTo(9, -16); o.quadraticCurveTo(13, -9, 12, -5); o.closePath(); o.fill();
  o.fillStyle = '#4A3A3A'; o.beginPath(); o.ellipse(-6, -14, 6, 1.8, 0, 0, 7); o.fill();
  o.strokeStyle = '#3A3A44'; o.lineWidth = 1.4; o.beginPath(); o.moveTo(7, -16); o.lineTo(6, -21); o.lineTo(2.6, -22); o.stroke();
  o.fillStyle = dk ? '#FFF2B0' : '#FFF8E0'; o.beginPath(); o.arc(9.6, -16, 1.8, 0, 7); o.fill();
  o.fillStyle = '#FFFFFF'; o.globalAlpha = 0.5; o.fillRect(-11, -11.5, 6, 1.2); o.globalAlpha = 1; }
var italy_shine = {};
function italy_lemonAt(c, x, y, r, rot, dk) { var g = italy_shine[+!!dk]; if (!g) { g = italy_shine[+!!dk] = italy_ctx().createRadialGradient(-0.4, -0.4, 0.1, 0, 0, 1.3); g.addColorStop(0, dk ? '#F6E08A' : '#FFF29A'); g.addColorStop(1, dk ? '#C8A030' : '#F2BC1A'); } c.save(); c.translate(x, y); c.rotate(rot); c.scale(r, r); r = 1; c.fillStyle = g;
  c.beginPath(); c.moveTo(-r * 1.45, 0); c.quadraticCurveTo(-r * 1.1, -r * 0.95, 0, -r * 0.95); c.quadraticCurveTo(r * 1.1, -r * 0.95, r * 1.45, 0); c.quadraticCurveTo(r * 1.1, r * 0.95, 0, r * 0.95); c.quadraticCurveTo(-r * 1.1, r * 0.95, -r * 1.45, 0); c.fill(); c.restore(); }
function italy_blossom(c, x, y, s, rot, a) { c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(rot); c.fillStyle = '#FFFFFF'; for (var q = 0; q < 5; q++) { c.rotate(Math.PI * 0.4); c.beginPath(); c.ellipse(s * 0.85, 0, s * 0.7, s * 0.5, 0, 0, 7); c.fill(); } c.fillStyle = '#F6D04A'; c.beginPath(); c.arc(0, 0, s * 0.38, 0, 7); c.fill(); c.restore(); }
// a flat glint on the water, pointed at both ends
function italy_glint(c, x, y, w, h) { c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x, y - h, x + w / 2, y); c.quadraticCurveTo(x, y + h, x - w / 2, y); c.fill(); }
ENGINES.italy = function (A, v, dk) {
  var W = v.bw, H = v.bh, ph = !v.desk, T0 = -99, C = A.C, S = A.S, i, hz = A.gz, yV = A.yV;
  var winG = italy_rg('rgba(255,200,110,0.55)', [0.3, 0.3]), domeG = italy_rg('rgba(150,240,200,0.4)', [0.4, 0.3]), warmG = italy_rg('rgba(255,210,140,0.5)', [0.3, 0.25]), lampG = italy_rg('rgba(255,236,170,0.8)', [0.25, 0.3]);
  var stripes = ['#2A6FB8', '#2C9A70', '#E8644A', '#2A6FB8'];
  var boats = [], BS = [];
  for (i = 0; i < 4; i++) BS.push(italy_sprite(60, 34, 2.5, function (o) { o.translate(0, 8); italy_gozzo(o, stripes[i], dk); }));
  A.boats.forEach(function (q, k) { boats.push({x: q[0], y: q[1], s: q[2], ph: hash(k + 3) * 6.28, spr: BS[k % 4], flip: k % 2}); });
  var SB = italy_sprite(60, 80, hiK(1) * (ph ? 0.75 : 1) * S, function (o) { o.translate(0, 26); italy_sailboat(o, dk); }), SC = italy_sprite(34, 28, hiK(1) * 1.6, function (o) { o.translate(0, 10); italy_scooter(o, dk); });
  var gulls = []; for (i = 0; i < (dk ? 1 : (ph ? 3 : 5)); i++) gulls.push({x: hash(i + 11) * W, y: H * (0.08 + hash(i + 12) * 0.3), v: (14 + hash(i + 13) * 12) * (hash(i + 14) < 0.5 ? 1 : -1), s: (ph ? 0.8 : 1) * (0.8 + hash(i + 15) * 0.5) * S, ph: hash(i + 16) * 6.28});
  var glints = []; for (i = 0; i < (ph ? 40 : 70); i++) { var gy = hz + 6 + hash(i + 70) * (H - hz - 10), gx = hash(i + 71) * W; if (A.isSea(gx - 8, gy) && A.isSea(gx + 8, gy)) glints.push({x: gx, y: gy, ph: hash(i + 72) * 6.28, s: 0.6 + (gy - hz) / (H - hz)}); }
  var lights = [], sh0 = A.shore; if (dk) for (i = 0; i < (ph ? 18 : 32); i++) { var lp = sh0[Math.floor(hash(i + 90) * sh0.length)], ly = lp[1] + (6 + hash(i + 91) * (H - lp[1])) ; if (A.isSea(lp[0], ly)) lights.push({x: lp[0], y: ly, w: (8 + hash(i + 92) * 18) * S, ph: hash(i + 93) * 6.28}); }
  var sbY = hz + (yV - hz) * (ph ? 0.22 : 0.2), sbX = -60; for (var q2 = 0; q2 < W; q2 += 6) { if (!A.isSea(q2 + 45 * S, sbY) || !A.isSea(q2 + 45 * S, sbY + 4)) break; sbX = q2; } sbX = Math.min(sbX, W * (ph ? 0.3 : 0.32));
  var FL = A.flag, flagCols = dk ? ['#245E4C', '#A6AAC4', '#8C3C48'] : ['#2E9A5E', '#FBF8F0', '#D8443F'], gustS = 1;
  var shut = A.shut.map(function (s, k) { return {s: s, o: hash(k + 50) < 0.5 ? 1 : 0, to: 1, t: 2 + hash(k + 51) * 8}; });
  var BF = new Path2D(A.belfry), LD = A.ldry, LDc = LD && new Path2D(LD[4]), clothes = []; for (i = 0; i < 5; i++) clothes.push({u: 0.12 + i * 0.19, kind: i % 4, col: ['#FFFFFF', '#E8644A', '#7FC8E8', '#F7CB34', '#FFFFFF'][i], ph: i * 1.3});
  var lemons = A.lemons.map(function (l, k) { return {x: l[0], y: l[1], r: l[2], ph: hash(k + 200) * 6.28}; });
  var blossoms = [], pigeons = [];
  var road = A.road;
  function roadY(x) { var j = Math.max(0, Math.min(road.length - 2, Math.floor((x - road[0][0]) / (road[1][0] - road[0][0])))), f = Math.max(0, Math.min(1, (x - road[j][0]) / (road[j + 1][0] - road[j][0]))); return road[j][1] * (1 - f) + road[j + 1][1] * f; }
  return {
    step: function (dt, t, f) {
      gulls.forEach(function (g) { g.x += g.v * dt * f.s; g.y += Math.sin(t * 0.4 + g.ph) * 3 * dt; if (g.x > W + 40) g.x = -40; if (g.x < -40) g.x = W + 40; });
      shut.forEach(function (s) { s.t -= dt * f.s; if (s.t < 0) { s.to = 1 - s.to; s.t = 5 + Math.random() * 9; } s.o += (s.to - s.o) * Math.min(1, dt * 1.4); });
      blossoms = blossoms.filter(function (b) { return t - b.t0 < b.life; });
      blossoms.forEach(function (b) { if (t < b.t0) return; b.vx += (-26 - b.vx) * dt * 0.4; b.vy += (3 - b.vy) * dt * 0.8; b.x += (b.vx + Math.sin(t * 1.4 + b.ph) * 10) * dt; b.y += b.vy * dt; b.rot += b.vr * dt; });
      pigeons = pigeons.filter(function (b) { return t - b.t0 < b.life; });
    },
    draw: function (ca, cb, t, f) {
      var tt = t * f.s, T = t - T0;
      ca.save(); ca.globalCompositeOperation = dk ? 'lighter' : 'source-over';
      if (!dk) glints.forEach(function (g) { var a = Math.max(0, Math.sin(tt * 1.6 + g.ph)); if (a < 0.05) return; ca.fillStyle = 'rgba(255,255,255,' + (a * 0.85) + ')'; italy_glint(ca, g.x, g.y, 17 * g.s * (0.4 + a * 0.6) * S, 1.5 * g.s * S); });
      else { var M = A.sun; for (i = 0; i < (ph ? 12 : 16); i++) { var yy = hz + 6 + i * (H * 0.92 - hz) / (ph ? 12 : 16), w = M[2] * (0.5 + i * 0.06) * (0.7 + 0.3 * Math.sin(tt * 1.3 + i * 1.7)), xx = M[0] + Math.sin(tt * 0.8 + i) * 5; if (!A.isSea(xx + w / 2, yy) || !A.isSea(xx - w / 2, yy)) continue; ca.fillStyle = 'rgba(220,226,255,' + (0.2 - i * 0.008) + ')'; italy_glint(ca, xx, yy, w, 2 * S); }
        lights.forEach(function (l) { var a = 0.35 + 0.35 * Math.sin(tt * 2 + l.ph); ca.fillStyle = 'rgba(255,200,110,' + a + ')'; var dx = Math.sin(tt * 1.1 + l.ph) * 3; italy_glint(ca, l.x + dx, l.y, l.w, 1.6 * S); italy_glint(ca, l.x - dx, l.y + 4 * S, l.w * 0.6, 1.2 * S); }); }
      ca.restore();
      (A.rocks || []).forEach(function (r, k) { var u = (tt * 0.45 + hash(k + 300)) % 1; ca.strokeStyle = dk ? 'rgba(210,225,255,' + (1 - u) * 0.4 + ')' : 'rgba(255,255,255,' + (1 - u) * 0.9 + ')'; ca.lineWidth = 1.2 * S; ca.beginPath(); ca.ellipse(r[0], r[1], r[2] * (1.05 + u * 0.7), r[2] * (0.3 + u * 0.25), 0, 0.15, Math.PI - 0.15); ca.stroke(); });
      boats.forEach(function (b) { var bob = Math.sin(tt * 1.3 + b.ph) * 1.4 * b.s, rot = Math.sin(tt * 1.1 + b.ph + 1) * 0.04 * f.a, w = 60 * b.s, h = 34 * b.s;
        ca.save(); ca.translate(b.x, b.y + bob); if (b.flip) ca.scale(-1, 1); ca.save(); ca.globalAlpha = dk ? 0.18 : 0.22; ca.scale(1, -0.55); ca.drawImage(b.spr, -w / 2, -h / 2 - 8 * b.s, w, h); ca.restore();
        ca.rotate(rot); ca.drawImage(b.spr, -w / 2, -h / 2 - 8 * b.s, w, h); ca.restore();
        ca.strokeStyle = dk ? 'rgba(200,220,255,0.25)' : 'rgba(255,255,255,0.7)'; ca.lineWidth = 1; ca.beginPath(); ca.ellipse(b.x, b.y + 1.5 * b.s, (20 + Math.sin(tt * 1.3 + b.ph) * 2) * b.s, 1.6 * b.s, 0, 0, 7); ca.stroke(); });
      if (T > 0 && T < 26) { var u = italy_ease((T - 0.3) / 8), sx = -70 + (sbX + 70) * u - Math.max(0, T - 14) * 6, sy = sbY, ss = (ph ? 0.75 : 1) * S, al = Math.min(1, (26 - T) / 4);
        ca.save(); ca.globalAlpha = al; ca.translate(sx, sy + Math.sin(tt * 1.2) * 1.2); ca.save(); ca.globalAlpha = al * 0.2; ca.scale(1, -0.5); ca.drawImage(SB, -30 * ss, -66 * ss, 60 * ss, 80 * ss); ca.restore(); ca.rotate(Math.sin(tt) * 0.02); ca.drawImage(SB, -30 * ss, -66 * ss, 60 * ss, 80 * ss); ca.restore();
        ca.strokeStyle = dk ? 'rgba(200,220,255,0.3)' : 'rgba(255,255,255,0.8)'; ca.lineWidth = 1.2; ca.beginPath(); ca.moveTo(sx - 24 * ss, sy + 2); ca.lineTo(sx - 24 * ss - 40 * ss * (1 - u + 0.2), sy + 3); ca.stroke(); }
      if (dk) { ca.save(); ca.globalCompositeOperation = 'lighter'; A.wins.forEach(function (w, k) { italy_dot(ca, winG, w[0], w[1], w[2] * 3.2, 0.5 + 0.18 * Math.sin(tt * 0.7 + k * 1.7)); }); var D = A.dome; italy_dot(ca, domeG, D[0], D[1], D[2] * 2.6, 0.75 + 0.1 * Math.sin(tt * 0.8)); italy_dot(ca, warmG, A.church[0], A.church[1], A.church[2] * 1.6, 0.5); ca.restore(); }
      var sw = italy_env(T, 0.2, 0.8, 5.5, 7.5);
      A.bells.forEach(function (b, k) { var a = Math.sin(T * 5.2 + k * 1.6) * 0.7 * sw, s = S * 0.72; ca.save(); ca.clip(BF); ca.translate(b[0], b[1]); ca.rotate(a);
        var g = ca.createLinearGradient(-4 * s, 0, 4 * s, 0); g.addColorStop(0, '#9A6A22'); g.addColorStop(0.5, '#F2C86A'); g.addColorStop(1, '#8A5A1A'); ca.fillStyle = g;
        ca.beginPath(); ca.moveTo(-1.8 * s, 0); ca.quadraticCurveTo(-2.6 * s, 4.6 * s, -4.4 * s, 6.6 * s); ca.lineTo(4.4 * s, 6.6 * s); ca.quadraticCurveTo(2.6 * s, 4.6 * s, 1.8 * s, 0); ca.closePath(); ca.fill();
        ca.fillStyle = '#6A4A1A'; ca.beginPath(); ca.arc(Math.sin(a * 2) * 1.6 * s, 7.4 * s, 1.1 * s, 0, 7); ca.fill(); ca.restore(); });
      if (LD) (function (ca) { var lx = LD[0], ly = LD[1], L = LD[2], sag = 4 * S; ca.save(); ca.clip(LDc);
      ca.strokeStyle = dk ? 'rgba(220,220,240,0.6)' : 'rgba(70,60,60,0.75)'; ca.lineWidth = 0.8; ca.beginPath(); ca.moveTo(lx, ly); ca.quadraticCurveTo(lx + L / 2, ly + sag * 2, lx + L, ly + 1); ca.stroke();
      ca.fillStyle = dk ? '#3A3040' : '#6A5A50'; ca.fillRect(lx - 1.5 * S, ly - 1.5 * S, 3 * S, 3 * S); ca.fillRect(lx + L - 1.5 * S, ly - 0.5 * S, 3 * S, 3 * S);
      clothes.forEach(function (c) { var u = c.u, px = lx + L * u, py = ly + sag * 4 * u * (1 - u) + 1 * u, fl = Math.sin(tt * 2.6 + c.ph) * 0.18 * f.a + Math.sin(tt * 5.1 + c.ph) * 0.06 * f.a, s = S;
        ca.save(); ca.translate(px, py); ca.transform(1, 0, fl, 1, 0, 0); ca.fillStyle = dk ? 'rgba(160,160,190,1)' : c.col; if (dk && c.col !== '#FFFFFF') ca.fillStyle = c.col === '#E8644A' ? '#8A4A50' : c.col === '#7FC8E8' ? '#4A6A8A' : '#8A7A4A';
        if (c.kind === 0) { ca.beginPath(); ca.moveTo(-4 * s, 0); ca.lineTo(4 * s, 0); ca.lineTo(6.5 * s, 2.5 * s); ca.lineTo(5 * s, 4 * s); ca.lineTo(3.4 * s, 3 * s); ca.lineTo(3.4 * s, 9 * s); ca.lineTo(-3.4 * s, 9 * s); ca.lineTo(-3.4 * s, 3 * s); ca.lineTo(-5 * s, 4 * s); ca.lineTo(-6.5 * s, 2.5 * s); ca.closePath(); ca.fill(); }
        else if (c.kind === 1) { ca.fillRect(-4.5 * s, 0, 9 * s, 11 * s); ca.fillStyle = 'rgba(255,255,255,0.75)'; ca.fillRect(-4.5 * s, 3 * s, 9 * s, 1.4 * s); ca.fillRect(-4.5 * s, 6.4 * s, 9 * s, 1.4 * s); }
        else if (c.kind === 2) { ca.beginPath(); ca.moveTo(-4 * s, 0); ca.lineTo(4 * s, 0); ca.lineTo(4 * s, 7 * s); ca.lineTo(1 * s, 7 * s); ca.lineTo(0, 3 * s); ca.lineTo(-1 * s, 7 * s); ca.lineTo(-4 * s, 7 * s); ca.closePath(); ca.fill(); }
        else { ca.fillRect(-1.6 * s, 0, 3 * s, 6 * s); ca.fillRect(-1.6 * s, 4.4 * s, 4.4 * s, 2 * s); }
        ca.fillStyle = '#C8A070'; ca.fillRect(-0.6 * s, -1 * s, 1.2 * s, 2 * s); ca.restore(); }); ca.restore(); })(cb);
      shut.forEach(function (o) { var s = o.s, wx = s[0], wy = s[1], ww = s[2], wh = s[3], th = Math.PI * italy_ease(o.o), cw = Math.cos(th) * ww * 0.55;
        [[wx - ww * 0.02, 1], [wx + ww * 1.02, -1]].forEach(function (hg) { var x0 = hg[0], x1 = hg[0] + hg[1] * cw; ca.fillStyle = Math.abs(Math.cos(th)) > 0.3 ? C.green : (dk ? '#164A3E' : '#1E7A58'); ca.fillRect(Math.min(x0, x1), wy - 0.3, Math.max(0.6, Math.abs(x1 - x0)), wh + 0.6);
          ca.fillStyle = 'rgba(0,0,0,0.18)'; for (var q = 1; q < 4; q++) ca.fillRect(Math.min(x0, x1), wy + wh * q / 4, Math.abs(x1 - x0), 0.6); }); });
      if (T > 0.5 && T < 8.5) { var su = italy_ease((T - 0.5) / 7.8) * 0.4 + (T - 0.5) / 7.8 * 0.6, x0 = road[0][0] + 6 * S, x1 = W + 40, scx = x0 + (x1 - x0) * su, scy = roadY(scx) + 3.5 * S, ang = Math.atan2(roadY(scx + 6) - roadY(scx - 6), 12), ks = 1.6 * S * (ph ? 0.85 : 1);
        if (dk) { ca.save(); ca.globalCompositeOperation = 'lighter'; ca.translate(scx, scy); ca.rotate(ang); var bm = ca.createLinearGradient(8 * ks, 0, 60 * ks, 0); bm.addColorStop(0, 'rgba(255,240,180,0.55)'); bm.addColorStop(1, 'rgba(255,240,180,0)'); ca.fillStyle = bm; ca.beginPath(); ca.moveTo(9 * ks, -13 * ks); ca.lineTo(60 * ks, -20 * ks); ca.lineTo(60 * ks, -2 * ks); ca.closePath(); ca.fill(); ca.restore(); }
        for (i = 1; i < 5; i++) { var px3 = scx - i * 9 * ks - 8 * ks, ag = 1 - i / 5; ca.fillStyle = dk ? 'rgba(200,200,220,' + ag * 0.25 + ')' : 'rgba(255,255,255,' + ag * 0.7 + ')'; ca.beginPath(); ca.arc(px3, roadY(px3) + (1 - i * 0.6) * S, (1.5 + i * 0.9) * ks, 0, 7); ca.fill(); }
        ca.save(); ca.globalAlpha = Math.min(1, (T - 0.5) * 3); ca.translate(scx, scy); ca.rotate(ang); ca.translate(0, Math.abs(Math.sin(T * 30)) * -0.5); ca.drawImage(SC, -17 * ks, -18 * ks, 34 * ks, 28 * ks); ca.restore(); }
      // canvas B: waves washing the beach, lemons, gulls, the bells' ringing and the blossoms
      var sh = A.shore, wash = (0.5 + 0.5 * Math.sin(tt * 0.9)) * 4.5 * S * f.a, wash2 = (0.5 + 0.5 * Math.sin(tt * 0.9 - 1.6));
      var dry = A.pier ? new Path2D('M-99 -99H' + (W + 99) + 'V' + (H + 99) + 'H-99Z' + poly(A.pier)) : null, sg = function (r) { var g = cb.createLinearGradient(sh[0][0], 0, sh[0][0] + 46 * S, 0); g.addColorStop(0, 'rgba(' + r + ',0)'); g.addColorStop(1, 'rgba(' + r + ',1)'); return g; };
      cb.save(); if (dry) cb.clip(dry, 'evenodd'); cb.beginPath(); sh.forEach(function (p, k) { var off = Math.min(1, k / 5) * wash * (0.7 + 0.3 * Math.sin(k * 1.3 + tt)); if (k) cb.lineTo(p[0], p[1] - off); else cb.moveTo(p[0], p[1] - off); }); for (i = sh.length - 1; i >= 0; i--) cb.lineTo(sh[i][0], sh[i][1] + 2); cb.closePath();
      cb.fillStyle = dk ? 'rgba(160,190,230,0.22)' : 'rgba(210,245,245,0.6)'; cb.fill();
      cb.globalAlpha = dk ? 0.5 : 0.95; cb.strokeStyle = sg(dk ? '220,235,255' : '255,255,255'); cb.lineWidth = 1.6 * S; cb.beginPath(); sh.forEach(function (p, k) { var off = Math.min(1, k / 5) * wash * (0.7 + 0.3 * Math.sin(k * 1.3 + tt)); if (k) cb.lineTo(p[0], p[1] - off); else cb.moveTo(p[0], p[1] - off); }); cb.stroke();
      cb.globalAlpha = Math.sin(wash2 * Math.PI) * (dk ? 0.4 : 0.85); cb.lineWidth = 1.2 * S; cb.beginPath(); sh.forEach(function (p, k) { var off = 14 * S * (1 - wash2) + 3 * S; if (k) cb.lineTo(p[0], p[1] + off + Math.sin(k * 2 + tt * 2) * 0.8); else cb.moveTo(p[0], p[1] + off); }); cb.stroke(); cb.restore();
      var fx0 = FL[0], fy0 = FL[1], fw = FL[2], fh = FL[3], gT = 1 + 0.18 * Math.sin(tt * 0.31) + 0.35 * (T > 0 ? italy_env(T, 0, 1.5, 6, 9) : 0); gustS += (gT - gustS) * 0.05; var gs = gustS, NP = 28, ph0 = tt * 3.2;
      var wy = function (u) { return Math.sin(u * 5.6 - ph0) * fh * 0.075 * Math.pow(u, 1.1) * gs + u * u * fh * 0.07 / gs; }, wx = function (u) { return fx0 + u * fw * (1 - 0.035 * gs * (0.5 + 0.5 * Math.sin(ph0 * 0.5))) ; };
      var cloth = function (c, dx, dy, u0, u1) { c.beginPath(); var q, u; for (q = 0; q <= NP; q++) { u = u0 + (u1 - u0) * q / NP; c[q ? 'lineTo' : 'moveTo'](wx(u) + dx, fy0 + wy(u) + dy); } for (q = NP; q >= 0; q--) { u = u0 + (u1 - u0) * q / NP; c.lineTo(wx(u) + dx + Math.sin(u * 5.6 - ph0 + 0.6) * u * 0.6 * S, fy0 + fh + wy(u) + dy - u * fh * 0.02); } c.closePath(); };
      cb.save();
      cloth(cb, 0, 0, 0, 1); cb.fillStyle = flagCols[1]; cb.fill(); cb.save(); cb.clip();
      cloth(cb, 0, 0, 0, 1 / 3 + 0.004); cb.fillStyle = flagCols[0]; cb.fill(); cloth(cb, 0, 0, 2 / 3 - 0.004, 1); cb.fillStyle = flagCols[2]; cb.fill();
      var fg = cb.createLinearGradient(fx0, 0, fx0 + fw, 0); for (i = 0; i <= 16; i++) { var uu = i / 16, sl = Math.cos(uu * 5.6 - ph0) * Math.pow(uu, 0.9) * gs; fg.addColorStop(uu, sl > 0 ? 'rgba(30,20,40,' + Math.min(0.2, sl * 0.2) + ')' : 'rgba(255,255,255,' + Math.min(0.2, -sl * 0.2) + ')'); }
      cb.fillStyle = fg; cb.fillRect(fx0 - 2, fy0 - fh * 0.3, fw + 4, fh * 1.6); cb.restore();
      cb.strokeStyle = dk ? 'rgba(0,0,20,0.25)' : 'rgba(60,50,60,0.18)'; cb.lineWidth = 0.6 * S; cloth(cb, 0, 0, 0, 1); cb.stroke(); cb.restore();
      lemons.forEach(function (l) { italy_lemonAt(cb, l.x, l.y, l.r, 0.2, dk); });
      gulls.forEach(function (g) { var fl = Math.sin(tt * 7 + g.ph) * (Math.sin(tt * 0.5 + g.ph) > 0.4 ? 1 : 0.15), s = g.s, d = g.v > 0 ? 1 : -1;
        cb.save(); cb.translate(g.x, g.y); cb.scale(d, 1); cb.strokeStyle = dk ? '#C9CDDE' : '#FFFFFF'; cb.lineWidth = 2.4 * s; cb.beginPath(); cb.moveTo(-9 * s, -2 * s - fl * 4 * s); cb.quadraticCurveTo(-4 * s, -5 * s - fl * 2 * s, 0, 0); cb.quadraticCurveTo(4 * s, -5 * s - fl * 2 * s, 9 * s, -2 * s - fl * 4 * s); cb.stroke();
        cb.strokeStyle = dk ? '#6A6E8A' : '#5A6670'; cb.lineWidth = 1 * s; cb.beginPath(); cb.moveTo(-9 * s, -2 * s - fl * 4 * s); cb.lineTo(-7 * s, -2.6 * s - fl * 3.4 * s); cb.moveTo(9 * s, -2 * s - fl * 4 * s); cb.lineTo(7 * s, -2.6 * s - fl * 3.4 * s); cb.stroke(); cb.fillStyle = '#F2B53A'; cb.fillRect(1 * s, -0.6 * s, 2 * s, 1 * s); cb.restore(); });
      pigeons.forEach(function (b) { var u = (t - b.t0) / b.life; if (u < 0) return; var x = b.x + b.dx * u + Math.sin(u * 5 + b.ph) * 14 * S, y = b.y - b.dy * Math.sin(Math.min(1, u * 1.15) * 1.5708) + Math.cos(u * 6 + b.ph) * 6 * S, s = 5.4 * S * (1 - u * 0.35), fl = Math.sin(t * 17 + b.ph) * s * 0.9, d = b.dx > 0 ? 1 : -1; cb.globalAlpha = Math.min(1, u * 14, (1 - u) * 4); cb.fillStyle = b.c; cb.beginPath(); cb.moveTo(x + s * d, y); cb.quadraticCurveTo(x, y - s * 0.44, x - s * 1.1 * d, y + s * 0.1); cb.quadraticCurveTo(x, y + s * 0.44, x + s * d, y); cb.moveTo(x + s * 0.34 * d, y); cb.quadraticCurveTo(x, y - fl * 0.8, x - s * 0.5 * d, y - fl * 1.5); cb.quadraticCurveTo(x - s * 0.44 * d, y - fl * 0.4, x - s * 0.34 * d, y); cb.fill(); cb.globalAlpha = 1; });
      blossoms.forEach(function (b) { if (t < b.t0) return; var u = (t - b.t0) / b.life; italy_blossom(cb, b.x, b.y, b.s, b.rot, Math.min(1, u * 8, (1 - u) * 4) * (dk ? 0.9 : 1)); });
    },
    finish: function (t) { T0 = t; pigeons = [];
      for (var j = 0; j < (ph ? 9 : 13); j++) { var bl = A.bells[j % 2]; pigeons.push({x: bl[0] + (Math.random() - 0.5) * 8 * S, y: bl[1], dx: (j % 3 ? -1 : 1) * W * (0.12 + Math.random() * 0.3), dy: H * (0.12 + Math.random() * 0.3), t0: t + 0.35 + j * 0.09 + Math.random() * 0.2, life: 4.6 + Math.random() * 2, ph: Math.random() * 6.28, c: dk ? ['#C9CCE2', '#8E92B4', '#A9ADC8'][j % 3] : ['#FFFFFF', '#8C93A6', '#C9CDD8'][j % 3]}); }
      for (var k = 0; k < (ph ? 26 : 44); k++) { var l = lemons[Math.floor(Math.random() * lemons.length)] || {x: W * 0.4, y: H * 0.4}; blossoms.push({x: l.x, y: l.y, vx: -30 - Math.random() * 50, vy: -6 - Math.random() * 8, ph: Math.random() * 6.28, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 3, s: (2.6 + Math.random() * 1.8) * S * (ph ? 0.85 : 1), t0: t + 1.2 + Math.random() * 1.6, life: 7 + Math.random() * 4}); } }
  };
};
UIC.italy = {L: ['#2C7FA8', '#1E5778', 'rgba(255,255,255,0.86)', '#1E2C38', '#56656F', '#C4522F', '#C4522F', '#E39A2E', '#FFFFFF'], D: ['#22305A', '#101C3A', 'rgba(20,26,56,0.8)', '#F2F2FA', '#B6B8D2', '#F6C84A', '#F6C84A', '#FFE08A', '#1A2040']};
// end of engines_italy.js

// engines_greece.js
function setAnim(a) { ANIM = a; }
// buildScene at any size
// ---- founder themes: made by scripts/founder-scenes.js from pack-src/founder-scenes (don't edit by hand) ----
function buildSceneAt(theme, dk, bw, bh, desk) {
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var s = SCENES[theme](bw, bh, dk, SR(seed + (desk ? 7 : 13)));
  var u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0), sh = dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', ln = dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)';
  return {W: bw, H: bh, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: '-40 -40 ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf, ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'} :
      {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'}};
}
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, setScale: setScale, UIC: UIC};
})(),
(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function circ(x, y, r) { return 'M' + PT(x - r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + 2 * n1(r) + ' 0 a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + -2 * n1(r) + ' 0 '; }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + 2 * n1(rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + -2 * n1(rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function pline(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' '; }
function rotp(pts, cx, cy, ang) { var a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(function (p) { return [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]; }); }
function rotEll(x, y, rx, ry, ang) { var pts = []; for (var i = 0; i < 22; i++) { var t = i / 22 * Math.PI * 2; pts.push([rx * Math.cos(t), ry * Math.sin(t)]); } return poly(rotp(pts, x, y, ang)); }
function leaf(x, y, len, w, ang) { var pts = [], i; for (i = 0; i <= 12; i++) { var t = i / 12; pts.push([t * len, w * Math.sin(Math.PI * t) * (1 - 0.35 * t)]); } for (i = 11; i > 0; i--) { var u = i / 12; pts.push([u * len, -w * 0.7 * Math.sin(Math.PI * u) * (1 - 0.35 * u)]); } return poly(rotp(pts, x, y, ang)); }
// the same leaf, wound the same way as b7_blades' blades, so a leaf and grass in one path add up instead of cutting holes in each other
function rect(x, y, w, h) { return 'M' + PT(x, y) + ' h' + n1(w) + ' v' + n1(h) + ' h' + n1(-w) + ' Z '; }
function rrect(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); return 'M' + PT(x + r, y) + ' h' + n1(w - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(r) + ' v' + n1(h - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(r) + ' h' + n1(-(w - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(-r) + ' v' + n1(-(h - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(-r) + ' Z '; }
function seg(x1, y1, x2, y2) { return 'M' + PT(x1, y1) + ' L' + PT(x2, y2) + ' '; }
function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) { var a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16); var r = Math.round(lerp(a >> 16, b >> 16, t)), g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t)), bl = Math.round(lerp(a & 255, b & 255, t)); return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1); }
// Even, jittered spread over an area
function spread(x0, y0, w, h, cw, ch, rnd, jit) { var nx = Math.max(1, Math.round(w / cw)), ny = Math.max(1, Math.round(h / ch)), gx = w / nx, gy = h / ny, out = []; for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var sh = (j % 2) ? gx * 0.25 : -gx * 0.25; out.push({x: x0 + (i + 0.5) * gx + sh * 0.6 + (rnd() - 0.5) * gx * jit, y: y0 + (j + 0.5) * gy + (rnd() - 0.5) * gy * jit, r: rnd(), q: rnd(), k: rnd(), i: i, j: j}); } return out; }
function below(pts, bottom) { return poly(pts.concat([[pts[pts.length - 1][0], bottom], [pts[0][0], bottom]])); }
function E() { return {d: '', c: 'none'}; }
function S() { return {d: '', c: 'none', w: 1}; }
// Fills a..h, then the extra fills i..p (drawn after h, before the strokes), then strokes s and t
function Lay(blur) { return {blur: blur, a: E(), b: E(), c: E(), d: E(), e: E(), f: E(), g: E(), h: E(), i: E(), j: E(), k: E(), l: E(), m: E(), n: E(), o: E(), p: E(), s: S(), t: S()}; }
function add(L, k, d, c) { L[k].d += d; if (c) L[k].c = c; }
var ANIM = null;
var SCENES = {};

// ---- quality kit (q_): drawing helpers for redrawn scenes. A layer's raw markup is drawn after its a..p, s and t slots, in the order it is added, with as many fills as needed ----
var q_base = 'q' + (typeof self !== 'undefined' ? (self.SBqn = (self.SBqn || 0) + 1).toString(36) : '') + 'z', q_num = 0;
function q_id() { return q_base + (++q_num); }
function q_p(L, d, c, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="' + c + '"' + (x ? ' ' + x : '') + '/>'; }
function q_k(L, d, c, w, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (x ? ' ' + x : '') + '/>'; }
// what a layer holds so far, as markup (its slots, then its raw markup), leaving it empty
function q_g(L, attrs, fn) { L.raw = (L.raw || '') + '<g ' + attrs + '>'; fn(); L.raw += '</g>'; }
function q_stops(st) { return st.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join(''); }
// a gradient in scene units: returns the fill to pass to q_p (or to add, for a slot of the same layer). stops: [[0, '#hex', opacity], ...]
function q_lin(L, x1, y1, x2, y2, st) { var i = q_id(); L.raw = (L.raw || '') + '<linearGradient id="' + i + '" gradientUnits="userSpaceOnUse" x1="' + n1(x1) + '" y1="' + n1(y1) + '" x2="' + n1(x2) + '" y2="' + n1(y2) + '">' + q_stops(st) + '</linearGradient>'; return 'url(#' + i + ')'; }
function q_rad(L, x, y, r, st, ky) { var i = q_id(); L.raw = (L.raw || '') + '<radialGradient id="' + i + '" gradientUnits="userSpaceOnUse" cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + n1(r) + '"' + (ky ? ' gradientTransform="translate(0 ' + n1(y * (1 - ky)) + ') scale(1 ' + ky + ')"' : '') + '>' + q_stops(st) + '</radialGradient>'; return 'url(#' + i + ')'; }
// a soft light with no edge (use it in place of a blurred disc). ky flattens it (light on the ground)
function q_glow(L, x, y, r, c, a, ky) { q_p(L, ell(x, y, r, r * (ky || 1)), q_rad(L, x, y, r, [[0, c, a], [0.18, c, a * 0.72], [0.4, c, a * 0.36], [0.68, c, a * 0.1], [1, c, 0]], ky)); }
// the sun or the moon in the sky's own background: a sharp disc (c: 'r,g,b', or '' for none) of radius r in a glow (g: 'r,g,b', a: how strong) that fades to nothing at R
function q_clip(L, d, fn) { var i = q_id(); L.raw = (L.raw || '') + '<clipPath id="' + i + '"><path d="' + d + '"/></clipPath>'; q_g(L, 'clip-path="url(#' + i + ')"', fn); }
// a smooth curve through points (closed or open), as path data
function q_blob(x, y, rx, ry, rnd, n) { n = n || Math.max(7, Math.round((rx + ry) / 5)); var p = [], a = rnd() * 6.28, i; for (i = 0; i < n; i++) { a += Math.PI * 2 / n * (0.7 + rnd() * 0.6); var k = 0.86 + rnd() * 0.24; p.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
  p.sort(function (s, t) { return Math.atan2((s[1] - y) / ry, (s[0] - x) / rx) - Math.atan2((t[1] - y) / ry, (t[0] - x) / rx); });
  var d = 'M' + PT(p[0][0], p[0][1]); for (i = 0; i < n; i++) { var q = p[(i + 1) % n], o = p[i], l = Math.hypot(q[0] - o[0], q[1] - o[1]), r = n1(l * (0.52 + rnd() * 0.14)); d += 'A' + r + ' ' + r + ' 0 0 1 ' + PT(q[0], q[1]); } return d + 'Z '; }
// a broadleaf tree standing on (x, y), h tall. o: {trunk, trunkL, dark, mid, light, w (crown width / h), lean}. Light comes from the left unless o.sun = 1
function q_cloud(L, x, y, w, rnd, c) { var h = w * (0.26 + rnd() * 0.08), n = 5 + Math.round(rnd() * 2), i, p = [], hi = '', bd = ''; for (i = 0; i < n; i++) { var t = i / (n - 1), a = Math.sin(Math.PI * (0.12 + t * 0.76)); p.push([x + (t - 0.5) * w * 0.8, y - h * (0.18 + a * 0.34) * (0.8 + rnd() * 0.4), h * (0.26 + a * 0.36) * (0.85 + rnd() * 0.3)]); }
  p.forEach(function (q) { bd += circ(q[0], q[1], q[2]); hi += circ(q[0] - q[2] * 0.12, q[1] - q[2] * 0.16, q[2] * 0.8); }); var bs = rrect(x - w * 0.5, y - h * 0.3, w, h * 0.34, h * 0.17);
  var cl = rect(x - w, y - h * 2, w * 2, h * 2.02); q_clip(L, cl, function () { var g = q_lin(L, x, y - h, x, y, [[0, c.mid], [0.62, c.mid], [1, c.low]]); q_p(L, bs, g); q_p(L, bd, g); q_p(L, hi, c.hi); }); }
// jagged mountains. peaks: [[x, y, half width], ...] back to front; base: y of their foot. o: {c, shade, snow, snowD, line (snow line 0..1 of the height), foot (colour they fade to at the foot)}. The right side is in shade unless o.sun = 1
function q_moon(L, x, y, r, c, ga) { if (c.g) q_glow(L, x, y, r * 5, c.g, ga || 0.4); q_p(L, circ(x, y, r), q_rad(L, x - r * 0.25, y - r * 0.25, r * 1.3, [[0, c.f], [0.7, c.f], [1, c.s]])); var d = ''; [[-0.3, -0.34, 0.3, 0.24], [0.06, -0.42, 0.2, 0.15], [0.26, -0.16, 0.2, 0.17], [-0.44, 0.06, 0.2, 0.28], [0.44, 0.1, 0.14, 0.18], [-0.12, 0.34, 0.15, 0.1], [0.1, 0.62, 0.1, 0.06]].forEach(function (m) { d += rotEll(x + m[0] * r, y + m[1] * r, m[2] * r, m[3] * r, m[0] * 40); }); q_p(L, d, c.s, 'opacity="0.55"'); }
// ---- end of quality kit ----


// scenes_b1.js
function b7_blades(d, w0, w1) { var tk = d.match(/[MQqLl]|-?[\d.]+/g) || [], i = 0, x = 0, y = 0, out = ''; function num() { return parseFloat(tk[i++]); }
  function blade(x0, y0, cx, cy, x1, y1) { var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, a = w0 / 2, b = w1 / 2, m = (a + b) / 2;
    out += 'M' + PT(x0 - nx * a, y0 - ny * a) + ' Q' + PT(cx - nx * m, cy - ny * m) + ' ' + PT(x1 - nx * b, y1 - ny * b) + (b > 0.05 ? ' L' + PT(x1 + nx * b, y1 + ny * b) : '') + ' Q' + PT(cx + nx * m, cy + ny * m) + ' ' + PT(x0 + nx * a, y0 + ny * a) + ' Z '; }
  while (i < tk.length) { var c = tk[i++];
    if (c === 'M') { x = num(); y = num(); }
    else if (c === 'q') { var cx = x + num(), cy = y + num(), ex = x + num(), ey = y + num(); blade(x, y, cx, cy, ex, ey); x = ex; y = ey; }
    else if (c === 'Q') { var qx = num(), qy = num(), fx = num(), fy = num(); blade(x, y, qx, qy, fx, fy); x = fx; y = fy; }
    else if (c === 'l') { var lx = x + num(), ly = y + num(); blade(x, y, (x + lx) / 2, (y + ly) / 2, lx, ly); x = lx; y = ly; }
    else if (c === 'L') { var mx = num(), my = num(); blade(x, y, (x + mx) / 2, (y + my) / 2, mx, my); x = mx; y = my; } }
  return out; }
// Stars that would sit on top of a (see-through) cloud are left out
function m1_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function m1_env(T, a, b, c, d) { if (T < a || T > d) return 0; if (T < b) return m1_ease((T - a) / (b - a)); if (T <= c) return 1; return 1 - m1_ease((T - c) / (d - c)); }
// A straight line with the parts hidden behind occluders left out
function m1_heartPts(cx, cy, k, n) { var out = []; for (var i = 0; i <= n; i++) { var t = Math.PI - i / n * Math.PI * 2, s = Math.sin(t); out.push([cx + k * 16 * s * s * s, cy - k * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); } return out; }

// 1. Market District
function nursing_num(s, x, y, h) { var G = {'0': 'M.3 0C.0 0 .0 1 .3 1C.6 1 .6 0 .3 0', '1': 'M.12 .2L.34 0V1', '2': 'M.04 .26C.06 -.08 .56 -.08 .55 .27C.54 .5 .2 .66 .03 1H.57', '6': 'M.5 .06C.2 .06 .04 .4 .04 .68C.04 1.1 .56 1.1 .56 .7C.56 .36 .1 .36 .05 .66', '7': 'M.03 0H.56L.2 1', '8': 'M.3 .47C.03 .45 .04 0 .3 0C.56 0 .57 .45 .3 .47C-.04 .5 -.02 1 .3 1C.62 1 .64 .5 .3 .47', '9': 'M.55 .36C.5 .68 .04 .66 .04 .32C.04 -.1 .56 -.1 .56 .32C.56 .62 .42 .98 .1 .97'}, w = 0.8, o = '', i, x0 = x - (s.length * w - 0.2) / 2 * h; for (i = 0; i < s.length; i++) { var c = 0; o += G[s[i]].replace(/([MLCHV])([^MLCHV]*)/g, function (m, k, a) { var n = a.trim().split(/[ ,]+|(?=-)/).filter(function (q) { return q !== ''; }).map(Number); return k + n.map(function (v, j) { return n1(k === 'V' ? y + v * h : k === 'H' ? x0 + (i * w + v) * h : j % 2 ? y + v * h : x0 + (i * w + v) * h); }).join(' '); }); } return o; }
// the pulse wave of the oxygen clip (0..1 of a beat): a quick rise, a round top, the notch, a slow fall
function nursing_pleth(u) { u = (u + 0.42) % 1; var r = u < 0.14 ? 0.5 - 0.5 * Math.cos(u / 0.14 * Math.PI) : 0.62 * Math.exp(-Math.pow((u - 0.14) / 0.17, 2)) + 0.38 * Math.pow(1 - (u - 0.14) / 0.86, 1.5); return r + 0.13 * Math.exp(-Math.pow((u - 0.47) * 13, 2)); }
// a normal heartbeat: P, then Q R S, then T, the same every beat; b = beat length
function nursing_ecg(x0, w, y, a, b) { var P = [[0, 0], [0.16, 0], [0.19, 0.1], [0.215, 0.15], [0.24, 0.1], [0.27, 0], [0.33, 0], [0.348, -0.12], [0.38, 1], [0.412, -0.26], [0.43, 0], [0.5, 0], [0.54, 0.09], [0.58, 0.22], [0.61, 0.24], [0.64, 0.17], [0.68, 0], [1, 0]], o = [], x, i; for (x = 0; x < w - 1; x += b) for (i = 0; i < P.length - 1; i++) if (x + P[i][0] * b <= w) o.push([x0 + x + P[i][0] * b, y - P[i][1] * a]); o.push([x0 + w, y]); return o; }
SCENES.nursing = function (W, H, dk, rnd) {
  var ph = H > W, far = Lay(0.7), mid = Lay(0), near = Lay(0), u = ph ? 0.74 : Math.min(1.08, W / 1280, H / 800), qr = SR(2207), i, j, k, x, y, sw = dk ? '#DAD6EC' : '#FFFFFF';
  function N(l, d) { return dk ? d : l; }
  var sky = N('linear-gradient(180deg,#FBE4E5 0%,#F8D8DC 100%)', 'linear-gradient(180deg,#3C2F5E 0%,#2E2450 100%)');
  var ctop = H * (ph ? 0.79 : 0.725), fy = H * 0.8, cx1 = ph ? W + 60 : W * 0.6, WL = N('#FBE3E4', '#40335F'), WM = N('#F4CDD2', '#362A55'), WD = N('#E9B4BD', '#2A2046'), SH = N('rgba(120,60,90,0.18)', 'rgba(8,4,24,0.42)'), FR = N('#FFFFFF', '#6A5B90'), FD = N('#E3D5E2', '#4A3D6E'), TE = N('#6CC6B4', '#2F8478'), TL = N('#8FDACA', '#419C8E'), TD = N('#4CA796', '#22665E'), MET = N('#E9ECF3', '#A9A9C6'), MED = N('#B9BFD0', '#75759A'), MEK = N('#8B92A8', '#4E4D72'), PK = N('#FF8FA8', '#E2738F'), PKD = N('#E56B88', '#AE4B6C'), PKL = N('#FFC0CD', '#F29DB3'), BL = N('#9CD0EC', '#47689C'), BLD = N('#76B2D6', '#35517F'), BLL = N('#C4E6F6', '#6386BA'), WO = N('#E9B27C', '#A8714E'), WOD = N('#C98B55', '#7C4F3C'), WOL = N('#F7CF9F', '#C78D65'), CRM = N('#FFF8EE', '#D9CEE0'), CRD = N('#EADBCF', '#A99CBA'), GR = N('#5DAF77', '#3F7F68'), GRL = N('#8FCF8C', '#5FA07A'), YE = N('#FFCF5C', '#F0B652'), INK = N('#4B4468', '#241C3E');
  function sh(L, d, a, b) { q_p(L, d, SH, 'transform="translate(' + n1(a * u) + ' ' + n1(b * u) + ')"'); }
  function rct(L, x, y, w, h, c, r) { q_p(L, r ? rrect(x, y, w, h, r) : rect(x, y, w, h), c); }
  function floorG(L) { return q_lin(L, 0, fy, 0, H, [[0, N('#C9E4DF', '#2E2C55')], [0.3, N('#DDF1ED', '#37345F')], [1, N('#C4E1DB', '#292749')]]); }
  function floorL() { var vx = W * 0.8, t = '', i; for (i = -22; i <= 9; i++) t += seg(vx + i * 52 * u, fy, vx + i * 112 * u, H + 20); [0.24, 0.6].forEach(function (f) { t += seg(-30, fy + (H - fy) * f, W + 40, fy + (H - fy) * f); }); return t; }
  // ---- outside: the city from an upper floor
  var wr = ph ? [W * 0.055, H * 0.05, W * 0.6, H * 0.292] : [W * 0.032, H * 0.075, W * 0.275, H * 0.49], ww = wr[2] - wr[0], wh = wr[3] - wr[1], hz = wr[1] + wh * 0.68;
  q_p(far, rect(wr[0] - 6, wr[1] - 6, ww + 12, wh + 12), q_lin(far, 0, wr[1], 0, wr[3], dk ? [[0, '#141B45'], [0.6, '#333A78'], [1, '#5A4F8C']] : [[0, '#8FB9E6'], [0.42, '#CFDDF2'], [0.66, '#FFDCC2'], [1, '#FFC6A4']]));
  q_clip(far, rect(wr[0] - 6, wr[1] - 6, ww + 12, wh + 12), function () {
    if (dk) { var s1 = ''; for (i = 0; i < 46; i++) s1 += circ(wr[0] + qr() * ww, wr[1] + qr() * wh * 0.6, 0.6 + qr() * qr() * 1.1); q_p(far, s1, '#E9EAFF', 'opacity="0.85"'); q_moon(far, wr[0] + ww * 0.72, wr[1] + wh * (ph ? 0.42 : 0.2), 21 * u, {f: '#FBF3DC', s: '#DDD0B6', g: '#C9CCF4'}, 0.5); q_cloud(far, wr[0] + ww * 0.3, wr[1] + wh * 0.44, ww * 0.42, qr, {hi: '#4A5290', mid: '#3F4784', low: '#363D78'}); }
    else { q_glow(far, wr[0] + ww * 0.3, hz - 8 * u, ww * 0.62, '#FFF0C4', 0.95); q_p(far, circ(wr[0] + ww * 0.3, hz - 12 * u, 22 * u), '#FFF7DE'); q_cloud(far, wr[0] + ww * 0.7, wr[1] + wh * 0.34, ww * 0.5, qr, {hi: '#FFFFFF', mid: '#FDEFEA', low: '#F0CFD0'}); q_cloud(far, wr[0] + ww * 0.16, wr[1] + wh * 0.24, ww * 0.34, qr, {hi: '#FFFFFF', mid: '#FBF1F2', low: '#E6D3E0'}); }
    function city(y0, hmin, hmax, wmin, wmax, c, cd, cw, lit, det) { for (x = wr[0] - 8; x < wr[2] + 8;) { var w = (wmin + qr() * (wmax - wmin)) * u, h = wh * (hmin + qr() * (hmax - hmin)), y = y0 - h, d = '', l = '', gx = det ? 7.4 * u : 5.4 * u, gy = det ? 10 * u : 8 * u; q_p(far, rect(x, y, w, wr[3] - y + 8), c); q_p(far, rect(x + w * 0.72, y, w * 0.28, wr[3] - y + 8), cd); var t = qr(); if (t < 0.2) q_p(far, rect(x + w * 0.2, y - 7 * u, w * 0.34, 8 * u) + rect(x + w * 0.62, y - 4 * u, w * 0.18, 5 * u), cd); else if (t < 0.36) { q_k(far, seg(x + w * 0.4, y, x + w * 0.4, y - 18 * u), cd, 1.6 * u); if (dk) q_p(far, circ(x + w * 0.4, y - 18 * u, 1.6 * u), '#FF7A86'); } else if (t < 0.52) q_p(far, poly([[x, y + 0.5], [x + w * 0.5, y - w * 0.24], [x + w, y + 0.5]]), cd); else if (t < 0.62 && det) q_p(far, rrect(x + w * 0.3, y - 15 * u, 13 * u, 11 * u, 2 * u) + rect(x + w * 0.3 + 2 * u, y - 5 * u, 1.6 * u, 6 * u) + rect(x + w * 0.3 + 9 * u, y - 5 * u, 1.6 * u, 6 * u) + poly([[x + w * 0.3 - u, y - 14.5 * u], [x + w * 0.3 + 6.5 * u, y - 20 * u], [x + w * 0.3 + 14 * u, y - 14.5 * u]]), cd); for (var yy = y + 7 * u; yy < wr[3]; yy += gy) for (var xx = x + 4 * u; xx < x + w - 5 * u; xx += gx) { var q = qr(), r = rect(xx, yy, gx * 0.5, gy * 0.52); if (q < lit) l += r; else if (q < 0.86) d += r; } q_p(far, d, cw); q_p(far, l, N('#FFF0CC', '#FFD586')); x += w + (qr() < 0.3 ? 5 * u : 0); } }
    city(hz + wh * 0.03, 0.12, 0.36, 22, 44, N('#C3C4E4', '#363C7C'), N('#B5B6DA', '#303573'), N('#D3D5EE', '#434A8C'), N(0.06, 0.16), 0); q_p(far, rect(wr[0] - 6, hz - wh * 0.24, ww + 12, wh * 0.4), q_lin(far, 0, hz - wh * 0.24, 0, hz + wh * 0.1, [[0, N('#FFE3CE', '#4B4788'), 0], [1, N('#FFE3CE', '#4B4788'), 0.6]]));
    city(hz + wh * 0.16, 0.1, 0.3, 40, 78, N('#A3A6D2', '#262A5E'), N('#9295C6', '#1F2250'), N('#B9BCE0', '#343A74'), N(0.09, 0.34), 1); for (i = 0, x = wr[0] - 8; x < wr[2] + 12; i++) { var tr = (13 + qr() * 14) * u; q_p(far, q_blob(x, wr[3] - tr * 0.3, tr, tr * 0.8, qr), i % 2 ? N('#7FA58E', '#1C2B4A') : N('#94B89B', '#22344F')); x += tr * 1.25; } });
  // ---- the wall with a hole for the window: pale above, a rail, a deeper panel below
  var ft = (ph ? 11 : 13) * u, hole = 'M' + PT(wr[0], wr[1]) + 'V' + n1(wr[3]) + 'H' + n1(wr[2]) + 'V' + n1(wr[1]) + 'Z', wy = H * (ph ? 0.6 : 0.585); q_p(mid, rect(-40, -40, W + 80, H + 80) + hole, q_lin(mid, 0, 0, 0, H * 0.8, [[0, N('#F6D3D8', '#332750')], [0.14, WL], [1, WL]])); var st = ''; for (x = -20; x < W + 40; x += 58 * u) st += rect(x, 0, 27 * u, H) ; q_p(mid, st + hole, N('#FFFFFF', '#FFFFFF'), 'opacity="' + N(0.2, 0.025) + '" fill-rule="nonzero" clip-path="none"');
  var wn = Lay(0); rct(mid, -40, wy, W + 80, H - wy + 40, WM); q_p(mid, rect(-40, wy, W + 80, 30 * u), q_lin(mid, 0, wy, 0, wy + 30 * u, [[0, WD, 0.7], [1, WD, 0]])); rct(mid, -40, wy - 9 * u, W + 80, 13 * u, FD); rct(mid, -40, wy - 11 * u, W + 80, 10 * u, FR);
  // the lit ceiling edge over the station
  q_p(mid, rect(-40, -40, W + 80, 40 + H * 0.026), N('#F0C4CB', '#281E43')); q_p(mid, rect(-40, H * 0.026, W + 80, 4 * u), N('#FFFFFF', '#5B4C82')); (ph ? [0.36, 0.82] : [0.155, 0.42, 0.6, 0.83]).forEach(function (f, z) { var X = W * f, y0 = H * 0.026; q_p(mid, rrect(X - 17 * u, y0 - 3 * u, 34 * u, 8 * u, 3 * u), MED); q_p(mid, rrect(X - 13 * u, y0 + 1 * u, 26 * u, 4.6 * u, 2 * u), N('#FFFDF2', '#FFE2A6')); q_clip(mid, rect(X - 200 * u, y0 + 4 * u, 400 * u, 300 * u), function () { q_glow(mid, X, y0 + 8 * u, 150 * u, N('#FFFFFF', '#FFD9A0'), N(0.9, 0.4), 1.25); }); });
  // ---- window: deep frame, two sashes, a blind half way up, a sill with plants
  (function () { var a = wr[0], b = wr[1], c = wr[2], d = wr[3], m = (a + c) / 2; q_p(mid, rect(a - ft, b - ft, ww + ft * 2, wh + ft * 2) + hole, FR); q_k(mid, rect(a - ft, b - ft, ww + ft * 2, wh + ft * 2), FD, 1.6 * u); q_p(mid, rect(a, b, ww, 5 * u) + rect(a, b, 5 * u, wh), FD); [[a, m - 3 * u], [m + 3 * u, c]].forEach(function (s) { var x0 = s[0] - 1, x1 = s[1] + 1, t = 7.5 * u; q_p(mid, rect(x0, b, x1 - x0, wh) + 'M' + PT(x0 + t, b + t) + 'V' + n1(d - t) + 'H' + n1(x1 - t) + 'V' + n1(b + t) + 'Z', FR); q_k(mid, rect(x0 + t, b + t, x1 - x0 - 2 * t, wh - 2 * t), FD, 1.2 * u); }); q_p(mid, rect(m - 4 * u, b, 8 * u, wh), FR); q_k(mid, seg(m, b, m, d), FD, 1.4 * u); q_p(mid, rrect(m + 4 * u, b + wh * 0.6, 4 * u, 17 * u, 2 * u), MED);
    q_p(mid, poly([[a + ww * 0.1, d - 8 * u], [a + ww * 0.3, b + wh * 0.36], [a + ww * 0.36, b + wh * 0.36], [a + ww * 0.16, d - 8 * u]]) + poly([[a + ww * 0.66, d - 8 * u], [a + ww * 0.86, b + wh * 0.36], [a + ww * 0.89, b + wh * 0.36], [a + ww * 0.69, d - 8 * u]]), '#FFFFFF', 'opacity="' + N(0.22, 0.06) + '"');
    var bh = wh * (ph ? 0.12 : 0.16), n = ph ? 4 : 7, s = ''; rct(mid, a - 1, b - 2 * u, ww + 2, 9 * u, N('#F3EAF0', '#7C6DA2'), 2 * u); for (i = 0; i < n; i++) { var yy = b + 8 * u + i * bh / n; q_p(mid, rect(a + 2, yy, ww - 4, bh / n * 0.78), i % 2 ? N('#FFFFFF', '#8576AA') : N('#F6EEF3', '#7A6B9F')); s += seg(a + 2, yy + bh / n * 0.8, c - 2, yy + bh / n * 0.8); } q_k(mid, s, N('#D9CBDA', '#51447A'), 1 * u); rct(mid, a + 1, b + 8 * u + bh, ww - 2, 5 * u, N('#EADFE8', '#8C7DB0'), 2 * u); q_k(mid, seg(a + ww * 0.12, b + 8 * u, a + ww * 0.12, b + 10 * u + bh) + seg(c - ww * 0.12, b + 8 * u, c - ww * 0.12, b + 10 * u + bh), N('#D9CBDA', '#51447A'), 1.2 * u); q_k(mid, seg(c - 16 * u, b + 8 * u, c - 16 * u, b + bh + 60 * u), N('#CDBFD0', '#A79AC6'), 1.1 * u); q_p(mid, circ(c - 16 * u, b + bh + 62 * u, 2.6 * u), N('#CDBFD0', '#A79AC6'));
    sh(mid, rect(a - ft - 8 * u, d + ft, ww + ft * 2 + 16 * u, 16 * u), 2, 5); rct(mid, a - ft - 10 * u, d + ft - 6 * u, ww + ft * 2 + 20 * u, 14 * u, FD, 3 * u); rct(mid, a - ft - 10 * u, d + ft - 8 * u, ww + ft * 2 + 20 * u, 10 * u, FR, 3 * u); })();
  function pot(L, x, y, s, c, kind) { q_p(L, ell(x, y, s * 0.42, s * 0.07), SH); if (kind === 0) for (i = 0; i < 9; i++) { var a = -90 + (i - 4) * 17 + (qr() - 0.5) * 8, l = s * (0.72 + qr() * 0.3) * (1 - Math.abs(i - 4) * 0.06); q_p(L, leaf(x + (i - 4) * s * 0.03, y - s * 0.52, l, s * 0.075, a), i % 2 ? GR : GRL); } else { var sd = '', lf = '', l2 = ''; [[-0.5, 0.55], [-0.2, 0.7], [0.14, 0.66], [0.46, 0.5], [-0.34, 0.3], [0.32, 0.3]].forEach(function (q, z) { var ex = x + q[0] * s, ey = y - s * 0.5 - q[1] * s * 0.62; sd += 'M' + PT(x, y - s * 0.5) + 'Q' + PT(x + q[0] * s * 0.3, ey + s * 0.1) + ' ' + PT(ex, ey); var an = Math.atan2(q[1], -q[0]) * 57.3; if (z % 2) lf += rotEll(ex, ey, s * 0.17, s * 0.12, -an); else l2 += rotEll(ex, ey, s * 0.18, s * 0.125, -an); }); q_k(L, sd, GR, 1.6 * u); q_p(L, lf, GR); q_p(L, l2, GRL); } q_p(L, poly([[x - s * 0.3, y - s * 0.52], [x + s * 0.3, y - s * 0.52], [x + s * 0.22, y], [x - s * 0.22, y]]), c[1]); q_p(L, poly([[x + s * 0.06, y - s * 0.52], [x + s * 0.3, y - s * 0.52], [x + s * 0.22, y], [x + s * 0.05, y]]), c[0]); q_p(L, rrect(x - s * 0.34, y - s * 0.6, s * 0.68, s * 0.14, s * 0.03), c[2]); }
  var sy = wr[3] + ft - 7 * u; pot(mid, wr[0] + ww * 0.1, sy, 44 * u, [N('#D9775F', '#8E4A4C'), N('#F0957A', '#B4625C'), N('#F7AE95', '#C97A70')], 0); if (!ph) pot(mid, wr[0] + ww * 0.88, sy, 40 * u, [N('#C9BFE0', '#6C5F97'), N('#E4DCF2', '#8D7FB6'), N('#F4EEFB', '#A597CC')], 1);
  // ---- whiteboard
  var wb = ph ? [W * 0.06, H * 0.345, W * 0.54, H * 0.19] : [W * 0.312, H * 0.115, W * 0.215, H * 0.31]; (function () { var a = wb[0], b = wb[1], w = wb[2], h = wb[3], P = N('#3C78C8', '#3568B4'), R = N('#E0527A', '#C8446C'), G = N('#35A583', '#2B8C70'); sh(mid, rrect(a - 7 * u, b - 7 * u, w + 14 * u, h + 14 * u, 6 * u), 4, 7); rct(mid, a - 7 * u, b - 7 * u, w + 14 * u, h + 14 * u, MED, 6 * u); rct(mid, a - 7 * u, b - 7 * u, w + 14 * u, h + 11 * u, MET, 6 * u); q_p(mid, rrect(a, b, w, h, 2 * u), q_lin(mid, a, b, a + w, b + h, [[0, N('#FFFFFF', '#D8D3E6')], [1, N('#F5F6FB', '#C3BDD8')]])); q_clip(mid, rect(a, b, w, h), function () { q_p(mid, poly([[a + w * 0.62, b], [a + w * 0.76, b], [a + w * 0.52, b + h], [a + w * 0.38, b + h]]) + poly([[a + w * 0.8, b], [a + w * 0.84, b], [a + w * 0.6, b + h], [a + w * 0.56, b + h]]), '#FFFFFF', 'opacity="' + N(0.75, 0.2) + '"'); });
    var T = ['YOU', 'VE GOT THIS'], ts = Math.min(h * 0.11, w * 0.86 / ((m2_textW(T[0], 100) + m2_textW(T[1], 100)) / 100 + 1.2)), w0 = m2_textW(T[0], ts), w1 = m2_textW(T[1], ts), tx = a + w / 2 - (w0 + w1 + ts * 0.9) / 2, ty = b + h * 0.075, jr = SR(12); q_g(mid, 'transform="rotate(-1.6 ' + PT(a + w / 2, ty) + ')"', function () { q_k(mid, m2_text(T[0], tx, ty, ts, ts * 0.022, jr).d + seg(tx + w0 + ts * 0.26, ty - ts * 0.04, tx + w0 + ts * 0.18, ty + ts * 0.24) + m2_text(T[1], tx + w0 + ts * 0.44, ty, ts, ts * 0.022, jr).d + seg(tx + w0 + w1 + ts * 0.78, ty - ts * 0.08, tx + w0 + w1 + ts * 0.72, ty + ts * 0.66) + 'M' + PT(tx + w0 + w1 + ts * 0.7, ty + ts * 0.98) + 'h.2', R, Math.max(1.6, ts * 0.13)); q_k(mid, 'M' + PT(tx - ts * 0.2, ty + ts * 1.5) + 'Q' + PT(a + w * 0.4, ty + ts * 1.25) + ' ' + PT(a + w * 0.62, ty + ts * 1.5), R, Math.max(1.2, ts * 0.09)); });
    var rows = ph ? 3 : 5, y0 = b + h * (ph ? 0.34 : 0.25), rh = h * (ph ? 0.17 : 0.112), x2 = a + w * 0.58, gd = ''; for (i = 0; i <= rows; i++) gd += seg(a + w * 0.05, y0 + i * rh, x2, y0 + i * rh); gd += seg(a + w * 0.05, y0, a + w * 0.05, y0 + rows * rh) + seg(a + w * 0.15, y0, a + w * 0.15, y0 + rows * rh) + seg(a + w * 0.46, y0, a + w * 0.46, y0 + rows * rh) + seg(x2, y0, x2, y0 + rows * rh); q_k(mid, gd, N('#AEB6CC', '#8B86AC'), 1.1 * u); var sc = '', ck = ''; for (i = 0; i < rows; i++) { var yy = y0 + (i + 0.5) * rh, xe = a + w * (0.33 + qr() * 0.1), xx = a + w * 0.18; sc += 'M' + PT(xx, yy); while (xx < xe) { var d = (3.4 + qr() * 3) * u; sc += 'q' + PT(d * 0.3, -(2.5 + qr() * 5) * u) + ' ' + PT(d * 0.6, (qr() - 0.5) * 3 * u) + 't' + PT(d * 0.4, (qr() - 0.5) * 2); xx += d; } if (i < rows - 1) ck += 'M' + PT(a + w * 0.485, yy) + 'l' + PT(4 * u, 4.4 * u) + 'l' + PT(8 * u, -9.4 * u); q_p(mid, circ(a + w * 0.1, yy, 3.8 * u), [PK, YE, TE, N('#A08BE0', '#7C68BC'), BLD][i]); } q_k(mid, sc, P, 1.6 * u); q_k(mid, ck, G, 2.2 * u);
    // a heartbeat with its parts in the right order: P, QRS, T; then a card and a note held by magnets
    var ex = a + w * (ph ? 0.62 : 0.05), ew = w * (ph ? 0.34 : 0.9), ey = b + h * (ph ? 0.86 : 0.93); if (!ph) q_k(mid, pline(nursing_ecg(ex, ew, ey, h * 0.1, ew / 3)), R, 1.8 * u); var nx = a + w * 0.66, ny = b + h * (ph ? 0.32 : 0.26), nw = w * 0.27, nh = h * (ph ? 0.5 : 0.32); q_g(mid, 'transform="rotate(3 ' + PT(nx + nw / 2, ny) + ')"', function () { sh(mid, rect(nx, ny, nw, nh), 2, 3); rct(mid, nx, ny, nw, nh, N('#FFF2B8', '#D9C486')); q_p(mid, poly([[nx + nw, ny + nh - 9 * u], [nx + nw, ny + nh], [nx + nw - 9 * u, ny + nh]]), N('#E8D07C', '#A8925A')); q_k(mid, [0.32, 0.5, 0.68].map(function (f, z) { return seg(nx + nw * 0.14, ny + nh * f, nx + nw * (z === 2 ? 0.55 : 0.84), ny + nh * f); }).join(''), N('#B79A54', '#85703E'), 1.5 * u); q_p(mid, circ(nx + nw / 2, ny + 6 * u, 5 * u), PKD); q_p(mid, circ(nx + nw / 2 - 0.6 * u, ny + 5.2 * u, 4 * u), PK); }); if (!ph) { var px = a + w * 0.68, py = b + h * 0.63, pw2 = w * 0.23, pd = h * 0.2; q_g(mid, 'transform="rotate(-4 ' + PT(px + pw2 / 2, py) + ')"', function () { sh(mid, rect(px, py, pw2, pd), 2, 3); rct(mid, px, py, pw2, pd, N('#FFFFFF', '#CFC8DF')); rct(mid, px + 3 * u, py + 3 * u, pw2 - 6 * u, pd - 11 * u, N('#CBE8F2', '#6A8AB0')); q_p(mid, 'M' + PT(px + 3 * u, py + pd - 8 * u) + 'V' + n1(py + pd * 0.55) + 'Q' + PT(px + pw2 * 0.35, py + pd * 0.3) + ' ' + PT(px + pw2 * 0.6, py + pd * 0.55) + 'T' + PT(px + pw2 - 3 * u, py + pd * 0.46) + 'V' + n1(py + pd - 8 * u) + 'Z', GRL); q_p(mid, circ(px + pw2 * 0.76, py + pd * 0.26, 4 * u), YE); q_p(mid, circ(px + pw2 / 2, py + 2 * u, 4.4 * u), TE); }); }
    rct(mid, a + w * 0.2, b + h + 6 * u, w * 0.6, 7 * u, MED, 2 * u); rct(mid, a + w * 0.2, b + h + 5 * u, w * 0.6, 3 * u, MET, 1 * u); [[0.27, P], [0.39, R], [0.51, G]].forEach(function (q) { rct(mid, a + w * q[0], b + h + 0.6 * u, w * 0.085, 5 * u, q[1], 2 * u); rct(mid, a + w * q[0] + w * 0.062, b + h + 0.6 * u, w * 0.028, 5 * u, INK, 2 * u); }); rct(mid, a + w * 0.67, b + h - 4 * u, w * 0.1, 9.4 * u, N('#5E6B96', '#3D3A66'), 2 * u); rct(mid, a + w * 0.67, b + h + 2 * u, w * 0.1, 3.4 * u, N('#C9CEDF', '#8C87AE'), 1 * u); })();
  // ---- cork board with cards from patients
  var cb = ph ? [W * 0.665, H * 0.06, W * 0.27, H * 0.165] : [W * 0.555, H * 0.1, W * 0.105, H * 0.19]; (function () { var a = cb[0], b = cb[1], w = cb[2], h = cb[3], d = '', e = ''; sh(mid, rrect(a - 6 * u, b - 6 * u, w + 12 * u, h + 12 * u, 4 * u), 4, 6); rct(mid, a - 6 * u, b - 6 * u, w + 12 * u, h + 12 * u, WOD, 4 * u); rct(mid, a - 6 * u, b - 6 * u, w + 12 * u, h + 9 * u, WO, 4 * u); rct(mid, a, b, w, h, N('#E8C79C', '#8D6A58')); for (i = 0; i < 90; i++) { var q = 'M' + PT(a + 3 + qr() * (w - 6), b + 3 + qr() * (h - 6)) + 'h.1'; if (i % 2) d += q; else e += q; } q_k(mid, d, N('#CFA574', '#74543F'), 1.8 * u); q_k(mid, e, N('#F5DDB9', '#A58270'), 1.6 * u);
    function pin(x, y, c) { q_p(mid, circ(x + 1.4 * u, y + 2 * u, 3.2 * u), SH); q_p(mid, circ(x, y, 3.2 * u), c); q_p(mid, circ(x - 1 * u, y - 1 * u, 1.1 * u), '#FFFFFF', 'opacity="0.7"'); } function paper(x, y, w, h, r, c, fn) { q_g(mid, 'transform="translate(' + PT(x, y) + ') rotate(' + r + ')"', function () { sh(mid, rect(-w / 2, 0, w, h), 1.6, 2.6); rct(mid, -w / 2, 0, w, h, c); fn(w, h); }); }
    // a child's rainbow, a flower, a duty list, a thank-you card
    paper(a + w * 0.27, b + h * 0.09, w * 0.4, h * 0.34, -4, N('#FFFFFF', '#CBC3DC'), function (w, h) { ['#F2788C', '#F8B25C', '#F6DC6A', '#7CC48C', '#74AEE2'].forEach(function (c, z) { var r = w * 0.4 - z * w * 0.062; q_k(mid, 'M' + PT(-r, h * 0.84) + 'A' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + PT(r, h * 0.84), dk ? mix(c, '#4A3D70', 0.3) : c, w * 0.055); }); }); pin(a + w * 0.27, b + h * 0.11, PK);
    paper(a + w * 0.74, b + h * 0.07, w * 0.36, h * 0.4, 3, N('#FFFDF4', '#D2C9DC'), function (w, h) { q_k(mid, seg(0, h * 0.42, 0, h * 0.9), GR, w * 0.05); q_p(mid, leaf(0, h * 0.8, w * 0.26, w * 0.09, -40) + leaf(0, h * 0.86, w * 0.24, w * 0.09, 220), GR); var f = ''; for (var i = 0; i < 6; i++) f += circ(Math.cos(i * 1.047) * w * 0.15, h * 0.36 + Math.sin(i * 1.047) * w * 0.15, w * 0.1); q_p(mid, f, PK); q_p(mid, circ(0, h * 0.36, w * 0.09), YE); }); pin(a + w * 0.74, b + h * 0.09, BLD);
    paper(a + w * 0.28, b + h * 0.52, w * 0.44, h * 0.42, 2, N('#FFFFFF', '#CBC3DC'), function (w, h) { rct(mid, -w / 2, 0, w, h * 0.16, TE); var g = ''; for (var i = 1; i < 5; i++) g += seg(-w * 0.42, h * (0.16 + i * 0.165), w * 0.42, h * (0.16 + i * 0.165)); for (i = 1; i < 5; i++) g += seg(-w * 0.42 + i * w * 0.168, h * 0.22, -w * 0.42 + i * w * 0.168, h * 0.9); q_k(mid, g, N('#B9BED2', '#857DA6'), 0.9 * u); q_p(mid, rect(-w * 0.24, h * 0.345, w * 0.14, h * 0.12) + rect(w * 0.1, h * 0.51, w * 0.14, h * 0.12) + rect(-w * 0.07, h * 0.675, w * 0.14, h * 0.12), PKL); }); pin(a + w * 0.28, b + h * 0.54, YE);
    paper(a + w * 0.75, b + h * 0.56, w * 0.34, h * 0.36, -5, N('#FFD9E0', '#B8849E'), function (w, h) { q_p(mid, poly(m1_heartPts(0, h * 0.46, w * 0.018, 70)), PKD); q_k(mid, seg(-w * 0.26, h * 0.8, w * 0.26, h * 0.8), N('#D98AA0', '#8A5676'), 1.3 * u); }); pin(a + w * 0.75, b + h * 0.58, TE); })();
  // ---- doors to the rooms
  var doors = ph ? [{x: W * 0.69, w: W * 0.25, top: H * 0.375, bot: H * 0.86, n: '102'}] : [{x: W * 0.682, w: W * 0.1, top: H * 0.335, bot: fy, n: '101'}, {x: W * 0.868, w: W * 0.1, top: H * 0.335, bot: fy, n: '102', open: 1}], lamps = []; doors.forEach(function (d) { var x = d.x, w = d.w, t = d.top, h = d.bot - t, f = 9 * u; sh(mid, rect(x - f, t - f, w + 2 * f, h + f), 4, 5); rct(mid, x - f, t - f, w + 2 * f, h + f, FD); q_p(mid, rect(x - f, t - f, w + 2 * f, 3 * u) + rect(x - f, t - f, 6 * u, h + f) + rect(x + w + 1 * u, t - f, 6 * u, h + f) + rect(x - f, t - f, w + 2 * f, 7 * u), FR);
    if (d.open) { q_clip(mid, rect(x, t, w, h), function () { rct(mid, x, t, w, h, N('#EAF4F2', '#6C5A78')); q_p(mid, rect(x, t, w, h), q_lin(mid, 0, t, 0, t + h, [[0, N('#FFFFFF', '#FFD694'), N(0.6, 0.5)], [1, N('#FFFFFF', '#FFD694'), 0.05]])); rct(mid, x, t + h * 0.84, w, h * 0.16, N('#BFE0DA', '#4C4672')); rct(mid, x, t + h * 0.825, w, h * 0.02, N('#A6CEC8', '#3E3862'));
        // a lamp over the bed, a curtain on its rail, a made bed with the rail up
        q_p(mid, rrect(x + w * 0.44, t + h * 0.27, w * 0.4, h * 0.028, 3 * u), MED); q_p(mid, rrect(x + w * 0.46, t + h * 0.292, w * 0.36, h * 0.014, 2 * u), N('#FFFBE8', '#FFE9B4')); q_glow(mid, x + w * 0.64, t + h * 0.34, w * 0.5, N('#FFF6D8', '#FFD48A'), N(0.7, 0.6)); q_k(mid, seg(x, t + h * 0.085, x + w * 0.42, t + h * 0.085), MED, 2.4 * u); var cu = ''; for (i = 0; i < 5; i++) { q_p(mid, 'M' + PT(x - 2 + i * w * 0.062, t + h * 0.092) + 'h' + n1(w * 0.066) + 'Q' + PT(x + i * w * 0.062 + w * 0.074, t + h * 0.45) + ' ' + PT(x - 2 + i * w * 0.062 + w * 0.062, t + h * 0.8) + 'h' + n1(-w * 0.07) + 'Z', i % 2 ? N('#F5B9C4', '#A06888') : N('#FBD0D7', '#B67E9A')); }
        var by = t + h * 0.84; q_p(mid, ell(x + w * 0.66, by + h * 0.055, w * 0.4, h * 0.016), SH); q_p(mid, rrect(x + w * 0.32, by - h * 0.035, w * 0.8, h * 0.028, 2 * u), MED); q_k(mid, seg(x + w * 0.4, by - h * 0.01, x + w * 0.4, by + h * 0.04) + seg(x + w * 0.92, by - h * 0.01, x + w * 0.92, by + h * 0.04), MEK, 3 * u); q_p(mid, circ(x + w * 0.4, by + h * 0.046, 4 * u) + circ(x + w * 0.92, by + h * 0.046, 4 * u), INK); q_p(mid, rrect(x + w * 0.33, by - h * 0.1, w * 0.8, h * 0.07, 5 * u), N('#FFFFFF', '#CFC6DE')); q_p(mid, 'M' + PT(x + w * 0.32, by - h * 0.04) + 'V' + n1(by - h * 0.095) + 'Q' + PT(x + w * 0.33, by - h * 0.13) + ' ' + PT(x + w * 0.42, by - h * 0.128) + 'L' + PT(x + w * 0.68, by - h * 0.12) + 'V' + n1(by - h * 0.04) + 'Z', TE); q_p(mid, rect(x + w * 0.64, by - h * 0.122, w * 0.07, h * 0.084), CRM); q_p(mid, 'M' + PT(x + w * 0.74, by - h * 0.1) + 'Q' + PT(x + w * 0.74, by - h * 0.155) + ' ' + PT(x + w * 0.88, by - h * 0.15) + 'H' + n1(x + w * 1.1) + 'V' + n1(by - h * 0.1) + 'Z', N('#F2F4FA', '#BDB4D2')); q_p(mid, rrect(x + w * 0.28, by - h * 0.17, w * 0.05, h * 0.16, 3 * u), WO); q_k(mid, rrect(x + w * 0.46, by - h * 0.155, w * 0.26, h * 0.075, 4 * u) + seg(x + w * 0.545, by - h * 0.155, x + w * 0.545, by - h * 0.08) + seg(x + w * 0.63, by - h * 0.155, x + w * 0.63, by - h * 0.08), MED, 2.2 * u); });
      // the door itself is folded back against the wall inside: only its edge shows
      q_p(mid, rect(x + w - 5 * u, t, 5 * u, h), BLD); q_p(mid, rect(x + w - 7 * u, t, 2 * u, h), BLL); }
    else { q_p(mid, rect(x, t, w, h), q_lin(mid, x, 0, x + w, 0, [[0, BLL], [0.12, BL], [1, BL]])); q_k(mid, rect(x + 1, t + 1, w - 2, h), BLD, 1.6 * u); var vx = x + w * 0.16, vy = t + h * 0.1, vw = w * 0.32, vh = h * 0.34; rct(mid, vx - 5 * u, vy - 5 * u, vw + 10 * u, vh + 10 * u, BLD, 4 * u); q_p(mid, rrect(vx, vy, vw, vh, 2 * u), N('#E2F4FB', '#FFD68E')); if (dk) q_p(mid, rrect(vx, vy, vw, vh, 2 * u), q_lin(mid, 0, vy, 0, vy + vh, [[0, '#FFE9B8', 0.7], [1, '#E9A25E', 0.6]])); q_clip(mid, rect(vx, vy, vw, vh), function () { q_p(mid, rect(vx, vy + vh * 0.62, vw, vh * 0.4), N('#C6E2EC', '#D58E58'), 'opacity="0.6"'); for (i = 0; i < 5; i++) q_p(mid, rect(vx, vy + i * vh * 0.055, vw, vh * 0.036), N('#FFFFFF', '#FFF3D4'), 'opacity="0.8"'); q_p(mid, poly([[vx, vy + vh], [vx + vw * 0.7, vy], [vx + vw, vy], [vx + vw * 0.3, vy + vh]]), '#FFFFFF', 'opacity="' + N(0.4, 0.1) + '"'); });
      if (dk) q_glow(mid, vx + vw / 2, vy + vh / 2, w * 0.7, '#FFCB80', 0.32); var kh = ph ? 0 : h * 0.14; if (kh) { rct(mid, x + 5 * u, t + h - kh, w - 10 * u, kh - 5 * u, MED, 2 * u); q_p(mid, rrect(x + 5 * u, t + h - kh, w - 10 * u, kh - 7 * u, 2 * u), q_lin(mid, x, 0, x + w, 0, [[0, MET], [0.4, mix(MET, sw, 0.4)], [0.6, MET], [1, MED]])); [[0.09, 0.2], [0.91, 0.2], [0.09, 0.75], [0.91, 0.75]].forEach(function (c) { q_p(mid, circ(x + w * c[0], t + h - kh + kh * c[1], 1.6 * u), MEK); }); }
      var hx = x + w * 0.86, hy = t + h * (ph ? 0.6 : 0.53); sh(mid, rrect(hx - 6 * u, hy - 14 * u, 12 * u, 34 * u, 4 * u), 2, 3); rct(mid, hx - 6 * u, hy - 14 * u, 12 * u, 34 * u, MED, 4 * u); rct(mid, hx - 5 * u, hy - 13 * u, 9 * u, 31 * u, MET, 3.6 * u); q_k(mid, 'M' + PT(hx, hy - 3 * u) + 'H' + n1(hx - 22 * u), MEK, 6.6 * u); q_k(mid, 'M' + PT(hx, hy - 4 * u) + 'H' + n1(hx - 22 * u), sw, 4 * u); [0.16, 0.5, 0.84].forEach(function (g) { rct(mid, x - 2 * u, t + h * g, 4 * u, 17 * u, MED, 1 * u); }); }
    // room plate and the call light over the door
    var pw = 46 * u, py = t - f - 30 * u, px = x + w / 2 - pw / 2; sh(mid, rrect(px, py, pw, 21 * u, 4 * u), 2, 3); rct(mid, px, py, pw, 21 * u, TD, 4 * u); rct(mid, px, py, pw, 19 * u, TE, 4 * u); q_k(mid, nursing_num(d.n, x + w / 2, py + 4.6 * u, 10 * u), '#FFFFFF', 1.9 * u); var ly = py - 9 * u, lc = N('#FFD071', '#FFC75E'); rct(mid, x + w / 2 - 15 * u, ly, 30 * u, 5 * u, MED, 2 * u); q_p(mid, 'M' + PT(x + w / 2 - 12 * u, ly + 0.5) + 'v' + n1(-6 * u) + 'q0 ' + n1(-8 * u) + ' ' + n1(8 * u) + ' ' + n1(-8 * u) + 'h' + n1(8 * u) + 'q' + PT(8 * u, 0) + ' ' + PT(8 * u, 8 * u) + 'v' + n1(6 * u) + 'Z', N('#FFE9BC', '#8A7258')); q_p(mid, rrect(x + w / 2 - 7 * u, ly - 11 * u, 5 * u, 8 * u, 2 * u), '#FFFFFF', 'opacity="0.7"'); if (!ANIM && !d.open) { q_p(mid, rrect(x + w / 2 - 9 * u, ly - 11 * u, 18 * u, 10 * u, 4 * u), lc); q_glow(mid, x + w / 2, ly - 7 * u, 40 * u, lc, 0.55); } lamps.push([x + w / 2, ly - 6 * u]); });
  // ---- wall clock
  var ck = ph ? [W * 0.8, H * 0.285, 21 * u] : [W * 0.822, H * 0.165, 34 * u]; (function () { var x = ck[0], y = ck[1], r = ck[2], t = '', m = ''; sh(mid, circ(x, y, r * 1.12), 3, 5); q_p(mid, circ(x, y, r * 1.12), PKD); q_p(mid, circ(x - 0.8 * u, y - 1 * u, r * 1.07), PK); q_p(mid, circ(x, y, r * 0.93), N('#FFFFFF', '#DDD6EA')); for (i = 0; i < 60; i++) { var a = i * Math.PI / 30, q = i % 5 ? 0.83 : 0.74, s = seg(x + Math.sin(a) * r * q, y - Math.cos(a) * r * q, x + Math.sin(a) * r * 0.87, y - Math.cos(a) * r * 0.87); if (i % 5) m += s; else t += s; } if (!ph) q_k(mid, m, N('#B8B3CC', '#8D86A8'), 0.8 * u); q_k(mid, t, INK, 1.8 * u); if (!ANIM) { q_k(mid, seg(x, y, x - r * 0.4, y - r * 0.24), INK, 3 * u); q_k(mid, seg(x, y, x + r * 0.46, y - r * 0.42), INK, 2 * u); q_p(mid, circ(x, y, 2.4 * u), PKD); } })();
  if (!ph) {
    // coat rail: a scrub top on its hanger, a stethoscope over the next hook
    var hx0 = W * 0.553, hyk = H * 0.365, hw = W * 0.112; sh(mid, rrect(hx0, hyk - 7 * u, hw, 13 * u, 4 * u), 2, 4); rct(mid, hx0, hyk - 7 * u, hw, 13 * u, WOD, 4 * u); rct(mid, hx0, hyk - 7 * u, hw, 10.4 * u, WO, 4 * u); q_k(mid, seg(hx0 + 5 * u, hyk - 4.6 * u, hx0 + hw - 5 * u, hyk - 4.6 * u), WOL, 1.4 * u); var h1 = hx0 + 56 * u, h2 = hx0 + hw - 20 * u; [h1, h2].forEach(function (x) { q_p(mid, circ(x, hyk - 1 * u, 5 * u), MED); q_k(mid, 'M' + PT(x, hyk) + 'v' + n1(9 * u) + 'q0 ' + n1(5 * u) + ' ' + n1(5 * u) + ' ' + n1(4 * u), MET, 3 * u); });
    q_g(mid, 'transform="translate(' + PT(h1, hyk + 10 * u) + ') scale(' + n1(u * 100) / 100 + ')"', function () { var S0 = N('#5DBFAE', '#3B8E83'), S1 = N('#7AD3C3', '#4EA799'), S2 = N('#429E8E', '#2B6E67'); q_p(mid, 'M-14 14L-52 32L-46 58L-30 54L-32 122H32L30 54L46 58L52 32L14 14Z', SH, 'transform="translate(5 6)"'); q_k(mid, 'M0 0Q6 2 2 7L0 10L-30 22M0 10L30 22', MED, 2.4); q_p(mid, 'M-13 13C-26 18 -40 22 -49 30C-54 38 -52 50 -49 57C-43 60 -36 58 -30 55C-31 78 -32 100 -33 121C-12 125 12 125 33 121C32 100 31 78 30 55C36 58 43 60 49 57C52 50 54 38 49 30C40 22 26 18 13 13L0 38Z', S0); q_p(mid, 'M-30 55C-28 48 -28 42 -31 36C-24 46 -26 90 -25 123L-33 121C-32 100 -31 78 -30 55ZM30 55C28 48 28 42 31 36C20 50 24 90 19 123.6L33 121C32 100 31 78 30 55Z', S2, 'opacity="0.6"'); q_p(mid, 'M-12 40C-15 70 -14 100 -17 123.4L-9 124C-8 100 -10 70 -12 40Z', S1, 'opacity="0.7"'); q_p(mid, 'M-49 30C-44 26 -38 23.6 -32 21C-38 30 -42 40 -44 59L-49 57C-52 50 -54 38 -49 30Z', S1, 'opacity="0.6"'); q_p(mid, 'M-8.6 15.4L0 32L8.6 15.4Q0 19 -8.6 15.4Z', S2); q_k(mid, 'M-13 13L0 38L13 13', S1, 4); q_k(mid, 'M-10.6 13.4L0 34.6L10.6 13.4', S2, 1); q_k(mid, 'M-49 53Q-40 56 -31 51M49 53Q40 56 31 51M-32 117Q0 121 32 117', S2, 1.2); q_p(mid, 'M7 56H25V74Q25 78 21 78H11Q7 78 7 74Z', S1); q_k(mid, 'M7 60H25', S2, 1.2); q_k(mid, 'M7 56V74Q7 78 11 78H21Q25 78 25 74V56', S2, 1.2); q_k(mid, 'M20 52V62', N('#4A74C8', '#3A5C9E'), 2.6); q_k(mid, 'M20 51V54', sw, 2.6);
      q_p(mid, circ(-17, 58, 3.6), PKD); q_p(mid, circ(-17, 57.4, 3), PK); q_k(mid, 'M-17 61V68', MEK, 1.2); q_p(mid, rrect(-24, 68, 14, 19, 2), SH, 'transform="translate(1.6 2)"'); q_p(mid, rrect(-24, 68, 14, 19, 2), N('#FFFFFF', '#D6CEE6')); q_p(mid, rect(-24, 70, 14, 3.4), PK); q_p(mid, rect(-22, 75, 5, 6), N('#B9D8EA', '#7C98C0')); q_k(mid, 'M-15 76.5H-12M-15 79.5H-12M-22 84H-12', MEK, 0.9); });
    q_g(mid, 'transform="translate(' + PT(h2, hyk + 9 * u) + ') scale(' + n1(u * 100) / 100 + ')"', function () { var T = N('#4C6FC0', '#3D5698'), TH = N('#86A4E6', '#6581C6'); [[SH, 5, 'transform="translate(4 5)"'], [T, 5.4, ''], [TH, 1.6, 'transform="translate(-1 -0.6)" opacity="0.8"']].forEach(function (q) { q_k(mid, 'M-13 60C-14 34 -10 6 1 4C13 3 17 40 16 74C15.6 86 13 92 11 97', q[0], q[1], q[2]); }); q_k(mid, 'M-13 58C-16 64 -24 70 -25 84C-25.6 94 -21 100 -17 103M-13 58C-10 64 -3 70 -2 84C-1.4 94 -6 100 -10 103', MEK, 3.4); q_k(mid, 'M-13 58C-16 64 -24 70 -25 84C-25.6 94 -21 100 -17 103M-13 58C-10 64 -3 70 -2 84C-1.4 94 -6 100 -10 103', MET, 2); q_p(mid, circ(-13, 59, 3.6), T); q_p(mid, rotEll(-16, 104, 3.8, 2.6, 40) + rotEll(-11, 104, 3.8, 2.6, -40), INK); q_p(mid, circ(11, 108, 11), SH); q_p(mid, rect(8.6, 94, 4.8, 8), MED); q_p(mid, circ(10, 106, 10.6), MEK); q_p(mid, circ(10, 105.4, 9.8), MET); q_p(mid, circ(10, 105.4, 7), N('#F8FAFE', '#C6C4DE')); q_k(mid, 'M4.6 102A6.4 6.4 0 0 1 10 99', '#FFFFFF', 1.4); });
    // ---- corridor: handrail, skirting, vinyl floor with way-finding lines
    var gaps = [[cx1 - 30, doors[0].x - 9 * u], [doors[0].x + doors[0].w + 9 * u, doors[1].x - 9 * u], [doors[1].x + doors[1].w + 9 * u, W + 50]]; gaps.forEach(function (g) { var a = g[0], w = g[1] - g[0], y = H * 0.622; q_p(mid, rect(a, y + 14 * u, w, 9 * u), SH); for (var b = a + 14 * u; b < g[1] - 6 * u; b += 74 * u) rct(mid, b, y + 4 * u, 7 * u, 12 * u, MEK, 1 * u); rct(mid, a, y, w, 13 * u, WOD, 4 * u); rct(mid, a, y, w, 10 * u, WO, 4 * u); q_k(mid, seg(a + 3 * u, y + 2.4 * u, g[1] - 3 * u, y + 2.4 * u), WOL, 1.8 * u); rct(mid, a, fy - 15 * u, w, 16 * u, N('#C98DA0', '#251B40')); rct(mid, a, fy - 15 * u, w, 3 * u, N('#E3AFBD', '#4A3C6C')); });
    q_p(mid, rect(cx1 - 40, fy, W - cx1 + 90, H - fy + 50), floorG(mid)); q_k(mid, seg(cx1 - 30, fy + 0.5, W + 40, fy + 0.5), N('#A9CBC5', '#1D1A3A'), 1.6 * u); q_k(mid, floorL(), N('#B2D3CD', '#413E70'), 1.2 * u); [[0.075, 0.115, PK], [0.14, 0.18, YE]].forEach(function (q) { q_p(mid, rect(cx1 - 30, fy + (H - fy) * q[0], W - cx1 + 80, (H - fy) * (q[1] - q[0])), q[2], 'opacity="0.8"'); });
    doors.forEach(function (d) { q_p(mid, poly([[d.x, fy + 1], [d.x + d.w, fy + 1], [d.x + d.w + 14 * u, H * 0.95], [d.x - 14 * u, H * 0.95]]), q_lin(mid, 0, fy, 0, H * 0.95, [[0, d.open ? N('#FFFFFF', '#FFD690') : N('#9CD0EC', '#7F95D0'), N(0.42, d.open ? 0.5 : 0.16)], [1, d.open ? N('#FFFFFF', '#FFD690') : N('#9CD0EC', '#7F95D0'), 0]])); });
    q_p(mid, rect(cx1 - 2, ctop + 4 * u, 34 * u, H * 0.952 - ctop + 6 * u), q_lin(mid, cx1, 0, cx1 + 32 * u, 0, [[0, N('#783C5A', '#080418'), N(0.2, 0.46)], [1, N('#6B3A62', '#070414'), 0]]));
    // gel dispenser by the door
    var gx = W * 0.843, gy = H * 0.455; sh(mid, rrect(gx - 13 * u, gy, 26 * u, 42 * u, 4 * u), 3, 4); rct(mid, gx - 13 * u, gy, 26 * u, 42 * u, MED, 5 * u); rct(mid, gx - 13 * u, gy, 25 * u, 40 * u, N('#FFFFFF', '#C6C2DA'), 5 * u); rct(mid, gx - 6 * u, gy + 7 * u, 12 * u, 19 * u, N('#BFE6F2', '#7FA6CC'), 2 * u); rct(mid, gx - 6 * u, gy + 15 * u, 12 * u, 11 * u, N('#8FD0E8', '#5E88B8'), 2 * u); rct(mid, gx - 9 * u, gy + 31 * u, 18 * u, 6 * u, TE, 3 * u);
  }
  // ---- things that stand on the floor
  function ivStand(x, top, bot) { var L = near, s = u, bx = x + 13 * s, pump = top + (ph ? 104 : 142) * s; if (bot) { q_p(L, ell(x, bot + 3 * s, 34 * s, 5 * s), SH); q_k(L, 'M' + PT(x - 27 * s, bot - 3 * s) + 'L' + PT(x, bot - 13 * s) + 'L' + PT(x + 27 * s, bot - 3 * s) + 'M' + PT(x - 13 * s, bot + 1 * s) + 'L' + PT(x, bot - 13 * s) + 'L' + PT(x + 14 * s, bot + 1 * s), MEK, 4.6 * s); q_k(L, 'M' + PT(x - 27 * s, bot - 4 * s) + 'L' + PT(x, bot - 14 * s) + 'L' + PT(x + 27 * s, bot - 4 * s) + 'M' + PT(x - 13 * s, bot) + 'L' + PT(x, bot - 14 * s) + 'L' + PT(x + 14 * s, bot), MET, 2.4 * s); [[-27, -1], [27, -1], [-13, 3], [14, 3]].forEach(function (q) { q_p(L, circ(x + q[0] * s, bot + q[1] * s, 3.8 * s), INK); q_p(L, circ(x + q[0] * s, bot + q[1] * s, 1.4 * s), MED); }); }
    var b2 = bot ? bot - 12 * s : H; q_k(L, seg(x, top + 4 * s, x, b2), MEK, 4.8 * s); q_k(L, seg(x - 0.8 * s, top + 4 * s, x - 0.8 * s, b2), MET, 2.6 * s); q_p(L, rrect(x - 4.4 * s, top + 84 * s, 8.8 * s, 12 * s, 2 * s), MEK); q_k(L, 'M' + PT(x - 17 * s, top - 2 * s) + 'q' + PT(-3 * s, 7 * s) + ' ' + PT(4 * s, 7 * s) + 'H' + n1(x + 13 * s) + 'q' + PT(7 * s, 0) + ' ' + PT(4 * s, -7 * s), MED, 3 * s);
    // bag, drip chamber, line, pump
    var by = top + 9 * s; q_k(L, 'M' + PT(bx, top + 3 * s) + 'v' + n1(7 * s), MEK, 1.6 * s); var bg = 'M' + PT(bx - 7 * s, by) + 'H' + n1(bx + 7 * s) + 'Q' + PT(bx + 15 * s, by + 2 * s) + ' ' + PT(bx + 15 * s, by + 10 * s) + 'V' + n1(by + 40 * s) + 'Q' + PT(bx + 14 * s, by + 50 * s) + ' ' + PT(bx + 4 * s, by + 52 * s) + 'H' + n1(bx - 4 * s) + 'Q' + PT(bx - 14 * s, by + 50 * s) + ' ' + PT(bx - 15 * s, by + 40 * s) + 'V' + n1(by + 10 * s) + 'Q' + PT(bx - 15 * s, by + 2 * s) + ' ' + PT(bx - 7 * s, by) + 'Z'; q_p(L, bg, N('#F2FAFE', '#8FA6C8'), 'opacity="0.95"'); q_clip(L, bg, function () { q_p(L, rect(bx - 16 * s, by + 16 * s, 32 * s, 40 * s), N('#BFE4F5', '#6C95C4')); q_p(L, rect(bx - 16 * s, by + 16 * s, 32 * s, 1.6 * s), '#FFFFFF', 'opacity="0.8"'); q_p(L, rect(bx + 7 * s, by, 9 * s, 60 * s), N('#8FC6E2', '#4A6EA0'), 'opacity="0.35"'); }); q_k(L, bg, N('#9FC6DA', '#B9CBE6'), 1.2 * s); q_k(L, [0, 1, 2, 3, 4].map(function (i) { return seg(bx - 12 * s, by + (18 + i * 6) * s, bx - (i % 2 ? 9 : 7) * s, by + (18 + i * 6) * s); }).join(''), N('#5F8DB0', '#DCE6F6'), 1 * s); q_p(L, rrect(bx - 5 * s, by + 20 * s, 13 * s, 17 * s, 1.4 * s), N('#FFFFFF', '#D8DCEE')); q_p(L, rect(bx - 5 * s, by + 22 * s, 13 * s, 3 * s), BLD); q_k(L, seg(bx - 2.6 * s, by + 29 * s, bx + 5.6 * s, by + 29 * s) + seg(bx - 2.6 * s, by + 32.6 * s, bx + 3 * s, by + 32.6 * s), MEK, 1 * s); q_p(L, rect(bx - 2 * s, by + 51 * s, 4 * s, 6 * s), N('#7FB2CE', '#8FA6C8')); var cy = by + 56 * s; q_p(L, rrect(bx - 4 * s, cy, 8 * s, 19 * s, 2.6 * s), N('#F2FAFE', '#A3B6D6')); q_p(L, rrect(bx - 4 * s, cy + 11 * s, 8 * s, 8 * s, 2.6 * s), N('#A9D8EE', '#6C95C4')); q_k(L, rrect(bx - 4 * s, cy, 8 * s, 19 * s, 2.6 * s), N('#8DB8CE', '#C4D3EC'), 1 * s);
    var ln = 'M' + PT(bx, cy + 19 * s) + 'C' + PT(bx, pump - 14 * s) + ' ' + PT(x + 24 * s, pump - 16 * s) + ' ' + PT(x + 19 * s, pump + 2 * s), l2 = 'M' + PT(x + 19 * s, pump + 40 * s) + 'C' + PT(x + 20 * s, pump + 74 * s) + ' ' + PT(x + 40 * s, pump + 86 * s) + ' ' + PT(x + 34 * s, pump + 62 * s) + 'C' + PT(x + 28 * s, pump + 40 * s) + ' ' + PT(x + 6 * s, pump + 66 * s) + ' ' + PT(x + 3 * s, pump + 58 * s); [ln, l2].forEach(function (d) { q_k(L, d, N('#8DB8CE', '#7F96BE'), 2.6 * s); q_k(L, d, N('#E6F6FC', '#CFDDF2'), 1.2 * s); }); q_p(L, rrect(x - 12 * s, pump + 3 * s, 36 * s, 41 * s, 5 * s), MEK); q_p(L, rrect(x - 12 * s, pump, 36 * s, 40 * s, 5 * s), N('#F2F4FA', '#B9B6D2')); q_p(L, rrect(x - 8 * s, pump + 5 * s, 23 * s, 13 * s, 2 * s), INK); q_k(L, seg(x - 5 * s, pump + 9 * s, x + 4 * s, pump + 9 * s) + seg(x - 5 * s, pump + 13.4 * s, x + 9 * s, pump + 13.4 * s), '#7FF0C0', 1.8 * s); for (i = 0; i < 6; i++) q_p(L, circ(x + (-5 + (i % 3) * 7) * s, pump + (24 + Math.floor(i / 3) * 7) * s, 2.2 * s), [TE, MED, MED, MED, MED, PK][i]); return {drop: [bx, cy + 3 * s, cy + 11 * s], led: [x + 20 * s, pump + 9 * s]}; }
  var iv = ph ? ivStand(W * 0.085, H * 0.585, 0) : ivStand(W * 0.812, H * 0.365, fy + 15 * u);
  if (!ph) {
    // medicine cart
    (function () { var x = W * 0.612, w = 76 * u, y = fy + 12 * u, h = 142 * u, t = y - h; q_p(near, ell(x + w / 2, y + 1 * u, w * 0.6, 5 * u), SH); [[8], [w / u - 8]].forEach(function (q) { q_p(near, rect(x + q[0] * u - 2.6 * u, y - 12 * u, 5.2 * u, 7 * u), MEK); q_p(near, circ(x + q[0] * u, y - 3 * u, 5 * u), INK); q_p(near, circ(x + q[0] * u, y - 3 * u, 1.8 * u), MED); }); rct(near, x, t + 8 * u, w, h - 19 * u, N('#A48FDC', '#5B4A92'), 5 * u); rct(near, x, t + 8 * u, w - 7 * u, h - 21 * u, N('#C7B7F0', '#7867B2'), 5 * u); for (i = 0; i < 5; i++) { var dy = t + 17 * u + i * 21 * u, dh = (i === 4 ? 25 : 18) * u; rct(near, x + 6 * u, dy + 1.4 * u, w - 19 * u, dh, N('#A48FDC', '#5B4A92'), 2 * u); rct(near, x + 6 * u, dy, w - 19 * u, dh - 0.6 * u, N('#E4DBFA', '#9685CC'), 2 * u); rct(near, x + w * 0.24, dy + 4.4 * u, w * 0.36, 4 * u, MEK, 2 * u); rct(near, x + w * 0.24, dy + 3.6 * u, w * 0.36, 3 * u, sw, 1.5 * u); q_p(near, rect(x + 9 * u, dy + 3 * u, 6 * u, 8 * u), [PK, YE, TE, BLD, WO][i]); } rct(near, x - 5 * u, t + 2 * u, w + 10 * u, 8 * u, MED, 3 * u); rct(near, x - 5 * u, t, w + 10 * u, 7 * u, sw, 3 * u); q_k(near, 'M' + PT(x + w + 3 * u, t + 5 * u) + 'h' + n1(9 * u) + 'v' + n1(-8 * u), MED, 3 * u); q_k(near, 'M' + PT(x - 1 * u, t) + 'v' + n1(-9 * u) + 'h' + n1(w + 2 * u) + 'v' + n1(9 * u), MED, 1.8 * u);
      // on it: paper cups, a yellow sharps box with a red lid
      rct(near, x + 8 * u, t - 25 * u, 24 * u, 25 * u, N('#F5BE3C', '#C2903C'), 2 * u); rct(near, x + 8 * u, t - 25 * u, 18 * u, 25 * u, N('#FFD766', '#E2B052'), 2 * u); rct(near, x + 6 * u, t - 30 * u, 28 * u, 7 * u, N('#E0526A', '#A83E56'), 2 * u); rct(near, x + 13 * u, t - 32.6 * u, 14 * u, 3.4 * u, N('#B83C54', '#7E2C44'), 1 * u); rct(near, x + 11 * u, t - 17 * u, 12 * u, 9 * u, sw, 1 * u); for (i = 0; i < 3; i++) { var X = x + (43 + i * 11) * u; q_p(near, poly([[X - 5 * u, t - 9 * u], [X + 5 * u, t - 9 * u], [X + 3.6 * u, t], [X - 3.6 * u, t]]), N('#FFFFFF', '#CFC8E0')); q_p(near, poly([[X + 1 * u, t - 9 * u], [X + 5 * u, t - 9 * u], [X + 3.6 * u, t], [X + 0.8 * u, t]]), N('#DDD6E8', '#A198BE')); q_p(near, ell(X, t - 9 * u, 5 * u, 1.5 * u), N('#EFE9F5', '#8F86AE')); } })();
    // therapy dog asleep on its mat
    q_g(near, 'transform="translate(' + PT(W * 0.735, fy + (H - fy) * 0.66) + ') scale(' + n1(u * 118) / 100 + ')"', function () { var F = N('#EDB366', '#B98350'), FL = N('#F9D59A', '#D9A874'), FK = N('#CC8C44', '#8C5C3C'), V = TE; q_p(near, ell(0, 6, 88, 13), SH); q_p(near, ell(0, 3, 84, 11.5), PKD); q_p(near, ell(0, 0.6, 84, 10.6), PK); q_p(near, ell(0, -0.6, 72, 7.6), PKL); q_p(near, 'M-52 -14C-66 -18 -76 -8 -72 -1C-66 4 -52 3 -40 -2Z', FK); q_p(near, 'M-54 -15C-66 -17 -74 -8 -70 -3C-64 0 -54 -1 -44 -5Z', F); q_p(near, 'M-58 -2C-66 -22 -52 -37 -34 -38C-12 -41 14 -42 30 -33C40 -26 42 -10 38 -1Z', F); q_p(near, 'M-58 -2C-61 -10 -60 -17 -56 -22C-50 -10 -10 -7 38 -9L38 -1Z', FK, 'opacity="0.55"'); q_p(near, 'M-50 -28C-38 -38 -4 -40 22 -35C4 -34 -30 -31 -50 -28Z', FL, 'opacity="0.8"'); q_p(near, 'M-60 -3C-60 -22 -44 -30 -30 -22C-20 -14 -24 -5 -30 -2Z', F); q_k(near, 'M-44 -25C-28 -28 -20 -14 -28 -5', FK, 1.5); q_p(near, rrect(-40, -8, 30, 8.6, 4.3), FL); q_k(near, 'M-17 -4.6V0M-13.4 -4.4V-.6', FK, 1); q_p(near, 'M-13 -40.4C-6 -42 10 -42 20 -39C25 -26 25 -12 22 -3C10 -2 -6 -2 -14 -4C-10 -16 -10 -28 -13 -40.4Z', TD); q_p(near, 'M-13 -40.4C-6 -42 10 -42 20 -39C23 -30 24 -20 23.4 -13C10 -11 -4 -11 -11.4 -13C-10 -22 -10.6 -31 -13 -40.4Z', V); q_k(near, 'M-9 -38C-7 -30 -7 -20 -8.6 -14M17 -37C20 -29 21 -21 20 -14', TL, 1.2); q_p(near, rrect(-1, -32, 15, 12, 2.4), CRM); q_p(near, 'M3 -23.4C3 -26 10 -26 10 -23.4C10 -21 3 -21 3 -23.4Z' + circ(2.6, -27, 1.3) + circ(5.2, -28.8, 1.3) + circ(8, -28.8, 1.3) + circ(10.6, -27, 1.3), PKD);
      q_p(near, rrect(30, -9.6, 42, 9.8, 4.9), FK); q_p(near, rrect(28, -8.4, 40, 9, 4.5), FL); q_k(near, 'M62 -5V-.4M65.6 -4.8V-1', FK, 1); q_p(near, 'M30 -30C32 -44 50 -46 58 -36C64 -32 74 -28 78 -21C80 -14 74 -9.6 66 -9.4C54 -8 44 -8 38 -12C32 -16 29 -22 30 -30Z', F); q_p(near, 'M58 -28C66 -28 74 -26 78 -21C80 -14 74 -9.6 66 -9.4C60 -9 54 -9 50 -10C58 -14 60 -20 58 -28Z', FL); q_k(near, 'M76 -14.6C70 -12.4 64 -13 60 -15.6', FK, 1.4); q_p(near, 'M72.4 -25C76 -26.6 80.6 -24 80 -21C78.4 -18.4 73.6 -19.6 72.4 -25Z', '#3A2A34'); q_k(near, 'M52 -27.6Q56 -24.6 60 -27', '#3A2A34', 1.7); q_p(near, 'M40 -42C30 -42 24 -32 26 -20C27 -11 35 -8 39 -13C43 -20 40 -28 46 -36Z', FK); q_k(near, 'M37 -38C30 -33 29 -24 31 -17', F, 1.6); });
    // wheelchair, seen from its left side, facing left
    (function () { var bx = W * 0.918, by = fy + (H - fy) * 0.86; q_g(near, 'transform="translate(' + PT(bx, by) + ') scale(' + n1(u * 200) / 100 + ')"', function () { var C = N('#5E84C6', '#4B66A4'), CL = N('#94B2E6', '#7891CC'), SE = PK, SD = PKD; q_p(near, ell(-4, 1, 44, 4.6), SH); q_k(near, 'M20 -78L14 -36M-20 -36L-22 -14', N('#3F5F98', '#324878'), 3.4); q_p(near, 'M13 -77Q16 -80 19 -77L16 -40Q14 -36 10 -37Z', SD); q_k(near, 'M23 -80L17 -36L-22 -36L-27 -30L-32 -8', C, 3.6); q_k(near, 'M22 -80L16 -37L-21 -37', CL, 1.2); q_k(near, 'M23 -80L31 -81', C, 3.4); q_k(near, 'M25 -80.4L33 -81', INK, 4.6); q_p(near, 'M12 -77Q15 -80.6 19 -78L15.6 -42Q14 -37.4 10 -38.4Z', SE); q_p(near, 'M12 -77Q15 -80.6 16.6 -78.8L12.6 -39Q11 -38 10 -38.4Z', PKL, 'opacity="0.6"'); q_p(near, rrect(-23, -42, 37, 7.6, 3.4), SD); q_p(near, rrect(-23, -43, 37, 6.4, 3), SE); q_k(near, 'M14 -56H-14L-18 -50V-42', C, 3); q_p(near, rrect(-15, -60, 28, 5.6, 2.6), INK); q_p(near, 'M-40 -7L-26 -9L-25 -6L-39 -3.4Z', INK); q_k(near, 'M-20 -36L-19 -11', C, 3); q_p(near, circ(-19, -6.4, 6.4), INK); q_p(near, circ(-19, -6.4, 3.6), MED); q_p(near, circ(-19, -6.4, 1.5), INK); var sp = ''; for (i = 0; i < 12; i++) { var a = i * Math.PI / 6 + 0.2; sp += seg(5 + Math.cos(a) * 3, -24 + Math.sin(a) * 3, 5 + Math.cos(a + 0.18) * 21, -24 + Math.sin(a + 0.18) * 21); } q_k(near, sp, MED, 0.8); q_k(near, circ(5, -24, 22.4), INK, 3.6); q_k(near, circ(5, -24, 20.2), MED, 1.2); q_k(near, circ(5, -24, 17), MET, 1.5); q_p(near, circ(5, -24, 3.6), C); q_p(near, circ(5, -24, 1.6), MET); });
      // the balloon tied to its handle
      var ax = bx + 62 * u, ay = by - 163 * u, ex = bx - 2 * u, ey = H * 0.41; q_k(near, 'M' + PT(ax, ay) + 'C' + PT(ax + 4 * u, ay - 70 * u) + ' ' + PT(ex - 10 * u, ey + 110 * u) + ' ' + PT(ex, ey + 32 * u), N('#A8788C', '#C9B4D8'), 1.4 * u); q_p(near, poly([[ex - 4.4 * u, ey + 36 * u], [ex + 4.4 * u, ey + 36 * u], [ex, ey + 28 * u]]), PKD); q_p(near, poly(m1_heartPts(ex, ey, 1.95 * u, 110)), PKD); q_p(near, poly(m1_heartPts(ex - 2 * u, ey - 2 * u, 1.74 * u, 110)), PK); q_p(near, rotEll(ex - 16 * u, ey - 12 * u, 6.4 * u, 3.6 * u, -42), '#FFFFFF', 'opacity="0.25"'); q_p(near, circ(ex - 21 * u, ey - 2 * u, 2 * u), '#FFFFFF', 'opacity="0.2"'); })();
  }
  // ---- the station: rounded end, panels, wooden top, light under the ledge
  var cb0 = H * 0.952, rx = ph ? 0 : 64 * u, pl = cb0 - 17 * u;
q_p(near, rect(-10, pl - 2, cx1 + 10, H - pl + 20), floorG(near)); q_clip(near, rect(-10, pl - 2, cx1 + 10, H - pl + 20), function () { q_k(near, floorL(), N('#B2D3CD', '#413E70'), 1.2 * u); }); q_p(near, 'M' + PT(-10, pl - 2) + 'H' + n1(cx1) + 'V' + n1(cb0 + 10 * u) + 'H-10Z', SH);
  q_p(near, 'M' + PT(-10, pl - 2) + 'H' + n1(cx1 - 9 * u) + 'V' + n1(cb0) + 'H-10Z', N('#3C6F6C', '#173C40')); q_p(near, 'M' + PT(-10, pl - 2) + 'H' + n1(cx1 - 9 * u) + 'v' + n1(6 * u) + 'H-10Z', N('#2F5B5A', '#0F2D33'));
  q_p(near, 'M' + PT(-10, ctop) + 'H' + n1(cx1) + 'V' + n1(pl) + 'H-10Z', TE); if (!ph) q_p(near, rect(cx1 - rx, ctop, rx, pl - ctop), q_lin(near, cx1 - rx, 0, cx1, 0, [[0, TE], [0.35, mix(TE, TL, 0.4)], [0.6, TE], [1, TD]]));
  var pn = ph ? 3 : 5, pwid = (cx1 - rx + 4) / pn, gv = '', gl = '', gi = ''; for (i = 0; i < pn; i++) { var gx0 = -4 + i * pwid, gy0 = ctop + 18 * u; gv += rect(gx0 + pwid - 1.4 * u, ctop + 8 * u, 2.8 * u, pl - ctop - 8 * u); gl += rect(gx0 + pwid + 1.4 * u, ctop + 8 * u, 1.4 * u, pl - ctop - 8 * u); gi += rrect(gx0 + 11 * u, gy0, pwid - 22 * u, pl - gy0 - 11 * u, 5 * u); } q_p(near, gi, TL, 'transform="translate(0 ' + n1(1.6 * u) + ')"'); q_p(near, gi, TD); q_p(near, gi, N('#66C1AF', '#2D7F73'), 'transform="translate(' + n1(1.6 * u) + ' ' + n1(1.8 * u) + ')"'); q_p(near, gv, TD); q_p(near, gl, mix(TE, TL, 0.5));
  q_p(near, rect(-10, ctop + 8 * u, cx1 + 10, 60 * u), q_lin(near, 0, ctop + 8 * u, 0, ctop + 68 * u, [[0, N('#FFFFFF', '#FFE0A0'), N(0.3, 0.36)], [1, N('#FFFFFF', '#FFE0A0'), 0]])); q_p(near, rect(-10, pl - 40 * u, cx1 + 10, 40 * u), q_lin(near, 0, pl - 40 * u, 0, pl, [[0, TD, 0], [1, TD, 0.8]]));
  rct(near, -14, ctop - 5 * u, cx1 + 14 + 12 * u, 15 * u, WOD, 6 * u); rct(near, -14, ctop - 7 * u, cx1 + 14 + 12 * u, 13 * u, WO, 6 * u); rct(near, -14, ctop - 7 * u, cx1 + 14 + 11 * u, 5 * u, WOL, 2.5 * u); var wg = ''; for (x = 10; x < cx1 - 20; x += (60 + qr() * 90) * u) wg += 'M' + PT(x, ctop + (1 + qr() * 3) * u) + 'h' + n1((30 + qr() * 40) * u); q_k(near, wg, WOD, 1 * u, 'opacity="0.6"');
  // the sign: raised letters on a plate
  (function () { var ts = (ph ? 15 : 17) * (ph ? 1 : u), t1 = 'NURSES', t2 = 'STATION', w1 = m2_textW(t1, ts), w2 = m2_textW(t2, ts), gap = ts * 0.95, tw = w1 + w2 + gap, sw2 = tw + 44 * u + 26 * u, shh = 46 * u, cx = ph ? W / 2 : cx1 * 0.46, sx = cx - sw2 / 2, sy2 = ctop + 30 * u; sh(near, rrect(sx, sy2, sw2, shh, 9 * u), 3, 5); rct(near, sx, sy2, sw2, shh, CRD, 9 * u); rct(near, sx, sy2, sw2, shh - 3 * u, CRM, 9 * u); q_k(near, rrect(sx + 4 * u, sy2 + 4 * u, sw2 - 8 * u, shh - 11 * u, 6 * u), PK, 1.6 * u); var tx = sx + 48 * u, ty = sy2 + (shh - 3 * u - ts) / 2, d = m2_text(t1, tx, ty, ts, 0).d + seg(tx + w1 + ts * 0.24, ty - ts * 0.02, tx + w1 + ts * 0.2, ty + ts * 0.22) + m2_text(t2, tx + w1 + gap, ty, ts, 0).d; q_k(near, d, SH, ts * 0.2, 'transform="translate(1.2 1.8)"'); q_k(near, d, N('#2E8E7D', '#1F6A5F'), ts * 0.19); q_p(near, poly(m1_heartPts(sx + 28 * u, sy2 + shh / 2 - 2 * u, 0.62 * u, 60)), PKD); q_p(near, poly(m1_heartPts(sx + 27.4 * u, sy2 + shh / 2 - 2.8 * u, 0.54 * u, 60)), PK);
    // leaflets in a rack, a child's drawing taped up
    var lx = cx1 * 0.17, ly = ctop + 34 * u; if (!ph) { [[0, TE, '#FFFFFF'], [1, PK, '#FFFFFF'], [2, YE, '#FFFFFF']].forEach(function (q) { var a = lx + q[0] * 27 * u - 40 * u; rct(near, a, ly, 23 * u, 47.4 * u, N('#FFFFFF', '#CFC6DC'), 1 * u); q_p(near, rect(a, ly + 25 * u, 23 * u, 22.4 * u), N('#66C1AF', '#2D7F73'), 'opacity="0.42"'); rct(near, a, ly, 23 * u, 12 * u, q[0] === 0 ? BLD : q[1], 1 * u); q_k(near, seg(a + 4 * u, ly + 17 * u, a + 18 * u, ly + 17 * u) + seg(a + 4 * u, ly + 21 * u, a + 14 * u, ly + 21 * u), MEK, 1.2 * u); }); rct(near, lx - 44 * u, ly + 25 * u, 85 * u, 24 * u, N('rgba(255,255,255,0.6)', 'rgba(190,220,230,0.35)'), 3 * u); q_k(near, rrect(lx - 44 * u, ly + 25 * u, 85 * u, 24 * u, 3 * u), N('#FFFFFF', '#9CC8C4'), 1.3 * u); }
    var dx = cx1 * 0.8; if (!ph) q_g(near, 'transform="translate(' + PT(dx, ctop + 34 * u) + ') rotate(3.4) scale(' + n1(u * 100) / 100 + ')"', function () { q_p(near, rect(-27, 0, 54, 40), SH, 'transform="translate(2.4 3.4)"'); q_p(near, rect(-27, 0, 54, 40), N('#FFFFFF', '#D0C8DE')); q_k(near, 'M-23 33Q0 29 23 33', GR, 3); q_p(near, 'M-16 31V17L-6 9L4 17V30Z', N('#F7B0A0', '#B57A7C')); q_p(near, 'M-19 18L-6 7L7 18Z', N('#D0605E', '#944452')); q_p(near, rect(-9, 22, 6, 8.4), BLD); q_k(near, 'M14 30V22', WOD, 2.6); q_p(near, circ(14, 18, 6.4), GRL); q_p(near, circ(17, 7, 3.6), YE); q_p(near, rect(-9, -4, 18, 8), N('#FFE7A8', '#C9B07C'), 'opacity="0.85"'); }); })();
  // a visitor's chair with a folded blanket, and a big plant, in front of the station
  function chair(x, y, s) { q_g(near, 'transform="translate(' + PT(x, y) + ') scale(' + n1(s * 100) / 100 + ')"', function () { var C = N('#F58CA5', '#BE6484'), CL = N('#FFB3C3', '#DB86A0'), CD = N('#D96C89', '#944963'); q_p(near, ell(2, 0, 58, 5), SH); q_p(near, 'M-41 -36L-46 0H-40L-32 -36ZM41 -36L46 0H40L32 -36Z', WOD); q_p(near, 'M-41 -36L-46 0H-43L-36 -36ZM34 -36L41 0H43L38 -36Z', WO); q_p(near, 'M-38 -52L-41 -110Q-41 -120 -30 -120H30Q41 -120 41 -110L38 -52Z', CD); q_p(near, 'M-36 -52L-38.6 -109Q-38 -117.4 -29 -117.4H28Q36 -117.4 37 -109L35 -52Z', C); q_p(near, 'M-34 -106Q-34 -113.6 -27 -113.6H22Q-10 -108 -28 -78Q-32 -88 -34 -106Z', CL, 'opacity="0.3"'); q_k(near, 'M-36 -84Q0 -78 36 -84', CD, 1.3); q_p(near, 'M-47 -50Q-48 -58 -40 -58H40Q48 -58 47 -50L45 -39Q44 -34 38 -34H-38Q-44 -34 -45 -39Z', CD); q_p(near, 'M-47 -51Q-47 -58 -40 -58H40Q47 -58 47 -51Q46 -45 39 -45H-39Q-46 -45 -47 -51Z', CL); q_p(near, 'M-53 -74Q-53 -79 -48 -79H-41Q-37 -79 -37 -74V-70H-41L-42 -40H-48L-49 -70H-53ZM53 -74Q53 -79 48 -79H41Q37 -79 37 -74V-70H41L42 -40H48L49 -70H53Z', WOD); q_p(near, 'M-53 -75Q-53 -79 -48 -79H-41Q-37 -79 -37 -75V-73H-53ZM53 -75Q53 -79 48 -79H41Q37 -79 37 -75V-73H53ZM-48 -72H-45.4L-45 -41H-47ZM44 -72H46.6L45 -41H43.4Z', WOL); q_p(near, rrect(-26, -68, 50, 11, 5), N('#8FA9DE', '#56709F')); q_p(near, rrect(-25, -78, 48, 11, 5), N('#B9CCF2', '#7C96C6')); q_k(near, 'M-14 -77.4V-67.6M-9 -77.4V-67.6M-14 -67.4V-57.6M-9 -67.4V-57.6', '#FFFFFF', 2, 'opacity="0.75"'); }); }
  function floorPlant(x, y, s) { q_p(near, ell(x + 4 * s, y, 42 * s, 6 * s), SH); [[-104, 118, 15], [-78, 126, 16], [-128, 104, 14], [-54, 108, 15], [-150, 84, 13], [-30, 86, 13], [-92, 98, 15], [-66, 88, 13], [-116, 82, 13]].forEach(function (q, z) { var a = q[0] * Math.PI / 180, l = q[1] * s, bx = x, b = y - 46 * s, ex = bx + Math.cos(a) * l, ey = b + Math.sin(a) * l; q_p(near, leaf(bx, b, l, q[2] * s, q[0]), z % 3 === 0 ? GR : z % 3 === 1 ? N('#77BF82', '#4E907A') : GRL); q_k(near, seg(bx, b, lerp(bx, ex, 0.86), lerp(b, ey, 0.86)), N('#3F8F5E', '#2C6656'), 1.3 * s, 'opacity="0.7"'); }); q_p(near, poly([[x - 31 * s, y - 52 * s], [x + 31 * s, y - 52 * s], [x + 24 * s, y], [x - 24 * s, y]]), N('#F1E6DC', '#A296B8')); q_p(near, poly([[x + 8 * s, y - 52 * s], [x + 31 * s, y - 52 * s], [x + 24 * s, y], [x + 6 * s, y]]), N('#DCCBC2', '#847699')); q_p(near, rrect(x - 34 * s, y - 58 * s, 68 * s, 10 * s, 3 * s), N('#FFF8F1', '#BCB0CE')); q_k(near, seg(x - 28 * s, y - 24 * s, x + 28 * s, y - 24 * s), PK, 3 * s); }
  if (ph) { chair(W * 0.79, H * 0.978, 0.62); floorPlant(W * 0.075, H * 0.985, 0.6); } else { chair(cx1 * 0.8, H * 0.978, u * 0.92); floorPlant(W * 0.022, H * 0.985, u * 0.95); }
  // ---- on the counter
  var B = ctop - 6 * u; function foot(x, w) { q_p(near, ell(x, B + 1 * u, w, 3.2 * u), SH); } function slab(a, b) { q_p(near, poly([[a + 0.5 * u, B - 2 * u], [a + 2.5 * u, B + 3.6 * u], [b + 4 * u, B + 3.6 * u], [b + 7 * u, B - 2 * u]]), SH); }
  function at(x, s, fn) { q_g(near, 'transform="translate(' + PT(x, B) + ') scale(' + n1(s * 100) / 100 + ')"', fn); }
  function deskLamp(x) { slab(x - 24 * u, x + 24 * u); at(x, u, function () { var C = N('#3E7F86', '#2C5C68'), CL = N('#6FB0B4', '#4C8690'); q_p(near, 'M-24 0V-4Q-24 -8 -18 -8H18Q24 -8 24 -4V0Z', C); q_k(near, 'M-20 -6.6H18', CL, 1.6); q_k(near, 'M-4 -8L-14 -66L22 -112', C, 5); q_k(near, 'M-5 -9L-15 -66L21 -112', CL, 1.6); q_k(near, 'M2 -10L-9 -62', MED, 1.6); q_p(near, circ(-14, -66, 5), CL); q_p(near, circ(-14, -66, 2), C); q_p(near, 'M14 -112Q18 -124 30 -120L58 -92Q46 -72 22 -76Z', PKD); q_p(near, 'M14 -112Q18 -124 26 -121L40 -84Q30 -75 22 -76Z', PK); q_p(near, 'M22 -76Q46 -72 58 -92Q60 -86 52 -78Q38 -66 25 -72Z', N('#FFF4D0', '#FFEBB4')); }); if (dk) { q_glow(near, x + 42 * u, B - 78 * u, 130 * u, '#FFCB80', 0.42); q_glow(near, x + 66 * u, B, 150 * u, '#FFD594', 0.6, 0.16); } }
  function mug(x) { foot(x + 3 * u, 25 * u); at(x, u, function () { q_k(near, 'M19 -36C38 -40 38 -12 18 -12', PKD, 7); q_k(near, 'M19 -37C36 -40 36 -14 18 -13', PK, 4.6); q_p(near, 'M-21 -46H21L19 -5Q18 0 12 0H-12Q-18 0 -19 -5Z', PK); q_p(near, 'M8 -46H21L19 -5Q18 0 12 0H4Q10 -10 8 -46Z', PKD, 'opacity="0.7"'); q_p(near, 'M-16 -40L-14 -8', PKL); q_k(near, 'M-15.4 -38L-13.6 -9', PKL, 2.6, 'opacity="0.4"'); q_p(near, ell(0, -46, 21, 4.6), PKL); q_p(near, ell(0, -45.4, 17.6, 3.2), N('#7A4A3A', '#50303A')); q_p(near, 'M-20.1 -30H20.1L19.8 -24H-19.8ZM-19.7 -21H19.7L19.6 -18.6H-19.6Z', '#FFFFFF', 'opacity="0.85"'); }); }
  function gel(x) { foot(x, 17 * u); at(x, u, function () { q_p(near, 'M-14 -4Q-14 0 -10 0H10Q14 0 14 -4V-34Q14 -42 6 -43H-6Q-14 -42 -14 -34Z', N('#D6F1F8', '#87A9CC')); q_p(near, 'M-14 -4Q-14 0 -10 0H10Q14 0 14 -4V-30H-14Z', N('#A3DDEE', '#5F8CBC')); q_p(near, circ(-6, -20, 1.4) + circ(5, -12, 1.1) + circ(8, -24, 1), '#FFFFFF', 'opacity="0.8"'); q_p(near, rrect(-10, -27, 20, 18, 2), N('#FFFFFF', '#D6D8EA')); q_p(near, 'M0 -25C3 -20 4.6 -18 4.6 -15.6A4.6 4.6 0 0 1 -4.6 -15.6C-4.6 -18 -3 -20 0 -25Z', TE); q_p(near, rect(-5, -49, 10, 7), sw); q_p(near, rect(-1.6, -56, 3.2, 8), MED); q_p(near, 'M-5 -60H8Q15 -60 16 -54V-51H12V-54H-5Z', sw); q_k(near, 'M-11 -36V-8', '#FFFFFF', 1.5, 'opacity="0.3"'); }); }
  function gloves(x) { slab(x - 29 * u, x + 29 * u); at(x, u, function () { var g = N('#7FB4EC', '#5C86C2'), gd = N('#5C92D2', '#44689E'); q_p(near, 'M-12 -32C-20 -44 -22 -56 -18 -58C-14 -60 -11 -50 -8 -44C-10 -56 -9 -66 -5 -66C-1 -66 -1 -54 0 -46C1 -56 4 -64 7 -63C11 -62 8 -52 7 -44C10 -50 15 -56 17 -53C20 -49 14 -40 11 -32Z', g); q_p(near, 'M0 -46C1 -56 4 -64 7 -63C11 -62 8 -52 7 -44C10 -50 15 -56 17 -53C20 -49 14 -40 11 -32H2Z', gd, 'opacity="0.5"'); q_p(near, rrect(-29, -33, 58, 33, 2), N('#FFFFFF', '#CFC8E0')); q_p(near, rect(17, -33, 12, 33), N('#E6E0EE', '#A79EC2')); q_p(near, ell(-4, -32.6, 17, 2.6), gd); q_p(near, rect(-29, -13, 58, 7), g); q_p(near, 'M-22 -26H-14V-18H-22Z', g); q_k(near, 'M-10 -24H8M-10 -19.6H2', MED, 1.6); }); }
  function vase(x) { foot(x, 18 * u); at(x, u, function () { var F = [[-24, -78, 0], [-9, -92, 1], [8, -84, 2], [24, -72, 0], [15, -98, 1]], st2 = '', lv = ''; F.forEach(function (f) { st2 += 'M0 -8Q' + PT(f[0] * 0.2, -46) + ' ' + PT(f[0], f[1] + 6); }); lv += leaf(-6, -46, 26, 5, -140) + leaf(5, -48, 28, 5, -36) + leaf(-2, -52, 24, 4.6, -112) + leaf(10, -58, 18, 4, -14); q_k(near, st2, GR, 2); q_p(near, lv, GRL); F.forEach(function (f, z) { var a = f[0], b = f[1], p = '', i; if (f[2] === 1) { q_p(near, 'M' + PT(a - 7, b - 6) + 'Q' + PT(a - 9, b + 8) + ' ' + PT(a, b + 8) + 'Q' + PT(a + 9, b + 8) + ' ' + PT(a + 7, b - 6) + 'L' + PT(a + 3, b - 1) + 'L' + PT(a, b - 9) + 'L' + PT(a - 3, b - 1) + 'Z', PKD); q_p(near, 'M' + PT(a - 4, b + 6) + 'Q' + PT(a - 5, b - 4) + ' ' + PT(a, b - 9) + 'Q' + PT(a + 5, b - 4) + ' ' + PT(a + 4, b + 6) + 'Z', PK); } else { for (i = 0; i < 9; i++) p += rotEll(a + Math.cos(i * 0.698) * 6.4, b + Math.sin(i * 0.698) * 6.4, 4.8, 2.4, i * 40); q_p(near, p, f[2] ? N('#B79CF0', '#8E76C8') : N('#FFFFFF', '#DCD4EC')); q_p(near, circ(a, b, 3.4), YE); } }); q_p(near, 'M-11 -40H11Q9 -32 14 -20Q17 -4 10 0H-10Q-17 -4 -14 -20Q-9 -32 -11 -40Z', N('rgba(214,238,247,0.75)', 'rgba(140,170,210,0.55)')); q_p(near, 'M-13.6 -22H13.6Q17 -4 10 -1.4H-10Q-17 -4 -13.6 -22Z', N('rgba(150,212,232,0.7)', 'rgba(96,140,190,0.65)')); q_k(near, 'M-11 -40H11', '#FFFFFF', 1.8, 'opacity="0.9"'); q_k(near, 'M-10 -16Q-11 -8 -8 -4', '#FFFFFF', 1.8, 'opacity="0.7"'); }); }
  function binders(x) { slab(x - 36 * u, x + 29 * u); at(x, u, function () { [[-36, 15, 58, BLD, BL], [-20, 13, 54, PKD, PK], [-6, 15, 58, TD, TE], [10, 12, 50, N('#8D79CC', '#5F4F96'), N('#B3A0EA', '#7E6CBA')]].forEach(function (b) { q_p(near, rrect(b[0], -b[2], b[1], b[2], 1.6), b[3]); q_p(near, rrect(b[0], -b[2], b[1] - 3.4, b[2], 1.6), b[4]); q_p(near, rrect(b[0] + 2, -b[2] + 8, b[1] - 7.4, 16, 1), CRM); q_k(near, seg(b[0] + 4, -b[2] + 12, b[0] + b[1] - 7.4, -b[2] + 12) + seg(b[0] + 4, -b[2] + 16, b[0] + b[1] - 8.4, -b[2] + 16), MEK, 1); q_p(near, circ(b[0] + b[1] / 2 - 1.6, -10, 2.6), CRM); q_p(near, circ(b[0] + b[1] / 2 - 1.6, -10, 1.3), b[3]); }); q_p(near, 'M22 0L34 -48L38 -47L28 0Z', WOD); q_p(near, 'M24 0L36 -47.6L38 -47L29 0Z', WO); }); }
  // finger clip that reads the oxygen, and a thermometer
  function oxi(x) { foot(x, 21 * u); at(x, u, function () { q_p(near, 'M-19 -9Q-19 -13 -14 -13H12Q20 -13 20 -7H-19Z', N('#5F93DC', '#4569A8')); q_p(near, 'M-19 -5H20Q20 0 13 0H-14Q-19 0 -19 -4Z', N('#4677C0', '#35538C')); q_p(near, rrect(-10, -15.4, 20, 7, 2), INK); q_k(near, 'M-7 -12H-3L-1.6 -14L0.4 -10L2 -12H7', '#FF8FA8', 1.1); q_k(near, 'M-19 -6H20', INK, 1.4); }); }
  function bp(x) { foot(x, 34 * u); at(x, u, function () { var C = N('#4A74BE', '#38568E'), CL = N('#7FA3DE', '#5877B4'); q_p(near, rrect(-32, -13, 46, 13, 5), C); q_p(near, rrect(-32, -20, 44, 12, 5), CL); q_k(near, 'M-27 -14.4H8', C, 1.4); q_p(near, rect(-6, -20, 9, 12), N('#A9C2EC', '#7C97CC')); q_k(near, 'M10 -12C19 -15 13 -34 24 -39', INK, 2.6); q_k(near, 'M12 -5C20 -2 28 -3 35 -6', INK, 2.6); q_p(near, 'M17 0V-3Q17 -5 20 -5H32Q35 -5 35 -3V0Z', MEK); q_k(near, 'M26 -4V-36', MEK, 4); q_k(near, 'M25.4 -4V-36', MET, 1.6); q_p(near, rotEll(46, -7, 9.6, 6, -8), INK); q_p(near, rotEll(44.6, -8.8, 5, 2, -8), N('#77709A', '#5D5486')); q_p(near, rect(34.6, -8.6, 4, 4.6), MET); q_p(near, circ(26, -48, 14), MEK); q_p(near, circ(26, -48.6, 13), MET); q_p(near, circ(26, -48.6, 10.6), N('#FFFFFF', '#E0DAEC')); var t = ''; for (var i = 0; i < 11; i++) { var a = (-225 + i * 27) * Math.PI / 180; t += seg(26 + Math.cos(a) * 8, -48.6 + Math.sin(a) * 8, 26 + Math.cos(a) * 9.8, -48.6 + Math.sin(a) * 9.8); } q_k(near, t, INK, 0.9); q_k(near, 'M26 -48.6L20.6 -53', PKD, 1.6); q_p(near, circ(26, -48.6, 1.6), INK); }); }
  // patient monitor: heart trace, oxygen wave, breathing, with everyday adult values
  var ms = ph ? 1 * u : u, mw = (ph ? 176 : 190) * ms, mh = (ph ? 128 : 134) * ms, mx = ph ? W * 0.535 - mw / 2 : W * 0.468 - mw / 2, my = B - mh - 16 * ms, sc = [mx + 11 * ms, my + 12 * ms, mw - 22 * ms, mh - 34 * ms]; (function () { slab(mx + mw * 0.24, mx + mw * 0.76); q_p(near, 'M' + PT(mx + mw * 0.3, my + 4 * ms) + 'V' + n1(my - 7 * ms) + 'Q' + PT(mx + mw * 0.3, my - 13 * ms) + ' ' + PT(mx + mw * 0.34, my - 13 * ms) + 'H' + n1(mx + mw * 0.66) + 'Q' + PT(mx + mw * 0.7, my - 13 * ms) + ' ' + PT(mx + mw * 0.7, my - 7 * ms) + 'V' + n1(my + 4 * ms) + 'H' + n1(mx + mw * 0.65) + 'V' + n1(my - 5 * ms) + 'H' + n1(mx + mw * 0.35) + 'V' + n1(my + 4 * ms) + 'Z', MED); rct(near, mx + mw * 0.36, B - 20 * ms, mw * 0.28, 16 * ms, MEK); rct(near, mx + mw * 0.24, B - 7 * ms, mw * 0.52, 7 * ms, MED, 3 * ms); sh(near, rrect(mx, my, mw, mh, 10 * ms), 5, 4); rct(near, mx, my, mw, mh, MED, 10 * ms); rct(near, mx, my, mw, mh - 4 * ms, N('#FBFBFE', '#C9C4DC'), 10 * ms); rct(near, sc[0] - 4 * ms, sc[1] - 4 * ms, sc[2] + 8 * ms, sc[3] + 8 * ms, N('#C9CDDD', '#8782A8'), 5 * ms); rct(near, sc[0], sc[1], sc[2], sc[3], N('#17303A', '#0C1B26'), 3 * ms); var by = my + mh - 12 * ms; q_p(near, circ(mx + mw - 18 * ms, by, 6.4 * ms), MEK); q_p(near, circ(mx + mw - 18 * ms, by - 1 * ms, 5.8 * ms), MET); for (i = 0; i < 4; i++) rct(near, mx + (16 + i * 17) * ms, by - 4 * ms, 12 * ms, 6.4 * ms, i === 0 ? PK : MED, 2 * ms); q_p(near, circ(mx + mw - 34 * ms, by - 0.6 * ms, 2.2 * ms), '#5FE0A0');
    var nx = sc[0] + sc[2] * 0.85, C = ['#6FF0A8', '#6FD8F4', '#FFD66E'], hh = sc[3] / 3; ['72', '98', '16'].forEach(function (s, i) { q_k(near, nursing_num(s, nx, sc[1] + hh * i + hh * 0.26, hh * 0.52), C[i], (i ? 1.8 : 2.1) * ms); }); q_k(near, seg(sc[0] + sc[2] * 0.7, sc[1] + 4 * ms, sc[0] + sc[2] * 0.7, sc[1] + sc[3] - 4 * ms) + seg(sc[0] + 5 * ms, sc[1] + hh, sc[0] + sc[2] - 5 * ms, sc[1] + hh) + seg(sc[0] + 5 * ms, sc[1] + hh * 2, sc[0] + sc[2] - 5 * ms, sc[1] + hh * 2), N('#2C4C58', '#22404E'), 1 * ms); q_p(near, poly(m1_heartPts(sc[0] + sc[2] * 0.73, sc[1] + 9 * ms, 0.24 * ms, 16)), '#FF7F9C'); if (!ANIM) { var w0 = sc[2] * 0.64, x0 = sc[0] + 4 * ms, pr = w0 / 3, a = [], b = [], c = []; a = nursing_ecg(x0, w0, sc[1] + hh * 0.74, hh * 0.54, pr); for (x = 0; x <= w0; x += 2) { b.push([x0 + x, sc[1] + hh * 1.8 - nursing_pleth(x / pr) * hh * 0.55]); c.push([x0 + x, sc[1] + hh * 2.52 - Math.sin(x / w0 * 9.4) * hh * 0.24]); } [a, b, c].forEach(function (p, i) { q_k(near, pline(p), C[i], 1.7 * ms); }); } q_p(near, poly([[sc[0] + sc[2] * 0.5, sc[1]], [sc[0] + sc[2] * 0.66, sc[1]], [sc[0] + sc[2] * 0.36, sc[1] + sc[3]], [sc[0] + sc[2] * 0.2, sc[1] + sc[3]]]), '#FFFFFF', 'opacity="0.05"'); if (dk) q_glow(near, sc[0] + sc[2] / 2, sc[1] + sc[3] / 2, mw * 0.62, '#6FE0C8', 0.16); })();
  var mugX = ph ? W * 0.265 : W * 0.108; if (ph) { gel(W * 0.17); mug(mugX); vase(W * 0.82); oxi(W * 0.93); } else { deskLamp(W * 0.035); mug(mugX); gel(W * 0.152); gloves(W * 0.202); vase(W * 0.262); binders(W * 0.328); oxi(W * 0.374); bp(W * 0.556); }
  if (ANIM) { ANIM.scr = [sc[0] + 4 * ms, sc[1], sc[2] * 0.64, sc[3]]; ANIM.ms = ms; ANIM.mug = [mugX, B - 48 * u]; ANIM.lamps = lamps; ANIM.iv = iv; ANIM.clock = ck; ANIM.u = u; ANIM.ctop = ctop; ANIM.cx1 = cx1; ANIM.ink = INK; ANIM.pk = PKD; }
  return {sky: sky, far: far, mid: mid, near: near};
};
function m2_arc(cx, cy, rx, ry, a0, a1, n) { var o = []; n = n || 16; for (var i = 0; i <= n; i++) { var a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; o.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return o; }
// A tiny single-stroke font (cap height 10 units, y down)
var m2_FONT = (function () {
  var A = m2_arc;
  function cat() { var o = []; for (var i = 0; i < arguments.length; i++) o = o.concat(arguments[i]); return o; }
  return {
    'A': [7.4, [[0, 10], [3.6, 0], [7.2, 10]], [[1.3, 6.4], [5.9, 6.4]]],
    'B': [6.6, cat([[0, 10], [0, 0], [3.4, 0]], A(3.4, 2.4, 2.6, 2.4, -90, 90, 10), [[3.4, 4.8], [0, 4.8], [3.8, 4.8]], A(3.8, 7.4, 2.8, 2.6, -90, 90, 10), [[3.8, 10], [0, 10]])],
    'C': [7.2, A(4.6, 5, 4.4, 5, -40, -320, 22)],
    'D': [7.4, cat([[0, 0], [0, 10], [2.6, 10]], A(2.6, 5, 4.6, 5, 90, -90, 18), [[2.6, 0], [0, 0]])],
    'E': [6.2, [[5.8, 0], [0, 0], [0, 10], [5.8, 10]], [[0, 5], [4.6, 5]]],
    'F': [6, [[5.8, 0], [0, 0], [0, 10]], [[0, 5], [4.6, 5]]],
    'G': [7.6, cat(A(4.6, 5, 4.4, 5, -40, -355, 22), [[8.9, 5.6], [5.4, 5.6]])],
    'H': [7.4, [[0, 0], [0, 10]], [[7, 0], [7, 10]], [[0, 5], [7, 5]]],
    'I': [5, [[2.4, 0], [2.4, 10]], [[0.4, 0], [4.4, 0]], [[0.4, 10], [4.4, 10]]],
    'J': [6, cat([[5.6, 0], [5.6, 7]], A(3.2, 7, 2.4, 3, 0, 180, 10))],
    'K': [6.8, [[0, 0], [0, 10]], [[6.2, 0], [0, 6.2]], [[2.2, 4.2], [6.6, 10]]],
    'L': [5.8, [[0, 0], [0, 10], [5.6, 10]]],
    'M': [8.6, [[0, 10], [0, 0], [4.2, 6.4], [8.4, 0], [8.4, 10]]],
    'N': [7.4, [[0, 10], [0, 0], [7, 10], [7, 0]]],
    'O': [8.8, cat(A(4.4, 5, 4.4, 5, -90, 270, 28))],
    'P': [6.4, cat([[0, 10], [0, 0], [3.4, 0]], A(3.4, 2.7, 2.8, 2.7, -90, 90, 10), [[3.4, 5.4], [0, 5.4]])],
    'Q': [8.8, cat(A(4.4, 5, 4.4, 5, -90, 270, 28)), [[5.4, 7.2], [8.8, 10.6]]],
    'R': [6.8, cat([[0, 10], [0, 0], [3.4, 0]], A(3.4, 2.7, 2.8, 2.7, -90, 90, 10), [[3.4, 5.4], [0, 5.4]]), [[3, 5.4], [6.6, 10]]],
    'S': [6.4, cat(A(3.1, 2.6, 2.9, 2.6, -25, -270, 14), A(3.1, 7.5, 3.1, 2.5, -90, 155, 14))],
    'T': [7.4, [[0, 0], [7.2, 0]], [[3.6, 0], [3.6, 10]]],
    'U': [7.2, cat([[0, 0], [0, 6.6]], A(3.4, 6.6, 3.4, 3.4, 180, 0, 14), [[6.8, 6.6], [6.8, 0]])],
    'V': [7.4, [[0, 0], [3.6, 10], [7.2, 0]]],
    'W': [9.6, [[0, 0], [2.2, 10], [4.7, 2.6], [7.2, 10], [9.4, 0]]],
    'X': [7, [[0, 0], [6.8, 10]], [[6.8, 0], [0, 10]]],
    'Y': [7.2, [[0, 0], [3.6, 5.2], [7.2, 0]], [[3.6, 5.2], [3.6, 10]]],
    'Z': [7, [[0.2, 0], [6.8, 0], [0, 10], [6.8, 10]]],
    '1': [5.4, [[1, 2.2], [3.2, 0], [3.2, 10]], [[0.6, 10], [5.4, 10]]],
    '2': [6.4, cat(A(3.1, 3, 3, 3, -165, 25, 12), [[0, 10], [6.2, 10]])],
    '+': [7, [[3.5, 1.8], [3.5, 8.2]], [[0.3, 5], [6.7, 5]]],
    '=': [7, [[0.4, 3.6], [6.6, 3.6]], [[0.4, 6.6], [6.6, 6.6]]],
    ' ': [4]
  };
})();
// Text as stroke path data
function m2_text(str, x, y, s, jit, rnd, track) {
  var k = s / 10, cx = x, d = '', tr = track === undefined ? 2.4 : track;
  for (var i = 0; i < str.length; i++) {
    var g = m2_FONT[str[i]]; if (!g) continue;
    for (var j = 1; j < g.length; j++) { var st = g[j], pts = []; for (var q = 0; q < st.length; q++) { var jx = jit && rnd ? (rnd() - 0.5) * jit : 0, jy = jit && rnd ? (rnd() - 0.5) * jit : 0; pts.push([cx + st[q][0] * k + jx, y + st[q][1] * k + jy]); } d += pline(pts); }
    cx += (g[0] + tr) * k;
  }
  return {d: d, w: cx - x - tr * k};
}
function m2_textW(str, s, track) { var k = s / 10, w = 0, tr = track === undefined ? 2.4 : track; for (var i = 0; i < str.length; i++) { var g = m2_FONT[str[i]]; if (g) w += (g[0] + tr) * k; } return w - tr * k; }
// The same strokes as point lists (for engines that draw the text over time)
var UIC = {"balloons":{"L":["#2F6E9E","#1E4A73","rgba(255,255,255,0.84)","#1B2B3A","#566878","#B8483A","#B8483A","#C9692E","#FFFFFF"],"D":["#2A2556","#16132F","rgba(26,22,50,0.78)","#F3EEFA","#B5ABCB","#F2A25C","#F2A25C","#F7C27A","#1D1733"]}};
var PAL = {};
function hexA(c, a) { if (!/^#[0-9A-Fa-f]{6}$/.test(c)) return c; var n = parseInt(c.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
function buildScene(theme, mode, device) {
  var desk = device !== 'phone', W = desk ? 1280 : 390, H = desk ? 800 : 844, bw = desk ? W - 80 : W, bh = H, dk = mode === 'dark';
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var fn = SCENES[theme] || SCENES.balloons, s = fn(bw, bh, dk, SR(seed + (desk ? 7 : 13))), u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0);
  return {W: W, H: H, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: (-40) + ' ' + (-40) + ' ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf,
       ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'} :
       {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'}};
}


// engines_seed.js
var ENGINES = {};
// How many pixels one unit of the scene covers on this screen (the app says so before it makes an engine). The pictures an engine
// draws once and then moves about are made at least that fine: made coarser, they looked blurry on sharp and on big screens
var PXS = 2;
function setScale(s) { PXS = Math.max(1, Math.min(4, s || 2)); }
function hiK(k) { return Math.max(k || 1, PXS); }
function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  // animation engines

var m1_gc = null;
function m1_ctx() { return m1_gc || (m1_gc = document.createElement('canvas').getContext('2d')); }
function m1_rad(col, r) { var g = m1_ctx().createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); return g; }
function m1_glowAt(c, g, x, y, r, a) { if (a <= 0.003) return; c.save(); c.globalAlpha *= Math.min(1, a); c.translate(x, y); c.scale(r, r); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }
function nursing_even(p) { var o = [], x, k = 0; for (x = 0; x <= p[p.length - 1][0]; x++) { while (k < p.length - 2 && p[k + 1][0] < x) k++; o.push([x, lerp(p[k][1], p[k + 1][1], Math.max(0, Math.min(1, (x - p[k][0]) / ((p[k + 1][0] - p[k][0]) || 1))))]); } p.forEach(function (q) { var i = Math.round(q[0]); if (o[i] && Math.abs(q[1] - p[0][1]) > Math.abs(o[i][1] - p[0][1])) o[i][1] = q[1]; }); return o; }
ENGINES.nursing = function (A, v, dk) {
  var W = v.bw, H = v.bh, ph = !v.desk, u = A.u, S = A.scr, hh = S[3] / 3, T0 = -99, i, per = S[2] / 3, C = ['#6FF0A8', '#6FD8F4', '#FFD66E'], bal = [], lampOn = [], next = 1;
  var ecg = nursing_even(nursing_ecg(0, S[2], S[1] + hh * 0.74, hh * 0.54, per)), tr = [ecg, [], []]; for (i = 0; i <= S[2]; i++) { tr[1].push([i, S[1] + hh * 1.8 - nursing_pleth(i / per) * hh * 0.55]); tr[2].push([i, S[1] + hh * 2.52 - Math.sin(i / S[2] * 9.4) * hh * 0.24]); }
  var amber = m1_rad(dk ? 'rgba(255,196,96,0.75)' : 'rgba(255,196,96,0.7)', 1), green = m1_rad(dk ? 'rgba(110,235,170,0.8)' : 'rgba(80,205,145,0.7)', 1), scrG = m1_rad('rgba(120,255,200,0.5)', 1), bc = [['#FF8FA8', '#E56B88'], ['#FFD064', '#E8AC3A'], ['#7BD3C2', '#4FAE9C'], ['#B7A2F0', '#8F78D2'], ['#8CC4F0', '#5E9CD4']]; A.lamps.forEach(function (l, i) { lampOn.push(i ? 0 : 1); });
  return {
    step: function (dt, t, f) {
      next -= dt * f.s; if (next <= 0) { next = 5 + Math.random() * 6; i = Math.floor(Math.random() * lampOn.length); lampOn[i] = lampOn[i] ? 0 : 1; }
      bal.forEach(function (b) { if (t > b.t0) b.y -= b.v * dt; }); bal = bal.filter(function (b) { return b.y > -190 * u; });
    },
    draw: function (ca, cb, t, f) {
      var tt = t * f.s, T = t - T0, fin = m1_env(T, 0, 0.6, 5.2, 7), j;
      // clock
      var K = A.clock, d = new Date(), mn = d.getMinutes() + d.getSeconds() / 60, hr = d.getHours() % 12 + mn / 60; ca.lineCap = 'round'; ca.strokeStyle = A.ink; [[hr / 12, 0.48, 3], [mn / 60, 0.68, 2]].forEach(function (q) { var a = q[0] * 6.2832; ca.lineWidth = q[2] * u; ca.beginPath(); ca.moveTo(K[0], K[1]); ca.lineTo(K[0] + Math.sin(a) * K[2] * q[1], K[1] - Math.cos(a) * K[2] * q[1]); ca.stroke(); }); ca.fillStyle = A.pk; ca.beginPath(); ca.arc(K[0], K[1], 2.4 * u, 0, 7); ca.fill();
      // call lights over the doors: amber when a patient rings, green when all is well
      A.lamps.forEach(function (l, i) { var on = fin > 0 ? fin : lampOn[i] * (0.8 + 0.2 * Math.sin(tt * 2)); if (on <= 0.02) return; ca.globalAlpha = on; ca.fillStyle = fin > 0 ? '#5FD6A0' : '#FFC860'; ca.beginPath(); if (ca.roundRect) ca.roundRect(l[0] - 9 * u, l[1] - 5 * u, 18 * u, 10 * u, 4 * u); else ca.rect(l[0] - 9 * u, l[1] - 5 * u, 18 * u, 10 * u); ca.fill(); ca.globalAlpha = 1; m1_glowAt(ca, fin > 0 ? green : amber, l[0], l[1], 42 * u, on * 0.7); });
      // get-well balloons let go behind the desk: they pass in front of the wall and behind everything on the counter
      bal.forEach(function (b) { if (t < b.t0) return; var x = b.x + Math.sin(t * 1.3 + b.p) * 9 * u, y = b.y, r = b.r, c = b.c; ca.strokeStyle = dk ? 'rgba(230,214,240,0.7)' : 'rgba(150,100,120,0.6)'; ca.lineWidth = 1.3 * u; ca.beginPath(); ca.moveTo(x, y + r * 1.28); ca.bezierCurveTo(x + 9 * u * Math.sin(t * 2 + b.p), y + r * 1.9, x - 9 * u * Math.sin(t * 2 + b.p), y + r * 2.6, x + 3 * u, y + r * 3.4); ca.stroke(); ca.fillStyle = c[1]; ca.beginPath(); ca.moveTo(x - r * 0.13, y + r * 1.32); ca.lineTo(x + r * 0.13, y + r * 1.32); ca.lineTo(x, y + r * 1.1); ca.fill(); ca.beginPath(); ca.ellipse(x, y, r * 0.96, r * 1.18, 0, 0, 7); ca.fill(); ca.fillStyle = c[0]; ca.beginPath(); ca.ellipse(x - r * 0.1, y - r * 0.09, r * 0.82, r * 1.04, 0, 0, 7); ca.fill(); ca.fillStyle = 'rgba(255,255,255,0.22)'; ca.beginPath(); ca.ellipse(x - r * 0.42, y - r * 0.5, r * 0.13, r * 0.27, 0.5, 0, 7); ca.fill(); });
      // monitor: the traces are written from left to right, the old one fades ahead of the pen
      var head = (tt * S[2] / 4.2) % S[2], gap = 10 * u, k = Math.floor(head); cb.save(); cb.beginPath(); cb.rect(S[0] - 2, S[1], S[2] + 4, S[3]); cb.clip(); cb.lineJoin = cb.lineCap = 'round'; cb.lineWidth = 1.7 * A.ms; tr.forEach(function (p, i) { cb.strokeStyle = C[i]; cb.globalAlpha = 1; cb.beginPath(); for (j = 0; j <= Math.min(k, p.length - 1); j++) { if (j) cb.lineTo(S[0] + p[j][0], p[j][1]); else cb.moveTo(S[0] + p[j][0], p[j][1]); } cb.stroke(); cb.globalAlpha = 0.45; cb.beginPath(); var st = Math.ceil(head + gap); for (j = st; j < p.length; j++) { if (j > st) cb.lineTo(S[0] + p[j][0], p[j][1]); else cb.moveTo(S[0] + p[j][0], p[j][1]); } cb.stroke(); cb.globalAlpha = 1; var q = p[Math.min(k, p.length - 1)]; m1_glowAt(cb, scrG, S[0] + q[0], q[1], 7 * A.ms, 0.8); cb.fillStyle = '#FFFFFF'; cb.beginPath(); cb.arc(S[0] + q[0], q[1], 1.7 * A.ms, 0, 7); cb.fill(); }); cb.restore();
      // steam from the mug
      cb.lineCap = 'round'; for (i = 0; i < 3; i++) { var sx = A.mug[0] + (i - 1) * 9 * u, hg = 46 * u * (0.8 + 0.2 * i % 2), g = cb.createLinearGradient(0, A.mug[1], 0, A.mug[1] - hg); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.35, 'rgba(255,255,255,' + (dk ? 0.26 : 0.6) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); cb.strokeStyle = g; cb.lineWidth = 3.4 * u; cb.beginPath(); for (var h = 0; h <= hg; h += 4) { var xx = sx + Math.sin(h * 0.11 - tt * 1.5 + i * 2.1) * 4.6 * u * (0.3 + h / hg); if (h) cb.lineTo(xx, A.mug[1] - h); else cb.moveTo(xx, A.mug[1]); } cb.stroke(); }
      // a drop falls in the chamber of the drip; the pump's light blinks
      var D = A.iv.drop, q = (tt * 0.8) % 1, dy = q < 0.35 ? D[1] + q * 2 * u : D[1] + (D[2] - D[1]) * Math.pow((q - 0.35) / 0.35, 2); if (q < 0.7) { cb.fillStyle = dk ? '#E4F0FF' : '#5FA8CC'; cb.beginPath(); cb.arc(D[0], dy, (q < 0.35 ? 0.6 + q * 2 : 1.3) * u, 0, 7); cb.fill(); } if (Math.sin(tt * 2.6) > 0) { cb.fillStyle = '#5FE0A0'; cb.beginPath(); cb.arc(A.iv.led[0], A.iv.led[1], 1.8 * u, 0, 7); cb.fill(); }
    },
    finish: function (t) { T0 = t; bal = []; var n = ph ? 6 : 10; for (i = 0; i < n; i++) bal.push({x: ph ? W * (0.1 + 0.8 * ((i * 0.37 + 0.12) % 1)) : A.cx1 * (0.08 + 0.86 * ((i * 0.381 + 0.1) % 1)), y: A.ctop + (50 + (i * 37) % 60) * u, r: (24 + (i * 7) % 9) * u, v: (125 + (i * 31) % 60) * u, p: i * 1.7, t0: t + 0.1 + i * 0.26, c: bc[i % 5]}); }
  };
};

UIC.nursing = {L: ['#3B7A72', '#24524C', 'rgba(255,255,255,0.84)', '#163130', '#55706C', '#2E8C78', '#2E8C78', '#3FA08A', '#FFFFFF'], D: ['#1E2546', '#0E1226', 'rgba(18,22,44,0.78)', '#EEF2F8', '#A9B2C8', '#7DE0BE', '#7DE0BE', '#A6EED4', '#0E1E1C']};


// Mind Garden life
function setAnim(a) { ANIM = a; }
// buildScene at any size
// ---- founder themes: made by scripts/founder-scenes.js from pack-src/founder-scenes (don't edit by hand) ----
function buildSceneAt(theme, dk, bw, bh, desk) {
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var s = SCENES[theme](bw, bh, dk, SR(seed + (desk ? 7 : 13)));
  var u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0), sh = dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', ln = dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)';
  return {W: bw, H: bh, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: '-40 -40 ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf, ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'} :
      {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'}};
}
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, setScale: setScale, UIC: UIC};
})(),
(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function circ(x, y, r) { return 'M' + PT(x - r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + 2 * n1(r) + ' 0 a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + -2 * n1(r) + ' 0 '; }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + 2 * n1(rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + -2 * n1(rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function pline(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' '; }
function rect(x, y, w, h) { return 'M' + PT(x, y) + ' h' + n1(w) + ' v' + n1(h) + ' h' + n1(-w) + ' Z '; }
function rrect(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); return 'M' + PT(x + r, y) + ' h' + n1(w - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(r) + ' v' + n1(h - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(r) + ' h' + n1(-(w - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(-r) + ' v' + n1(-(h - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(-r) + ' Z '; }
function seg(x1, y1, x2, y2) { return 'M' + PT(x1, y1) + ' L' + PT(x2, y2) + ' '; }
function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) { var a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16); var r = Math.round(lerp(a >> 16, b >> 16, t)), g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t)), bl = Math.round(lerp(a & 255, b & 255, t)); return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1); }
// Even, jittered spread over an area
function spread(x0, y0, w, h, cw, ch, rnd, jit) { var nx = Math.max(1, Math.round(w / cw)), ny = Math.max(1, Math.round(h / ch)), gx = w / nx, gy = h / ny, out = []; for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var sh = (j % 2) ? gx * 0.25 : -gx * 0.25; out.push({x: x0 + (i + 0.5) * gx + sh * 0.6 + (rnd() - 0.5) * gx * jit, y: y0 + (j + 0.5) * gy + (rnd() - 0.5) * gy * jit, r: rnd(), q: rnd(), k: rnd(), i: i, j: j}); } return out; }
function below(pts, bottom) { return poly(pts.concat([[pts[pts.length - 1][0], bottom], [pts[0][0], bottom]])); }
function E() { return {d: '', c: 'none'}; }
function S() { return {d: '', c: 'none', w: 1}; }
// Fills a..h, then the extra fills i..p (drawn after h, before the strokes), then strokes s and t
function Lay(blur) { return {blur: blur, a: E(), b: E(), c: E(), d: E(), e: E(), f: E(), g: E(), h: E(), i: E(), j: E(), k: E(), l: E(), m: E(), n: E(), o: E(), p: E(), s: S(), t: S()}; }
function add(L, k, d, c) { L[k].d += d; if (c) L[k].c = c; }
var ANIM = null;
var SCENES = {};

// ---- quality kit (q_): drawing helpers for redrawn scenes. A layer's raw markup is drawn after its a..p, s and t slots, in the order it is added, with as many fills as needed ----
var q_base = 'q' + (typeof self !== 'undefined' ? (self.SBqn = (self.SBqn || 0) + 1).toString(36) : '') + 'z', q_num = 0;
function q_id() { return q_base + (++q_num); }
function q_p(L, d, c, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="' + c + '"' + (x ? ' ' + x : '') + '/>'; }
function q_k(L, d, c, w, x) { if (d) L.raw = (L.raw || '') + '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (x ? ' ' + x : '') + '/>'; }
// what a layer holds so far, as markup (its slots, then its raw markup), leaving it empty
function q_g(L, attrs, fn) { L.raw = (L.raw || '') + '<g ' + attrs + '>'; fn(); L.raw += '</g>'; }
function q_stops(st) { return st.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join(''); }
// a gradient in scene units: returns the fill to pass to q_p (or to add, for a slot of the same layer). stops: [[0, '#hex', opacity], ...]
function q_lin(L, x1, y1, x2, y2, st) { var i = q_id(); L.raw = (L.raw || '') + '<linearGradient id="' + i + '" gradientUnits="userSpaceOnUse" x1="' + n1(x1) + '" y1="' + n1(y1) + '" x2="' + n1(x2) + '" y2="' + n1(y2) + '">' + q_stops(st) + '</linearGradient>'; return 'url(#' + i + ')'; }
function q_rad(L, x, y, r, st, ky) { var i = q_id(); L.raw = (L.raw || '') + '<radialGradient id="' + i + '" gradientUnits="userSpaceOnUse" cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + n1(r) + '"' + (ky ? ' gradientTransform="translate(0 ' + n1(y * (1 - ky)) + ') scale(1 ' + ky + ')"' : '') + '>' + q_stops(st) + '</radialGradient>'; return 'url(#' + i + ')'; }
// a soft light with no edge (use it in place of a blurred disc). ky flattens it (light on the ground)
function q_glow(L, x, y, r, c, a, ky) { q_p(L, ell(x, y, r, r * (ky || 1)), q_rad(L, x, y, r, [[0, c, a], [0.18, c, a * 0.72], [0.4, c, a * 0.36], [0.68, c, a * 0.1], [1, c, 0]], ky)); }
// the sun or the moon in the sky's own background: a sharp disc (c: 'r,g,b', or '' for none) of radius r in a glow (g: 'r,g,b', a: how strong) that fades to nothing at R
function q_clip(L, d, fn) { var i = q_id(); L.raw = (L.raw || '') + '<clipPath id="' + i + '"><path d="' + d + '"/></clipPath>'; q_g(L, 'clip-path="url(#' + i + ')"', fn); }
// a smooth curve through points (closed or open), as path data
function m2_len(pts) { var L = [0]; for (var i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return L; }
// Points of an elliptical arc
function m2_arc(cx, cy, rx, ry, a0, a1, n) { var o = []; n = n || 16; for (var i = 0; i <= n; i++) { var a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; o.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return o; }
// A tiny single-stroke font (cap height 10 units, y down)
var m2_FONT = (function () {
  var A = m2_arc;
  function cat() { var o = []; for (var i = 0; i < arguments.length; i++) o = o.concat(arguments[i]); return o; }
  return {
    'A': [7.4, [[0, 10], [3.6, 0], [7.2, 10]], [[1.3, 6.4], [5.9, 6.4]]],
    'B': [6.6, cat([[0, 10], [0, 0], [3.4, 0]], A(3.4, 2.4, 2.6, 2.4, -90, 90, 10), [[3.4, 4.8], [0, 4.8], [3.8, 4.8]], A(3.8, 7.4, 2.8, 2.6, -90, 90, 10), [[3.8, 10], [0, 10]])],
    'C': [7.2, A(4.6, 5, 4.4, 5, -40, -320, 22)],
    'D': [7.4, cat([[0, 0], [0, 10], [2.6, 10]], A(2.6, 5, 4.6, 5, 90, -90, 18), [[2.6, 0], [0, 0]])],
    'E': [6.2, [[5.8, 0], [0, 0], [0, 10], [5.8, 10]], [[0, 5], [4.6, 5]]],
    'F': [6, [[5.8, 0], [0, 0], [0, 10]], [[0, 5], [4.6, 5]]],
    'G': [7.6, cat(A(4.6, 5, 4.4, 5, -40, -355, 22), [[8.9, 5.6], [5.4, 5.6]])],
    'H': [7.4, [[0, 0], [0, 10]], [[7, 0], [7, 10]], [[0, 5], [7, 5]]],
    'I': [5, [[2.4, 0], [2.4, 10]], [[0.4, 0], [4.4, 0]], [[0.4, 10], [4.4, 10]]],
    'J': [6, cat([[5.6, 0], [5.6, 7]], A(3.2, 7, 2.4, 3, 0, 180, 10))],
    'K': [6.8, [[0, 0], [0, 10]], [[6.2, 0], [0, 6.2]], [[2.2, 4.2], [6.6, 10]]],
    'L': [5.8, [[0, 0], [0, 10], [5.6, 10]]],
    'M': [8.6, [[0, 10], [0, 0], [4.2, 6.4], [8.4, 0], [8.4, 10]]],
    'N': [7.4, [[0, 10], [0, 0], [7, 10], [7, 0]]],
    'O': [8.8, cat(A(4.4, 5, 4.4, 5, -90, 270, 28))],
    'P': [6.4, cat([[0, 10], [0, 0], [3.4, 0]], A(3.4, 2.7, 2.8, 2.7, -90, 90, 10), [[3.4, 5.4], [0, 5.4]])],
    'Q': [8.8, cat(A(4.4, 5, 4.4, 5, -90, 270, 28)), [[5.4, 7.2], [8.8, 10.6]]],
    'R': [6.8, cat([[0, 10], [0, 0], [3.4, 0]], A(3.4, 2.7, 2.8, 2.7, -90, 90, 10), [[3.4, 5.4], [0, 5.4]]), [[3, 5.4], [6.6, 10]]],
    'S': [6.4, cat(A(3.1, 2.6, 2.9, 2.6, -25, -270, 14), A(3.1, 7.5, 3.1, 2.5, -90, 155, 14))],
    'T': [7.4, [[0, 0], [7.2, 0]], [[3.6, 0], [3.6, 10]]],
    'U': [7.2, cat([[0, 0], [0, 6.6]], A(3.4, 6.6, 3.4, 3.4, 180, 0, 14), [[6.8, 6.6], [6.8, 0]])],
    'V': [7.4, [[0, 0], [3.6, 10], [7.2, 0]]],
    'W': [9.6, [[0, 0], [2.2, 10], [4.7, 2.6], [7.2, 10], [9.4, 0]]],
    'X': [7, [[0, 0], [6.8, 10]], [[6.8, 0], [0, 10]]],
    'Y': [7.2, [[0, 0], [3.6, 5.2], [7.2, 0]], [[3.6, 5.2], [3.6, 10]]],
    'Z': [7, [[0.2, 0], [6.8, 0], [0, 10], [6.8, 10]]],
    '1': [5.4, [[1, 2.2], [3.2, 0], [3.2, 10]], [[0.6, 10], [5.4, 10]]],
    '2': [6.4, cat(A(3.1, 3, 3, 3, -165, 25, 12), [[0, 10], [6.2, 10]])],
    '+': [7, [[3.5, 1.8], [3.5, 8.2]], [[0.3, 5], [6.7, 5]]],
    '=': [7, [[0.4, 3.6], [6.6, 3.6]], [[0.4, 6.6], [6.6, 6.6]]],
    ' ': [4]
  };
})();
// Text as stroke path data
function m2_text(str, x, y, s, jit, rnd, track) {
  var k = s / 10, cx = x, d = '', tr = track === undefined ? 2.4 : track;
  for (var i = 0; i < str.length; i++) {
    var g = m2_FONT[str[i]]; if (!g) continue;
    for (var j = 1; j < g.length; j++) { var st = g[j], pts = []; for (var q = 0; q < st.length; q++) { var jx = jit && rnd ? (rnd() - 0.5) * jit : 0, jy = jit && rnd ? (rnd() - 0.5) * jit : 0; pts.push([cx + st[q][0] * k + jx, y + st[q][1] * k + jy]); } d += pline(pts); }
    cx += (g[0] + tr) * k;
  }
  return {d: d, w: cx - x - tr * k};
}
function m2_textW(str, s, track) { var k = s / 10, w = 0, tr = track === undefined ? 2.4 : track; for (var i = 0; i < str.length; i++) { var g = m2_FONT[str[i]]; if (g) w += (g[0] + tr) * k; } return w - tr * k; }
// The same strokes as point lists (for engines that draw the text over time)
function m2_glyph(ch, x, y, s) {
  function P(px, py) { return PT(x + px * s, y + py * s); }
  if (ch === '{') return 'M' + P(0.22, -0.5) + ' Q' + P(0.04, -0.5) + ' ' + P(0.04, -0.32) + ' L' + P(0.04, -0.14) + ' Q' + P(0.04, 0) + ' ' + P(-0.14, 0) + ' Q' + P(0.04, 0) + ' ' + P(0.04, 0.14) + ' L' + P(0.04, 0.32) + ' Q' + P(0.04, 0.5) + ' ' + P(0.22, 0.5) + ' ';
  if (ch === '}') return 'M' + P(-0.22, -0.5) + ' Q' + P(-0.04, -0.5) + ' ' + P(-0.04, -0.32) + ' L' + P(-0.04, -0.14) + ' Q' + P(-0.04, 0) + ' ' + P(0.14, 0) + ' Q' + P(-0.04, 0) + ' ' + P(-0.04, 0.14) + ' L' + P(-0.04, 0.32) + ' Q' + P(-0.04, 0.5) + ' ' + P(-0.22, 0.5) + ' ';
  if (ch === '<') return 'M' + P(0.2, -0.34) + ' L' + P(-0.2, 0) + ' L' + P(0.2, 0.34) + ' ';
  if (ch === '>') return 'M' + P(-0.2, -0.34) + ' L' + P(0.2, 0) + ' L' + P(-0.2, 0.34) + ' ';
  if (ch === '/') return 'M' + P(0.14, -0.44) + ' L' + P(-0.14, 0.44) + ' ';
  if (ch === '</>') return m2_glyph('<', x - s * 0.42, y, s) + m2_glyph('/', x, y, s) + m2_glyph('>', x + s * 0.42, y, s);
  if (ch === '{}') return m2_glyph('{', x - s * 0.2, y, s) + m2_glyph('}', x + s * 0.2, y, s);
  return '';
}

// Kawaii face parts as path data

// 1. Code Night
// the program on the little display: [indent, [[length, colour], ...], brace at the end of the line]
var compsci_CODE = [[0, [[3, 0], [7, 1], [2, 4]], '{'], [2, [[3, 3], [5, 1], [4, 2]]], [2, [[2, 0], [6, 1], [2, 4]], '{'], [4, [[5, 1], [4, 2]]], [4, [[6, 3], [3, 2]]], [2, [], '}'], [2, [[6, 0], [4, 1]]], [0, [], '}']];
// draws it, n characters in, on a screen at x, y, w wide: box(x, y, w, h, colour), brace(sign, x, y, size)
function compsci_type(x, y, w, h, n, box, brace) { var cw = w / 22, lh = h / 9.2, C = ['#FF8FC0', '#7FE3F0', '#FFD66E', '#B9A2FF', '#8D93C4'], at = [0, 0]; compsci_CODE.forEach(function (l, j) { var yy = y + lh * (j + 0.95), c = l[0] + 2.6; if (n <= 0) return; box(x + cw * 0.7, yy - lh * 0.16, cw * 0.8, lh * 0.32, '#4A5088'); l[1].forEach(function (t) { var m = Math.min(t[0], n); if (m > 0) { box(x + c * cw, yy - lh * 0.24, m * cw - cw * 0.3, lh * 0.48, C[t[1]]); at = [x + (c + m) * cw, yy]; } n -= t[0]; c += t[0] + 0.7; }); if (l[2] && n > 0) { brace(l[2], x + (c + 0.5) * cw, yy, lh * 0.95); at = [x + (c + 1.2) * cw, yy]; } n -= 2; }); return at; }
// one swept fan blade, round 0, 0
function compsci_blade(r0, r1, a) { function P(r, b) { return PT(Math.cos(a + b) * r, Math.sin(a + b) * r); } return 'M' + P(r0, 0) + 'Q' + P(r1 * 0.72, 0.06) + ' ' + P(r1, 0.44) + 'A' + n1(r1) + ' ' + n1(r1) + ' 0 0 1 ' + P(r1 * 0.97, 1.0) + 'Q' + P(r1 * 0.62, 0.86) + ' ' + P(r0, 0.72) + 'Z'; }
SCENES.compsci = function (W, H, dk, rnd) {
  var ph = H > W, far = Lay(0), mid = Lay(0), near = Lay(0), u = ph ? 0.76 : Math.min(1.06, W / 1280, H / 790), qr = SR(4711), i, j, k, P = 9 * u, sw = dk ? '#D9DDF4' : '#FFFFFF';
  function N(l, d) { return dk ? d : l; }
  var sky = N('linear-gradient(160deg,#E2F7EE 0%,#D2F1E6 50%,#C3EADF 100%)', 'linear-gradient(160deg,#221C58 0%,#1B1749 50%,#141138 100%)');
  var BD = N('#D5F2E7', '#1D194E'), PO = N('#C5EBDD', '#262162'), TR = N('#79CBB2', '#4F5DB8'), TL = N('#A9E2D0', '#7C8BE0'), UN = N('#B4E1D2', '#312D78'), GO = N('#EBBE62', '#DDAE55'), GD = N('#C48E38', '#9A6E30'), SK = N('rgba(255,255,255,0.95)', 'rgba(196,190,255,0.42)'), SH = N('rgba(56,58,120,0.2)', 'rgba(3,0,18,0.5)');
  var TOP = N('#8A7AD6', '#4A3F92'), TOL = N('#A698E6', '#6455B4'), SID = N('#5A4C9E', '#292158'), MET = N('#EEF1F9', '#B4B9DA'), MED = N('#C3C9DE', '#7F84B0'), MEK = N('#949BBB', '#565A88'), INK = N('#4A3F86', '#1B1540'), PK = N('#FF8DB4', '#F26AA2'), PKD = N('#D9608C', '#A83C74'), YE = N('#FFD15C', '#FFC861'), CY = N('#4CC3D9', '#4AD6E6');
  // ---- where everything sits (centre and size)
  function at(x, y, w, h, o) { o = o || {}; o.x = W * x; o.y = H * y; o.w = w * u; o.h = h * u; return o; }
  var S = ph ? {oled: at(0.31, 0.125, 250, 178), duck: at(0.615, 0.205, 46, 42), mcu: at(0.7, 0.365, 104, 104), xtal: at(0.4, 0.31, 54, 22), coin: at(0.15, 0.375, 96, 96), rom: at(0.27, 0.51, 66, 46), fan: at(0.18, 0.655, 162, 162), cpu: at(0.6, 0.802, 226, 226), d1: at(0.905, 0.802, 20, 370), d2: at(0.965, 0.802, 20, 370), ssd: at(0.36, 0.973, 330, 70), vrm: at(0.6, 0.6, 200, 42), leds: at(0.875, 0.135, 86, 20), btn: at(0.9, 0.2, 38, 38), hdr: at(0.72, 0.055, 74, 18)}
    : {oled: at(0.135, 0.2, 262, 186), duck: at(0.268, 0.275, 48, 44), mcu: at(0.345, 0.5, 112, 112), xtal: at(0.25, 0.585, 58, 24), coin: at(0.07, 0.505, 104, 104), rom: at(0.49, 0.235, 72, 50), fan: at(0.1, 0.8, 212, 212), cpu: at(0.785, 0.635, 262, 262), d1: at(0.933, 0.635, 22, 480), d2: at(0.97, 0.635, 22, 480), ssd: at(0.475, 0.915, 350, 78), vrm: at(0.785, 0.335, 236, 48), leds: at(0.93, 0.075, 96, 22), btn: at(0.93, 0.175, 40, 40), hdr: at(0.32, 0.09, 74, 20), pwr: at(0.785, 0.13, 108, 52), u1: at(0.575, 0.045, 88, 92), u2: at(0.66, 0.045, 88, 92)};
  // the pins of a part: how many on the flat sides (n, s) and on the upright ones (e, w)
  function pn(o, a, b) { o.nx = a; o.ny = b; } pn(S.mcu, 10, 10); pn(S.rom, 4, 0); pn(S.cpu, 22, 22); pn(S.d1, 0, 36); pn(S.ssd, 0, 6); pn(S.fan, 10, 12); pn(S.hdr, 4, 0); pn(S.leds, 8, 0); pn(S.coin, 2, 2); pn(S.xtal, 0, 1); pn(S.vrm, 10, 0); if (S.u1) { pn(S.u1, 4, 0); pn(S.u2, 4, 0); }
  function pin(o, s, i) { var v = s === 'e' || s === 'w', n = v ? o.ny : o.nx, q = o.pp || P, d = (i - (n - 1) / 2) * q, g = o.pg == null ? 7 * u : o.pg; return s === 'e' ? [o.x + o.w / 2 + g, o.y + d] : s === 'w' ? [o.x - o.w / 2 - g, o.y + d] : s === 'n' ? [o.x + d, o.y - o.h / 2 - g] : [o.x + d, o.y + o.h / 2 + g]; }
  S.cpu.pg = S.fan.pg = S.ssd.pg = -6 * u; S.hdr.pp = 17 * u; S.hdr.pg = 2 * u; S.leds.pp = 11 * u; S.d1.pg = 1; S.coin.pp = 40 * u; S.coin.pg = -4 * u; S.rom.pp = 15 * u; if (S.u1) { S.u1.pp = S.u2.pp = 15 * u; }
  // ---- tracks: groups of lanes from pins to pins with cut corners. Where one meets another it dives through a hole and runs on the other face
  var G = 4, gw = Math.ceil((W + 80) / G), gh = Math.ceil((H + 80) / G), occ = new Int32Array(gw * gh), lanes = [], ends = [], tid = 1; function cell(x, y) { var a = Math.floor((x + 40) / G), b = Math.floor((y + 40) / G); return a < 0 || b < 0 || a >= gw || b >= gh ? -1 : b * gw + a; }
  Object.keys(S).forEach(function (n) { var o = S[n], g = 3 * u; if (n === 'duck' || n === 'oled') return; for (var y = o.y - o.h / 2 - g; y <= o.y + o.h / 2 + g; y += G) for (var x = o.x - o.w / 2 - g; x <= o.x + o.w / 2 + g; x += G) { var c = cell(x, y); if (c >= 0) occ[c] = -1; } });
  if (S.pwr) for (var fy = S.pwr.y; fy < S.vrm.y; fy += G) for (var fx = S.pwr.x - 50 * u; fx <= S.pwr.x + 50 * u; fx += G) { var fc = cell(fx, fy); if (fc >= 0) occ[fc] = -1; }
  function lay(pts, id, w) { var L = m2_len(pts), T = L[L.length - 1], hid = [], h0 = -1, last = -99, q = {p: pts, L: L}, s, cl = []; for (s = 0; s <= T; s += 3) { var p = m2_at(q, s), hit = false; if (s > 30 * u && s < T - 30 * u) for (var a = -1; a <= 1 && !hit; a++) for (var b = -1; b <= 1; b++) { var c = cell(p[0] + a * G * 1.5, p[1] + b * G * 1.5); if (c >= 0 && occ[c] && occ[c] !== id) { hit = true; break; } } if (hit) { if (h0 < 0) h0 = s; last = s; } else if (h0 >= 0 && s - last > 14 * u) { hid.push([Math.max(8 * u, h0 - 9 * u), Math.min(T - 8 * u, last + 9 * u)]); h0 = -1; } if (!hit) cl.push(cell(p[0], p[1])); } if (h0 >= 0) hid.push([Math.max(8 * u, h0 - 9 * u), T]); cl.forEach(function (c) { if (c >= 0) occ[c] = id; }); q.hid = hid; q.w = w || 1; lanes.push(q); return q; }
  // from pin a of one part to pin b of the other. dirs: which way each pin faces; m: where along the way it turns (0..1); k: which lane of n
  function wire(a, da, b, db, m, k, n) { var ha = da === 'e' || da === 'w', hb = db === 'e' || db === 'w', c = 16 * u, p, x, y; if (ha && hb) { var up = (b[1] - a[1]) * (b[0] - a[0]) > 0 ? -1 : 1; x = lerp(a[0], b[0], m) + up * (k - (n - 1) / 2) * P; if (Math.abs(b[1] - a[1]) < 1) return [a, b]; p = [a, [x, a[1]], [x, b[1]], b]; } else if (!ha && !hb) { var u2 = (b[1] - a[1]) * (b[0] - a[0]) > 0 ? -1 : 1; y = lerp(a[1], b[1], m) + u2 * (k - (n - 1) / 2) * P; if (Math.abs(b[0] - a[0]) < 1) return [a, b]; p = [a, [a[0], y], [b[0], y], b]; } else p = ha ? [a, [b[0], a[1]], b] : [a, [a[0], b[1]], b];
    var o = [p[0]]; if (p.length === 4) { var ml = Math.hypot(p[1][0] - p[2][0], p[1][1] - p[2][1]); if (ml < c * 2.8) c = ml / 2; } for (var i = 1; i < p.length - 1; i++) { var q = p[i], r = p[i - 1], s = p[i + 1], l1 = Math.hypot(q[0] - r[0], q[1] - r[1]), l2 = Math.hypot(q[0] - s[0], q[1] - s[1]), e = Math.min(c, l1 / 2, l2 / 2); o.push([q[0] + (r[0] - q[0]) / (l1 || 1) * e, q[1] + (r[1] - q[1]) / (l1 || 1) * e], [q[0] + (s[0] - q[0]) / (l2 || 1) * e, q[1] + (s[1] - q[1]) / (l2 || 1) * e]); } o.push(p[p.length - 1]); return o; }
  function bus(A, sa, i0, B, sb, j0, n, m, rev) { var id = tid++; for (var k = 0; k < n; k++) lay(wire(pin(A, sa, i0 + k), sa, pin(B, sb, rev ? j0 + n - 1 - k : j0 + k), sb, m == null ? 0.5 : m, k, n), id); }
  // short lanes from pins to a staggered row of holes
  function out(A, sa, i0, n, l) { var id = tid++, d = {e: [1, 0], w: [-1, 0], n: [0, -1], s: [0, 1]}[sa]; for (var k = 0; k < n; k++) { var a = pin(A, sa, i0 + k), z = (l + (k % 2) * 13 + qr() * 5) * u, b = [a[0] + d[0] * z, a[1] + d[1] * z]; lay([a, b], id); ends.push(b); } }
  if (ph) { bus(S.mcu, 's', 2, S.cpu, 'n', 12, 6, 0.3); bus(S.mcu, 'w', 1, S.xtal, 'e', 0, 1, 0.5); bus(S.mcu, 'w', 4, S.rom, 'n', 0, 4, 0.5); bus(S.mcu, 'n', 3, S.hdr, 's', 0, 4, 0.5); bus(S.rom, 's', 0, S.fan, 'n', 4, 4, 0.5); bus(S.coin, 's', 0, S.fan, 'n', 1, 2, 0.5); bus(S.cpu, 'e', 2, S.d1, 'w', 9, 18, 0.5); bus(S.fan, 's', 3, S.cpu, 'w', 14, 5, 0.5, 1); bus(S.leds, 's', 0, S.mcu, 'e', 0, 6, 0.5); out(S.mcu, 'e', 6, 4, 14); bus(S.cpu, 's', 17, S.ssd, 'e', 1, 5, 0.5); }
  else { bus(S.mcu, 'e', 1, S.cpu, 'w', 10, 8, 0.52); bus(S.cpu, 'e', 2, S.d1, 'w', 9, 18, 0.5); bus(S.cpu, 's', 2, S.ssd, 'e', 0, 6, 0.5, 0); bus(S.mcu, 's', 2, S.fan, 'e', 2, 7, 0.5); bus(S.mcu, 'n', 2, S.hdr, 's', 0, 4, 0.55); bus(S.rom, 's', 0, S.mcu, 'n', 7, 3, 0.5); bus(S.u1, 's', 0, S.cpu, 'w', 2, 4, 0.5, 1); bus(S.u2, 's', 0, S.cpu, 'n', 0, 4, 0.7); bus(S.mcu, 'w', 7, S.xtal, 'e', 0, 1, 0.5); bus(S.mcu, 'w', 1, S.coin, 'e', 0, 2, 0.6); bus(S.leds, 's', 0, S.cpu, 'n', 14, 6, 0.42); out(S.mcu, 'w', 3, 3, 16); out(S.ssd, 'w', 0, 6, 34); out(S.fan, 'n', 5, 5, 26); out(S.mcu, 'e', 9, 1, 20); out(S.rom, 'n', 0, 4, 14); }
  // ---- the board: solder mask, big copper areas with cleared channels round the tracks, rows of tiny holes that join the copper
  function cut(x, y, w, h, c) { return poly([[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]]); } var pour = ph ? [[-50, 0.24, 0.62, 0.36], [0.5, 0.03, 0.6, 0.41], [-0.1, 0.63, 0.55, 0.5], [0.44, 0.47, 0.7, 0.6]] : [[-0.05, 0.37, 0.27, 0.7], [0.29, 0.02, 0.21, 0.36], [0.24, 0.62, 0.36, 0.5], [0.53, 0.18, 0.12, 0.56], [0.66, 0.02, 0.45, 1.1]];
  var pz = pour.map(function (q) { return [q[0] < -1 ? -50 : W * q[0], H * q[1], W * q[2] + (q[0] < -1 ? 50 : 0), H * q[3]]; }), pd = pz.map(function (q) { return cut(q[0], q[1], q[2], q[3], 26 * u); }).join(''); q_p(far, pd, PO); q_k(far, pd, N('#B5E2D2', '#332D7A'), 1.4 * u); var st = ''; pz.forEach(function (q) { for (i = q[0] + 34 * u; i < q[0] + q[2] - 30 * u; i += 15 * u) [q[1] + 8 * u, q[1] + q[3] - 8 * u].forEach(function (y) { if (i > -10 && i < W + 10 && y < H + 10) st += 'M' + PT(i, y) + 'h.1'; }); for (j = q[1] + 34 * u; j < q[1] + q[3] - 30 * u; j += 15 * u) [q[0] + 8 * u, q[0] + q[2] - 8 * u].forEach(function (x) { if (x > -10 && x < W + 10 && j < H + 10) st += 'M' + PT(x, j) + 'h.1'; }); });
  q_k(far, st, N('#A4D8C6', '#443D92'), 4 * u); q_k(far, st, N('#EFFBF6', '#141038'), 1.7 * u);
  // the light that falls over the board
  q_glow(far, W * 0.12, -H * 0.05, Math.max(W, H) * 0.6, N('#FFFFFF', '#7A6CF0'), N(0.75, 0.22)); q_glow(far, W * 0.95, H * 1.05, Math.max(W, H) * 0.55, N('#B9E6F7', '#E0509C'), N(0.55, 0.2));
  // tracks
  function part(q, a, b) { var L = q.L, o = [m2_at(q, a)]; for (var i = 1; i < q.p.length - 1; i++) if (L[i] > a + 0.5 && L[i] < b - 0.5) o.push(q.p[i]); o.push(m2_at(q, b)); return pline(o); } var vis = '', und = '', via = []; lanes.forEach(function (q) { var T = q.L[q.L.length - 1], s = 0; q.hid.forEach(function (h) { vis += part(q, s, h[0]); und += part(q, h[0], h[1]); via.push(m2_at(q, h[0])); if (h[1] < T - 1) via.push(m2_at(q, h[1])); s = h[1]; }); if (s < T - 1) vis += part(q, s, T); }); ends.forEach(function (p) { via.push(p); });
  q_k(far, und, UN, 3 * u); q_k(mid, vis, BD, 7.4 * u); q_k(mid, vis, TR, 3.5 * u); q_k(mid, vis, TL, 1.1 * u, 'transform="translate(-0.5 -0.6)"'); function ring(ps, r) { var a = '', b = ''; ps.forEach(function (p) { a += circ(p[0], p[1], r); b += circ(p[0], p[1], r * 0.45); }); q_p(mid, a, GO); q_p(mid, b, N('#8A6428', '#120E30')); } ring(via, 3.7 * u);
  // fat copper from the power plug to the coils
  var vp = S.vrm, pw = S.pwr || S.btn, fat = ph ? '' : poly([[pw.x - 44 * u, pw.y + 20 * u], [pw.x + 44 * u, pw.y + 20 * u], [pw.x + 44 * u, vp.y - 60 * u], [vp.x + 100 * u, vp.y - 36 * u], [vp.x + 100 * u, vp.y - 10 * u], [vp.x - 100 * u, vp.y - 10 * u], [vp.x - 100 * u, vp.y - 36 * u], [pw.x - 44 * u, vp.y - 60 * u]]); q_p(mid, fat, BD); q_p(mid, fat, N('#93D8C2', '#3E3A92')); q_k(mid, fat, N('#7CCBB4', '#5650B4'), 1.6 * u);
  // ---- parts. Everything is seen from above and a little from the front: a top face, a front face under it, a shadow to the lower right
  function shade(d, x, y) { q_p(near, d, SH, 'transform="translate(' + n1(x * u) + ' ' + n1(y * u) + ')"'); }
  function silk(d) { q_k(mid, d, SK, 1.4 * u); }
  function box(x, y, w, h, z, r, top, side, li) { q_p(near, rrect(x, y + z * 0.4, w, h + z * 0.6, r), side); q_p(near, rrect(x, y, w, h, r), top); if (li) q_k(near, 'M' + PT(x + r, y + 0.9 * u) + 'H' + n1(x + w - r) + 'M' + PT(x + 0.9 * u, y + r) + 'V' + n1(y + h - r), li, 1.3 * u, 'opacity="0.8"'); }
  function leads(o, z) { var a = '', b = '', f = ''; 'nsew'.split('').forEach(function (s) { var v = s === 'e' || s === 'w', n = v ? o.ny : o.nx; for (var i = 0; i < n; i++) { var p = pin(o, s, i), l = 9 * u, w = 4.4 * u; if (s === 'n') { a += rect(p[0] - w / 2, p[1] - 1.5 * u, w, l); f += rect(p[0] - w / 2 - 0.8 * u, p[1] - 4 * u, w + 1.6 * u, 7 * u); } if (s === 's') { a += rect(p[0] - w / 2, p[1] - l + z + 1.5 * u, w, l); f += rect(p[0] - w / 2 - 0.8 * u, p[1] + z - 3 * u, w + 1.6 * u, 7 * u); } if (s === 'e') { a += rect(p[0] - l + 1.5 * u, p[1] - w / 2, l, w); f += rect(p[0] - 3 * u, p[1] - w / 2 - 0.8 * u, 7 * u, w + 1.6 * u); } if (s === 'w') { a += rect(p[0] - 1.5 * u, p[1] - w / 2, l, w); f += rect(p[0] - 4 * u, p[1] - w / 2 - 0.8 * u, 7 * u, w + 1.6 * u); } } }); q_p(near, f, GO); q_p(near, a, MED); q_p(near, b, MET); }
  function chip(o, z) { var x = o.x - o.w / 2, y = o.y - o.h / 2; silk(rrect(x - 17 * u, y - 17 * u, o.w + 34 * u, o.h + 34 * u + z, 3 * u)); q_p(mid, poly([[x - 17 * u, y - 5 * u], [x - 17 * u, y - 17 * u], [x - 5 * u, y - 17 * u]]), SK); shade(rrect(x, y, o.w + 4 * u, o.h + z, 4 * u), 6, 7); leads(o, z * 0.5); box(x, y, o.w, o.h, z, 4 * u, q_lin(near, x, y, x + o.w, y + o.h, [[0, TOL], [0.5, TOP], [1, TOP]]), SID, N('#C9BEF4', '#8576D6')); q_p(near, circ(x + 11 * u, y + 11 * u, 3.4 * u), SID); }
  // a small two-ended part lying on its pads. up: standing on end
  function smd(x, y, up, c) { var w = (up ? 8 : 15) * u, h = (up ? 15 : 8) * u, e = 3.8 * u; q_p(near, up ? rect(x - w / 2 - u, y - h / 2 - 2.6 * u, w + 2 * u, h + 5.4 * u) : rect(x - w / 2 - 2.6 * u, y - h / 2 - u, w + 5.2 * u, h + 2.6 * u), GO); q_p(near, rect(x - w / 2 + 2 * u, y - h / 2 + 2.6 * u, w + 1.4 * u, h + 1.6 * u), SH); q_p(near, rect(x - w / 2, y - h / 2, w, h + 2 * u), MEK); q_p(near, rect(x - w / 2, y - h / 2, w, h), MET); q_p(near, up ? rect(x - w / 2, y - h / 2 + e, w, h - 2 * e) : rect(x - w / 2 + e, y - h / 2, w - 2 * e, h + 2 * u), c); }
  var CB = N('#C49A6C', '#96724E'), CR = N('#4E4A72', '#2A2650');
  // an electrolytic can: sleeve below, bare top with the pressed vent and the dark mark of the minus side
  function can(x, y, r) { r *= u; var z = r * 1.05; q_p(mid, circ(x, y + z * 0.4, r + 9 * u), N('rgba(255,255,255,0.5)', 'rgba(190,180,255,0.1)')); silk(circ(x, y + z * 0.4, r + 9 * u)); shade('M' + PT(x - r, y) + 'A' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + PT(x + r, y) + 'V' + n1(y + z) + 'A' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + PT(x - r, y + z) + 'Z', 8, 7); q_p(near, 'M' + PT(x - r, y) + 'V' + n1(y + z) + 'A' + n1(r) + ' ' + n1(r) + ' 0 0 0 ' + PT(x + r, y + z) + 'V' + n1(y) + 'Z', q_lin(near, x - r, 0, x + r, 0, [[0, PKD], [0.22, PK], [0.42, N('#FFA2C2', '#F881B2')], [0.6, PK], [1, PKD]])); q_p(near, circ(x, y, r), PKD); q_p(near, circ(x, y, r * 0.88), q_lin(near, x - r, y - r, x + r, y + r, [[0, sw], [0.4, MET], [1, MED]])); q_clip(near, circ(x, y, r * 0.88), function () { q_p(near, rect(x - r, y - r, r * 0.62, r * 2), INK, 'opacity="0.85"'); q_k(near, seg(x - r * 0.2, y - r * 0.52, x + r * 0.62, y + r * 0.42) + seg(x + r * 0.58, y - r * 0.5, x - r * 0.24, y + r * 0.46), MEK, 1.7 * u); }); }
  // rows of small parts beside the big ones
  function row(x, y, n, dx, dy, up, c) { for (var i = 0; i < n; i++) { if (i && qr() < 0.14) continue; smd(x + dx * u * i, y + dy * u * i, up, c || (qr() < 0.5 ? CB : CR)); } }
  // USB sockets that reach over the edge of the board
  ['u1', 'u2'].forEach(function (n) { var o = S[n]; if (!o) return; var x = o.x - o.w / 2, y = -10, h = o.y + o.h / 2 + 10; q_p(near, 'M' + [0, 1, 2, 3].map(function (i) { var p = pin(o, 's', i); return PT(p[0], p[1] - 9 * u) + 'V' + n1(p[1] + 2 * u); }).join('M'), 'none', 'stroke="' + GO + '" stroke-width="' + n1(5 * u) + '" stroke-linecap="round"'); shade(rect(x, y, o.w, h), 7, 8); q_p(near, rect(x, y, o.w, h + 5 * u), MEK); q_p(near, rect(x, y, o.w, h), q_lin(near, x, 0, x + o.w, 0, [[0, MED], [0.14, MET], [0.55, mix(sw, MET, 0.55)], [1, MED]])); [0.27, 0.73].forEach(function (f) { var a = x + o.w * f; q_p(near, poly([[a - 9 * u, y + h * 0.32], [a + 9 * u, y + h * 0.32], [a + 6 * u, y + h * 0.66], [a - 6 * u, y + h * 0.66]]), MEK); q_p(near, poly([[a - 6 * u, y + h * 0.36], [a + 6 * u, y + h * 0.36], [a + 4 * u, y + h * 0.63], [a - 4 * u, y + h * 0.63]]), MED); }); q_k(near, seg(x + 5 * u, y + h * 0.84, x + o.w - 5 * u, y + h * 0.84), MED, 1.6 * u); });
  // the row of lights and the push button
  var leds = [], o = S.leds; silk(rrect(o.x - o.w / 2 - 6 * u, o.y - o.h / 2 - 6 * u, o.w + 12 * u, o.h + 14 * u, 4 * u)); for (i = 0; i < 8; i++) { var lx = pin(o, 's', i)[0]; q_p(near, rect(lx - 3.6 * u, o.y - 10 * u, 7.2 * u, 20 * u), GO); q_p(near, rrect(lx - 3.8 * u, o.y - 6 * u, 7.6 * u, 13.6 * u, 1.4 * u), MEK); q_p(near, rrect(lx - 3.8 * u, o.y - 6 * u, 7.6 * u, 12 * u, 1.4 * u), sw); var lc = i < 5 ? N('#5FD6A2', '#5DF0B4') : i < 7 ? YE : PK; q_p(near, rrect(lx - 2.6 * u, o.y - 3.6 * u, 5.2 * u, 7.2 * u, 1 * u), i < 3 ? lc : mix(lc, N('#FFFFFF', '#1D194E'), 0.55)); if (dk && i < 3 && !ANIM) q_glow(near, lx, o.y, 16 * u, lc, 0.5); leds.push([lx, o.y, lc]); }
  o = S.btn; silk(rrect(o.x - o.w / 2 - 9 * u, o.y - o.h / 2 - 8 * u, o.w + 18 * u, o.h + 22 * u, 4 * u)); shade(rrect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h + 6 * u, 4 * u), 6, 7); q_p(near, [-1, 1].map(function (m) { return rect(o.x + m * o.w / 2 - 6 * u, o.y - 13 * u, 12 * u, 6 * u) + rect(o.x + m * o.w / 2 - 6 * u, o.y + 9 * u, 12 * u, 6 * u); }).join(''), MED); box(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h, 8 * u, 4 * u, q_lin(near, o.x - 20, o.y - 20, o.x + 20, o.y + 20, [[0, sw], [1, MED]]), MEK); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { q_p(near, circ(o.x + c[0] * o.w * 0.37, o.y + c[1] * o.h * 0.37, 1.8 * u), MEK); }); q_p(near, circ(o.x, o.y + 1.4 * u, o.w * 0.3), PKD); q_p(near, circ(o.x, o.y - 2 * u, o.w * 0.29), PK); q_p(near, ell(o.x - o.w * 0.08, o.y - o.h * 0.16, o.w * 0.12, o.h * 0.06), sw, 'opacity="0.28"'); if (!ph) row(o.x - 62 * u, o.y - 12 * u, 3, 0, 15, false);
  // power plug with its leads
  o = S.pwr; if (o) (function () { var x = o.x - o.w / 2, y = o.y - o.h / 2, cw = o.w / 4; silk(rrect(x - 7 * u, y - 7 * u, o.w + 14 * u, o.h + 20 * u, 4 * u)); shade(rrect(x, y, o.w, o.h + 9 * u, 3 * u), 8, 9); box(x, y, o.w, o.h, 11 * u, 3 * u, N('#5D5690', '#38316E'), N('#3E3870', '#1E1944'), N('#8A82C0', '#5F56A8')); var h = ''; for (i = 0; i < 4; i++) for (j = 0; j < 2; j++) h += rrect(x + cw * i + 4 * u, y + o.h / 2 * j + 4 * u, cw - 8 * u, o.h / 2 - 8 * u, 2 * u); q_p(near, h, N('#332D60', '#151034')); q_p(near, rrect(o.x - 13 * u, y + o.h - 2 * u, 26 * u, 7 * u, 2 * u), N('#7B74B0', '#4B4490')); for (i = 0; i < 4; i++) { var a = x + cw * (i + 0.5), c = [YE, N('#4A4470', '#0F0B28'), YE, N('#4A4470', '#0F0B28')][i], e = o.x + (i - 1.5) * 17 * u + 26 * u, d = 'M' + PT(a, y + o.h * 0.3) + 'C' + PT(a, y - 24 * u) + ' ' + PT(e, y - 20 * u) + ' ' + PT(e, -20); q_k(near, d, SH, 11 * u, 'transform="translate(' + n1(7 * u) + ' ' + n1(6 * u) + ')"'); q_k(near, d, i % 2 ? N('#332E58', '#080518') : N('#D79A32', '#B07A2C'), 10 * u); q_k(near, d, c, 6.6 * u, 'transform="translate(-1 0)"'); } })();
  // coils, switches and round caps that feed the processor
  o = S.vrm; (function () { var n = ph ? 4 : 5, w = o.w / n; silk(rrect(o.x - o.w / 2 - 5 * u, o.y - o.h / 2 - 5 * u, o.w + 10 * u, o.h + 20 * u, 3 * u)); for (i = 0; i < n; i++) { var x = o.x - o.w / 2 + w * i + 3 * u, y = o.y - o.h / 2, q = w - 6 * u; q_p(near, rect(x + q * 0.26, y - 4 * u, q * 0.48, o.h + 14 * u), GO); shade(rrect(x, y, q, o.h + 9 * u, 4 * u), 6, 7); box(x, y, q, o.h, 11 * u, 5 * u, N('#B9BFD6', '#6C70A2'), N('#8088AC', '#3E4172'), N('#E4E8F4', '#9499CC')); q_p(near, circ(x + q / 2, y + o.h / 2, q * 0.33), N('#A4ABC8', '#585C8E')); q_k(near, circ(x + q / 2, y + o.h / 2, q * 0.33), N('#E4E8F4', '#8D92C8'), 1.2 * u); } if (!ph) for (i = 0; i < n; i++) { var x2 = o.x - o.w / 2 + w * i + w / 2, y2 = o.y - o.h / 2 - 27 * u; q_p(near, rect(x2 - 9 * u, y2 - 14 * u, 4 * u, 28 * u) + rect(x2 - 2 * u, y2 - 14 * u, 4 * u, 28 * u) + rect(x2 + 5 * u, y2 - 14 * u, 4 * u, 28 * u), GO); shade(rect(x2 - 12 * u, y2 - 9 * u, 24 * u, 20 * u), 3, 4); box(x2 - 12 * u, y2 - 9 * u, 24 * u, 17 * u, 4 * u, 1.5 * u, CR, INK, N('#7A75A4', '#4E4890')); } })();
  if (!ph) { [[-152, -8], [-152, 58], [150, 6], [150, 52]].forEach(function (q, z) { if (z > 1) return; can(S.vrm.x + q[0] * u, S.vrm.y + q[1] * u - 34 * u, 17); }); }
  // the processor in its socket
  o = S.cpu; (function () { var f = o.w / 2, x = o.x, y = o.y; silk(rrect(x - f - 7 * u, y - f - 7 * u, f * 2 + 14 * u, f * 2 + 24 * u, 6 * u)); shade(rrect(x - f, y - f, f * 2, f * 2 + 10 * u, 8 * u), 9, 11); box(x - f, y - f, f * 2, f * 2, 11 * u, 8 * u, N('#6E61B4', '#352C74'), N('#463B82', '#1A1444'), N('#A79BE2', '#5F54B0'));
    // metal frame that holds it down, with its four screws
    var a = f - 12 * u, b = f - 34 * u; q_p(near, 'M' + PT(x - a, y - a) + 'H' + n1(x + a) + 'V' + n1(y + a) + 'H' + n1(x - a) + 'Z' + 'M' + PT(x - b, y - b) + 'V' + n1(y + b) + 'H' + n1(x + b) + 'V' + n1(y - b) + 'Z', q_lin(near, x - a, y - a, x + a, y + a, [[0, mix(sw, MET, 0.5)], [0.4, MET], [0.62, mix(MED, MET, 0.3)], [1, MET]])); q_k(near, 'M' + PT(x - a, y + a) + 'V' + n1(y - a) + 'H' + n1(x + a), sw, 1.4 * u, 'opacity="0.7"'); q_k(near, rect(x - b, y - b, b * 2, b * 2), MEK, 1.6 * u); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { var X = x + c[0] * (a - 11 * u), Y = y + c[1] * (a - 11 * u); q_p(near, circ(X + u, Y + 1.4 * u, 7.6 * u), MEK); q_p(near, circ(X, Y, 7 * u), MET); q_k(near, seg(X - 3 * u, Y - 3 * u, X + 3 * u, Y + 3 * u) + seg(X + 3 * u, Y - 3 * u, X - 3 * u, Y + 3 * u), MEK, 1.8 * u); });
    // the green carrier with gold marks, then the lid with a sign etched in it
    var g = b - 3 * u; q_p(near, rect(x - b + 0.8, y - b + 0.8, b * 2 - 1.6, b * 2 - 1.6), INK); q_p(near, rrect(x - g, y - g, g * 2, g * 2, 3 * u), N('#5DBE9C', '#23765F')); q_p(near, poly([[x - g + 4 * u, y + g - 4 * u], [x - g + 4 * u, y + g - 15 * u], [x - g + 15 * u, y + g - 4 * u]]), GO); var ps = ''; for (i = 0; i < 9; i++) if (i !== 4) ps += rect(x - g * 0.62 + i * g * 0.155 - 2 * u, y - g + 3 * u, 4 * u, 5 * u) + (i > 1 ? rect(x - g * 0.62 + i * g * 0.155 - 2 * u, y + g - 8 * u, 4 * u, 5 * u) : ''); q_p(near, ps, GO);
    var l = g - 12 * u, e = 9 * u; function lid(s, dy) { var q = l * s; return 'M' + PT(x - q + e, y - q + dy) + 'H' + n1(x + q - e) + 'Q' + PT(x + q, y - q + dy) + ' ' + PT(x + q, y - q + e + dy) + 'V' + n1(y - q * 0.45 + dy) + 'l' + PT(5 * u, 4 * u) + 'V' + n1(y + q * 0.4 + dy) + 'l' + PT(-5 * u, 4 * u) + 'V' + n1(y + q - e + dy) + 'Q' + PT(x + q, y + q + dy) + ' ' + PT(x + q - e, y + q + dy) + 'H' + n1(x - q + e) + 'Q' + PT(x - q, y + q + dy) + ' ' + PT(x - q, y + q - e + dy) + 'V' + n1(y + q * 0.4 + 4 * u + dy) + 'l' + PT(-5 * u, -4 * u) + 'V' + n1(y - q * 0.45 + 4 * u + dy) + 'l' + PT(5 * u, -4 * u) + 'V' + n1(y - q + e + dy) + 'Q' + PT(x - q, y - q + dy) + ' ' + PT(x - q + e, y - q + dy) + 'Z'; } q_p(near, lid(1, 3 * u), N('#27775F', '#0C3A33')); q_p(near, lid(1, 0), MED); q_p(near, lid(0.93, -1 * u), q_lin(near, x - l, y - l, x + l, y + l, [[0, MET], [0.3, mix(sw, MET, 0.5)], [0.5, MET], [0.72, N('#DCE1EE', '#A1A6CC')], [1, MET]])); q_k(near, m2_glyph('</>', x, y - 3 * u, l * 0.62), N('#8C93B6', '#5C6092'), 5 * u); q_k(near, m2_glyph('</>', x, y - 2 * u, l * 0.62), sw, 1.2 * u, 'opacity="0.55" transform="translate(1.6 2)"'); var dm = ''; for (i = 0; i < 6; i++) for (j = 0; j < 6; j++) if (i === 0 || j === 5 || qr() < 0.5) dm += rect(x + l * 0.62 + i * 2.4 * u, y + l * 0.62 + j * 2.4 * u, 2.4 * u, 2.4 * u); q_p(near, dm, MEK);
    // the lever
    var r = x + f - 5 * u; q_k(near, 'M' + PT(r, y - f + 16 * u) + 'V' + n1(y + f - 20 * u) + 'q' + PT(0, 9 * u) + ' ' + PT(9 * u, 10 * u), SH, 6 * u, 'transform="translate(3 4)"'); q_k(near, 'M' + PT(r, y - f + 16 * u) + 'V' + n1(y + f - 20 * u) + 'q' + PT(0, 9 * u) + ' ' + PT(9 * u, 10 * u), MEK, 5.4 * u); q_k(near, 'M' + PT(r, y - f + 16 * u) + 'V' + n1(y + f - 20 * u) + 'q' + PT(0, 9 * u) + ' ' + PT(9 * u, 10 * u), MET, 2.4 * u, 'transform="translate(-0.7 0)"'); })();
  if (!ph) { row(o.x - o.w / 2 - 26 * u, o.y + 78 * u, 3, 0, 18, false); row(o.x + 40 * u, o.y + o.h / 2 + 32 * u, 5, 15, 0, true); }
  // memory sticks standing in their slots, with a strip of light along the top
  ['d1', 'd2'].forEach(function (n, z) { var o = S[n], x = o.x - o.w / 2, y = o.y - o.h / 2, h = o.h; silk(rrect(x - 4 * u, y - 14 * u, o.w + 8 * u, h + 34 * u, 4 * u)); shade(rrect(x, y - 8 * u, o.w, h + 24 * u, 4 * u), 7, 8); q_p(near, rrect(x + 1 * u, y - 8 * u, o.w - 2 * u, h + 24 * u, 4 * u), N('#4F4588', '#1D1748')); [y - 10 * u, y + h - 4 * u].forEach(function (yy, b) { q_p(near, rrect(x - 1 * u, yy + 4 * u, o.w + 2 * u, 18 * u, 4 * u), N('#C3C9DE', '#5D5A92')); q_p(near, rrect(x - 1 * u, yy, o.w + 2 * u, 18 * u, 4 * u), N('#FFFFFF', '#8E8AC6')); q_p(near, rrect(x + 5 * u, yy + (b ? 10 : 3) * u, o.w - 10 * u, 4 * u, 2 * u), N('#C3C9DE', '#5D5A92')); }); var a = x + 2 * u, w = o.w - 4 * u, y0 = y + 8 * u, h0 = h - 14 * u; q_p(near, rrect(a, y0, w, h0 + 5 * u, 2 * u), INK); q_p(near, rrect(a, y0, w, h0, 2 * u), q_lin(near, a, 0, a + w, 0, [[0, N('#D9DEEC', '#7F84B4')], [0.35, N('#EEF0F7', '#9499C6')], [1, N('#A9B0CC', '#4D517F')]])); var nt = ''; for (i = 0; i < 7; i++) nt += rect(a, y0 + h0 * (0.1 + i * 0.135), 3 * u, 9 * u) + rect(a + w - 3 * u, y0 + h0 * (0.1 + i * 0.135), 3 * u, 9 * u); q_p(near, nt, N('#8C93B4', '#3A3D68')); q_p(near, rrect(a + w / 2 - 3.4 * u, y0 + 10 * u, 6.8 * u, h0 - 20 * u, 3.4 * u), q_lin(near, 0, y0, 0, y0 + h0, [[0, '#7FF0DC'], [0.35, '#7FC4FF'], [0.68, '#B79CFF'], [1, '#FF9CCB']])); q_k(near, seg(a + w / 2 - 1.2 * u, y0 + 16 * u, a + w / 2 - 1.2 * u, y0 + h0 - 16 * u), sw, 1.4 * u, 'opacity="0.7"'); if (dk && !ANIM) [[0.15, '#7FF0DC'], [0.5, '#8FB4FF'], [0.85, '#FF9CCB']].forEach(function (g) { q_glow(near, o.x, y0 + h0 * g[0], h0 * 0.24, g[1], 0.28, 1.2); }); o.bar = [a + w / 2, y0 + 10 * u, h0 - 20 * u]; });
  // the fan on its ribbed cooler
  o = S.fan; (function () { var x = o.x, y = o.y, f = o.w / 2, r = f * 0.86; silk(rrect(x - f - 7 * u, y - f - 7 * u, o.w + 14 * u, o.h + 26 * u, 8 * u)); shade(rrect(x - f, y - f, o.w, o.h + 14 * u, 12 * u), 10, 12); q_p(near, rrect(x - f, y - f + 6 * u, o.w, o.h + 10 * u, 12 * u), N('#7F87AC', '#2F3064')); var fi = ''; for (i = 0; i < 24; i++) fi += rect(x - f + 12 * u + i * (o.w - 24 * u) / 23.4, y + f - 6 * u, 3 * u, 20 * u); q_p(near, fi, N('#C3C9DE', '#5C609A')); q_p(near, rrect(x - f, y - f, o.w, o.h, 14 * u), q_lin(near, x - f, y - f, x + f, y + f, [[0, N('#9485DC', '#5A4EA6')], [1, N('#7263BE', '#3A3078')]])); q_k(near, rrect(x - f + 1.5 * u, y - f + 1.5 * u, o.w - 3 * u, o.h - 3 * u, 13 * u), N('#BDB1F0', '#7F72D0'), 1.4 * u, 'opacity="0.7"'); q_p(near, circ(x, y, r + 5 * u), N('#5A4C9E', '#282058')); q_p(near, circ(x, y, r), N('#3D3474', '#120D30')); var gr = ''; for (i = -6; i <= 6; i++) { var gx = i * r / 7, gy = Math.sqrt(r * r - gx * gx) - 3 * u; gr += seg(x + gx, y - gy, x + gx, y + gy); } q_k(near, gr, N('#5F55A2', '#2B2562'), 4 * u); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { var X = x + c[0] * (f - 14 * u), Y = y + c[1] * (f - 14 * u); q_p(near, circ(X, Y + 1.2 * u, 7 * u), N('#5A4C9E', '#282058')); q_p(near, circ(X, Y, 6.4 * u), MET); q_k(near, seg(X - 3 * u, Y, X + 3 * u, Y) + seg(X, Y - 3 * u, X, Y + 3 * u), MEK, 1.6 * u); });
    if (!ANIM) q_g(near, 'transform="translate(' + PT(x, y) + ')"', function () { for (i = 0; i < 7; i++) { var a = i / 7 * 6.283 + 0.3; q_p(near, compsci_blade(r * 0.3, r * 0.95, a), N('#C9D0E6', '#7C82B8')); q_k(near, 'M' + PT(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3) + 'Q' + PT(Math.cos(a + 0.06) * r * 0.7, Math.sin(a + 0.06) * r * 0.7) + ' ' + PT(Math.cos(a + 0.44) * r * 0.94, Math.sin(a + 0.44) * r * 0.94), sw, 1.8 * u, 'opacity="0.7"'); } q_p(near, circ(0, 0, r * 0.34), N('#8C93B4', '#4A4E84')); q_p(near, circ(-1 * u, -1 * u, r * 0.3), N('#F4F6FC', '#A7ADD8')); q_k(near, circ(-1 * u, -1 * u, r * 0.17), PK, 3.4 * u); }); o.r = r; })();
  // round battery in its clip
  o = S.coin; (function () { var x = o.x, y = o.y, r = o.w / 2; silk(circ(x, y + 3 * u, r + 8 * u)); shade(circ(x, y + 5 * u, r), 8, 8); q_p(near, circ(x, y + 6 * u, r), N('#3F376E', '#17123A')); q_p(near, circ(x, y, r), N('#5D5690', '#38316E')); q_p(near, circ(x, y + 3 * u, r * 0.86), MEK); q_p(near, circ(x, y, r * 0.86), q_lin(near, x - r, y - r, x + r, y + r, [[0, MED], [0.3, mix(sw, MET, 0.5)], [0.5, MET], [0.75, mix(MED, MET, 0.25)], [1, MET]])); q_k(near, circ(x, y, r * 0.74), MED, 1.6 * u); q_k(near, seg(x - r * 0.18, y - r * 0.3, x + r * 0.18, y - r * 0.3) + seg(x, y - r * 0.48, x, y - r * 0.12), MEK, 3 * u); q_k(near, seg(x - r * 0.34, y + r * 0.16, x + r * 0.34, y + r * 0.16) + seg(x - r * 0.22, y + r * 0.32, x + r * 0.22, y + r * 0.32), MED, 2.4 * u); q_p(near, 'M' + PT(x + r * 1.02, y - 9 * u) + 'H' + n1(x + r * 0.48) + 'q' + PT(-8 * u, 9 * u) + ' 0 ' + n1(18 * u) + 'H' + n1(x + r * 1.02) + 'Z', MEK); q_p(near, 'M' + PT(x + r * 1.02, y - 9 * u) + 'H' + n1(x + r * 0.5) + 'q' + PT(-8 * u, 8 * u) + ' 0 ' + n1(15 * u) + 'H' + n1(x + r * 1.02) + 'Z', GO); q_p(near, poly([[x - r * 1.0, y - 7 * u], [x - r * 0.72, y - 5 * u], [x - r * 0.72, y + 5 * u], [x - r * 1.0, y + 7 * u]]), GO); })();
  // small controller, memory chip, crystal
  chip(S.mcu, 8 * u); o = S.mcu; q_k(near, m2_glyph('{', o.x - 13 * u, o.y - 4 * u, 38 * u) + m2_glyph('}', o.x + 13 * u, o.y - 4 * u, 38 * u), N('#D9D0FA', '#9C8FE6'), 3.6 * u); q_p(near, rect(o.x - 26 * u, o.y + 32 * u, 30 * u, 2.6 * u) + rect(o.x - 26 * u, o.y + 38 * u, 20 * u, 2.6 * u), N('#C2B6F0', '#7A6CCB')); if (ph) { row(o.x - 70 * u, o.y - 70 * u, 3, 0, -17, false); } else { row(o.x + 84 * u, o.y + 62 * u, 4, 0, 17, false); row(o.x - 20 * u, o.y + o.h / 2 + 300 * u, 0, 16, 0, true); row(o.x - 92 * u, o.y - 62 * u, 4, 0, -17, false); }
  chip(S.rom, 7 * u); o = S.rom; q_p(near, rect(o.x - 18 * u, o.y - 4 * u, 36 * u, 2.6 * u) + rect(o.x - 18 * u, o.y + 3 * u, 24 * u, 2.6 * u), N('#C2B6F0', '#7A6CCB')); row(o.x + o.w / 2 + 28 * u, o.y - 14 * u, 3, 0, 17, false);
  o = S.xtal; q_p(near, rrect(o.x - o.w / 2 - 7 * u, o.y - 4 * u, o.w + 14 * u, 9 * u, 2 * u), GO); silk(rrect(o.x - o.w / 2 - 12 * u, o.y - o.h / 2 - 7 * u, o.w + 24 * u, o.h + 22 * u, 12 * u)); shade(rrect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h + 6 * u, o.h / 2), 5, 6); q_p(near, rrect(o.x - o.w / 2, o.y - o.h / 2 + 3 * u, o.w, o.h + 4 * u, o.h / 2), MEK); q_p(near, rrect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h, o.h / 2), MED); q_p(near, rrect(o.x - o.w / 2 + 4 * u, o.y - o.h / 2 + 3 * u, o.w - 8 * u, o.h - 7 * u, o.h / 2 - 3 * u), q_lin(near, 0, o.y - o.h / 2, 0, o.y + o.h / 2, [[0, sw], [1, MET]])); smd(o.x - 14 * u, o.y + 32 * u, true, CB); smd(o.x + 14 * u, o.y + 32 * u, true, CB);
  // solid state drive: a thin card in its socket, held by a screw
  o = S.ssd; (function () { var x = o.x - o.w / 2, y = o.y - o.h / 2, w = o.w, h = o.h; silk('M' + PT(x + w - 30 * u, y - 9 * u) + 'H' + n1(x - 8 * u) + 'V' + n1(y + h + 14 * u) + 'H' + n1(x + w - 30 * u)); shade(rrect(x, y, w, h + 6 * u, 4 * u), 8, 9); q_p(near, rrect(x, y + 3 * u, w, h + 2 * u, 4 * u), N('#2C7F68', '#0C3F38')); q_p(near, rrect(x, y, w, h, 4 * u), q_lin(near, x, y, x + w, y + h, [[0, N('#6CCBAA', '#2D8A70')], [1, N('#52B593', '#1F6C58')]])); q_k(near, 'M' + PT(x + 40 * u, y + 7 * u) + 'h' + n1(60 * u) + 'l' + PT(8 * u, 8 * u) + 'h' + n1(120 * u) + 'M' + PT(x + 40 * u, y + h - 7 * u) + 'h' + n1(130 * u) + 'l' + PT(8 * u, -7 * u) + 'h' + n1(80 * u), N('#8FDCC2', '#46A78B'), 1.6 * u); [[0.12, 0.235], [0.4, 0.235]].forEach(function (q) { var a = x + w * q[0], b = w * q[1]; q_p(near, rect(a + 3 * u, y + 15 * u, b, h - 24 * u), N('rgba(20,70,60,0.35)', 'rgba(0,14,18,0.5)')); box(a, y + 11 * u, b, h - 26 * u, 5 * u, 2 * u, TOP, SID, N('#C9BEF4', '#8576D6')); q_p(near, circ(a + 7 * u, y + 18 * u, 2.2 * u), SID); q_p(near, rect(a + 14 * u, y + h * 0.42, b * 0.55, 2.6 * u) + rect(a + 14 * u, y + h * 0.42 + 7 * u, b * 0.36, 2.6 * u), N('#C2B6F0', '#7A6CCB')); }); var a = x + w * 0.7; q_p(near, rect(a + 3 * u, y + 20 * u, 36 * u, 36 * u), N('rgba(20,70,60,0.35)', 'rgba(0,14,18,0.5)')); box(a, y + 17 * u, 36 * u, 34 * u, 5 * u, 2 * u, N('#5D5690', '#38316E'), INK, N('#8A82C0', '#5F56A8')); q_p(near, circ(a + 7 * u, y + 24 * u, 2.2 * u), INK); [[0, 13], [0, 28], [0, 44], [0, 58]].forEach(function (q) { smd(x + w * 0.855, y + (q[1] + 1) * u, false, CB); });
    q_p(near, rrect(x + w - 24 * u, y - 7 * u, 26 * u, h + 22 * u, 3 * u), N('#3F376E', '#17123A')); q_p(near, rrect(x + w - 24 * u, y - 7 * u, 26 * u, h + 14 * u, 3 * u), N('#5D5690', '#38316E')); var gp = ''; for (i = 0; i < 14; i++) if (i !== 9) gp += rect(x + w - 31 * u, y + 5 * u + i * (h - 8 * u) / 14, 8 * u, 3 * u); q_p(near, gp, GO); q_p(near, circ(x + 6 * u, y + h / 2 + 2 * u, 12 * u), N('#2C7F68', '#0C3F38')); q_p(near, circ(x + 5 * u, y + h / 2, 11.4 * u), MED); q_p(near, circ(x + 4.4 * u, y + h / 2 - 0.8 * u, 9 * u), MET); q_k(near, seg(x + 0.6 * u, y + h / 2 - 4.4 * u, x + 8.4 * u, y + h / 2 + 3.4 * u) + seg(x + 8.4 * u, y + h / 2 - 4.4 * u, x + 0.6 * u, y + h / 2 + 3.4 * u), MEK, 2.2 * u); })();
  // cans near the corners
  (ph ? [[0.44, 0.415, 17], [0.93, 0.44, 15]] : [[0.045, 0.61, 0], [0.6, 0.755, 22], [0.558, 0.77, 17], [0.213, 0.69, 20], [0.214, 0.93, 16]]).forEach(function (q) { if (q[2]) can(W * q[0], H * q[1], q[2]); });
  // plug with four leads to the display
  o = S.hdr; silk(rrect(o.x - o.w / 2 - 5 * u, o.y - o.h / 2 - 5 * u, o.w + 10 * u, o.h + 16 * u, 3 * u)); shade(rrect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h + 6 * u, 3 * u), 6, 7); box(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h, 7 * u, 3 * u, N('#5D5690', '#38316E'), INK, N('#8A82C0', '#5F56A8'));
  // the display: its own small board on four posts, dark glass, a lit panel
  o = S.oled; var scr; (function () { var x = o.x - o.w / 2, y = o.y - o.h / 2, w = o.w, h = o.h; shade(rrect(x, y, w, h + 8 * u, 10 * u), 14, 17); q_p(near, rrect(x, y + 4 * u, w, h + 4 * u, 10 * u), N('#3B4FA0', '#141A4C')); q_p(near, rrect(x, y, w, h, 10 * u), q_lin(near, x, y, x + w, y + h, [[0, N('#7E9BEA', '#4259B4')], [1, N('#5F7CD2', '#2E4192')]])); q_k(near, rrect(x + 1.4 * u, y + 1.4 * u, w - 2.8 * u, h - 2.8 * u, 9 * u), N('#B4C6F8', '#6D86DC'), 1.4 * u, 'opacity="0.8"'); [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (c) { var X = x + 14 * u + c[0] * (w - 28 * u), Y = y + 14 * u + c[1] * (h - 28 * u); q_p(near, circ(X, Y, 9 * u), GO); q_p(near, circ(X, Y + 1 * u, 6.6 * u), MEK); q_p(near, circ(X, Y, 6.2 * u), MET); q_k(near, seg(X - 3 * u, Y - 2 * u, X + 3 * u, Y + 2 * u), MEK, 1.8 * u); });
    var pp = ''; for (i = 0; i < 4; i++) pp += circ(o.x + (i - 1.5) * 17 * u, y + 13 * u, 5 * u); q_p(near, pp, GO); var gx = x + 12 * u, gy = y + 30 * u, gw2 = w - 24 * u, gh2 = h - 58 * u; q_p(near, rrect(gx, gy + 2 * u, gw2, gh2 + 3 * u, 4 * u), N('#33448C', '#0C1034')); q_p(near, rrect(gx, gy, gw2, gh2, 4 * u), '#1A1840'); q_p(near, rrect(gx + 7 * u, gy + 6 * u, gw2 - 14 * u, gh2 - 12 * u, 2 * u), '#110F2E'); q_p(near, poly([[gx + gw2 * 0.4, y + h - 27 * u], [gx + gw2 * 0.6, y + h - 27 * u], [gx + gw2 * 0.57, y + h - 12 * u], [gx + gw2 * 0.43, y + h - 12 * u]]), N('#E0A24A', '#B47C38')); q_k(near, [0, 1, 2, 3, 4, 5].map(function (i) { return seg(gx + gw2 * (0.445 + i * 0.022), y + h - 26 * u, gx + gw2 * (0.445 + i * 0.022), y + h - 13 * u); }).join(''), N('#B97D2C', '#875A26'), 1 * u); scr = [gx + 9 * u, gy + 8 * u, gw2 - 18 * u, gh2 - 16 * u];
    if (!ANIM) { var e = compsci_type(scr[0], scr[1], scr[2], scr[3], 999, function (a, b, c, d, f) { q_p(near, rrect(a, b, c, d, d * 0.3), f); }, function (s, a, b, d) { q_k(near, m2_glyph(s, a, b, d), '#C9CEF6', 1.5 * u); }); q_p(near, rect(e[0] + 3 * u, e[1] - 6 * u, 2.4 * u, 11 * u), '#FFFFFF'); if (dk) q_glow(near, o.x, o.y, w * 0.72, '#7FA8FF', 0.2); }
    q_p(near, poly([[gx + gw2 * 0.62, gy + 1], [gx + gw2 * 0.8, gy + 1], [gx + gw2 * 0.56, gy + gh2 - 1], [gx + gw2 * 0.38, gy + gh2 - 1]]), sw, 'opacity="0.05"'); })();
  ['#F0647E', '#4A4470', '#FFC94F', '#55BFD2'].forEach(function (c, i) { var a = [o.x + (i - 1.5) * 17 * u, o.y - o.h / 2 + 13 * u], b = [S.hdr.x + (i - 1.5) * 17 * u, S.hdr.y], d; if (dk) c = mix(c, '#141138', i === 1 ? 0.5 : 0.18); if (ph) d = 'M' + PT(a[0], a[1]) + 'C' + PT(a[0] + 4 * u, a[1] - (62 + i * 3) * u) + ' ' + PT(b[0] - (40 - i * 7) * u, b[1] - (76 - i * 7) * u) + ' ' + PT(b[0], b[1] - 14 * u); else d = 'M' + PT(a[0], a[1]) + 'C' + PT(a[0] + 4 * u, a[1] - (78 + i * 5) * u) + ' ' + PT(b[0] - (40 - i * 7) * u, b[1] - (92 - i * 9) * u) + ' ' + PT(b[0], b[1] - 14 * u); q_k(near, d, SH, 6 * u, 'transform="translate(' + n1(6 * u) + ' ' + n1(8 * u) + ')"'); q_k(near, d, mix(c, '#2A2050', 0.35), 6 * u); q_k(near, d, c, 3.8 * u, 'transform="translate(-0.6 -0.4)"'); [a, b].forEach(function (p, z) { q_p(near, rrect(p[0] - 6 * u, p[1] - 17 * u, 12 * u, 25 * u, 2 * u), N('#3F376E', '#17123A')); q_p(near, rrect(p[0] - 6 * u, p[1] - 17 * u, 12 * u, 20 * u, 2 * u), N('#5D5690', '#3A3372')); q_p(near, rect(p[0] - 1.6 * u, p[1] - 11 * u, 3.2 * u, 8 * u), GO); }); });
  // the rubber duck that listens while you look for the bug
  o = S.duck; (function () { var x = o.x, y = o.y, s = o.w / 2, D = dk ? ['#C8902C', '#F0BE48', '#F6CA60'] : ['#E8AC2E', '#FFD24F', '#FFDC70']; q_p(near, ell(x + 8 * u, y + s * 0.86, s * 1.16, s * 0.36), SH); q_p(near, 'M' + PT(x - s * 1.08, y - s * 0.3) + 'C' + PT(x - s * 1.16, y + s * 0.7) + ' ' + PT(x - s * 0.5, y + s * 0.92) + ' ' + PT(x + s * 0.12, y + s * 0.9) + 'C' + PT(x + s * 0.9, y + s * 0.88) + ' ' + PT(x + s * 1.08, y + s * 0.3) + ' ' + PT(x + s * 0.82, y - s * 0.1) + 'C' + PT(x + s * 0.5, y - s * 0.34) + ' ' + PT(x - s * 0.5, y + s * 0.2) + ' ' + PT(x - s * 1.08, y - s * 0.3) + 'Z', D[1]); q_p(near, 'M' + PT(x - s * 1.0, y + s * 0.26) + 'C' + PT(x - s * 0.8, y + s * 0.9) + ' ' + PT(x - s * 0.3, y + s * 0.92) + ' ' + PT(x + s * 0.12, y + s * 0.9) + 'C' + PT(x + s * 0.8, y + s * 0.88) + ' ' + PT(x + s * 1.02, y + s * 0.44) + ' ' + PT(x + s * 0.92, y + s * 0.1) + 'C' + PT(x + s * 0.6, y + s * 0.74) + ' ' + PT(x - s * 0.4, y + s * 0.78) + ' ' + PT(x - s * 1.0, y + s * 0.26) + 'Z', D[0]); q_p(near, 'M' + PT(x - s * 0.62, y + s * 0.2) + 'Q' + PT(x - s * 0.1, y + s * 0.62) + ' ' + PT(x + s * 0.4, y + s * 0.26) + 'Q' + PT(x + s * 0.06, y + s * 0.02) + ' ' + PT(x - s * 0.62, y + s * 0.2) + 'Z', D[2]); q_p(near, circ(x + s * 0.4, y - s * 0.46, s * 0.54), D[1]); q_p(near, 'M' + PT(x + s * 0.02, y - s * 0.1) + 'Q' + PT(x + s * 0.5, y + s * 0.26) + ' ' + PT(x + s * 0.9, y - s * 0.24) + 'Q' + PT(x + s * 0.5, y - s * 0.02) + ' ' + PT(x + s * 0.02, y - s * 0.1) + 'Z', D[0]); q_p(near, ell(x + s * 0.24, y - s * 0.72, s * 0.2, s * 0.12), D[2]); q_p(near, 'M' + PT(x + s * 0.84, y - s * 0.58) + 'Q' + PT(x + s * 1.34, y - s * 0.5) + ' ' + PT(x + s * 1.24, y - s * 0.3) + 'Q' + PT(x + s * 1.0, y - s * 0.18) + ' ' + PT(x + s * 0.8, y - s * 0.3) + 'Z', N('#F48A3C', '#D9742F')); q_k(near, 'M' + PT(x + s * 0.86, y - s * 0.4) + 'Q' + PT(x + s * 1.06, y - s * 0.34) + ' ' + PT(x + s * 1.24, y - s * 0.4), N('#C9622A', '#A04C20'), 1.3 * u); q_p(near, circ(x + s * 0.6, y - s * 0.58, s * 0.085), '#3A2A30'); q_p(near, circ(x + s * 0.575, y - s * 0.61, s * 0.03), sw); })();
  // screw holes at the corners of the board
  (ph ? [[0.06, 0.5]] : [[0.415, 0.05], [0.985, 0.05], [0.68, 0.955]]).forEach(function (q) { var x = W * q[0], y = H * q[1]; q_p(mid, circ(x, y, 17 * u), GO); q_k(mid, circ(x, y, 17 * u), GD, 1.2 * u); q_p(near, circ(x + 2 * u, y + 3 * u, 12 * u), SH); q_p(near, circ(x, y + 1.4 * u, 11.6 * u), MEK); q_p(near, circ(x, y, 11 * u), MET); q_k(near, seg(x - 5 * u, y - 5 * u, x + 5 * u, y + 5 * u) + seg(x + 5 * u, y - 5 * u, x - 5 * u, y + 5 * u), MEK, 2.6 * u); });
  if (ANIM) { ANIM.lanes = lanes; ANIM.vis = vis; ANIM.leds = leds; ANIM.scr = scr; ANIM.ram = [S.d1.bar, S.d2.bar]; ANIM.fan = [S.fan.x, S.fan.y, S.fan.r]; ANIM.cpu = [S.cpu.x, S.cpu.y, S.cpu.w / 2]; ANIM.pwr = [pw.x, pw.y]; ANIM.u = u; }
  return {sky: sky, far: far, mid: mid, near: near};
};

// 2. Gear Works
var UIC = {"balloons":{"L":["#2F6E9E","#1E4A73","rgba(255,255,255,0.84)","#1B2B3A","#566878","#B8483A","#B8483A","#C9692E","#FFFFFF"],"D":["#2A2556","#16132F","rgba(26,22,50,0.78)","#F3EEFA","#B5ABCB","#F2A25C","#F2A25C","#F7C27A","#1D1733"]}};
var PAL = {};
function hexA(c, a) { if (!/^#[0-9A-Fa-f]{6}$/.test(c)) return c; var n = parseInt(c.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
function buildScene(theme, mode, device) {
  var desk = device !== 'phone', W = desk ? 1280 : 390, H = desk ? 800 : 844, bw = desk ? W - 80 : W, bh = H, dk = mode === 'dark';
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var fn = SCENES[theme] || SCENES.balloons, s = fn(bw, bh, dk, SR(seed + (desk ? 7 : 13))), u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0);
  return {W: W, H: H, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: (-40) + ' ' + (-40) + ' ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf,
       ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'} :
       {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)', sh: dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', mode: dk ? 'DARK' : 'LIGHT'}};
}


// engines_seed.js
var ENGINES = {};
// How many pixels one unit of the scene covers on this screen (the app says so before it makes an engine). The pictures an engine
// draws once and then moves about are made at least that fine: made coarser, they looked blurry on sharp and on big screens
var PXS = 2;
function setScale(s) { PXS = Math.max(1, Math.min(4, s || 2)); }
function hiK(k) { return Math.max(k || 1, PXS); }
function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  // animation engines

function m2_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function m2_env(T, a, b, c, d) { if (T < a || T > d) return 0; if (T < b) return m2_ease((T - a) / (b - a)); if (T <= c) return 1; return 1 - m2_ease((T - c) / (d - c)); }
// A soft round glow sprite (drawn once), stamped with drawImage
function m2_spr(col, r) { var c = document.createElement('canvas'), S = Math.ceil(r * 2 * hiK(1.5)); c.width = c.height = S; var g = c.getContext('2d'), gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); gr.addColorStop(0, col); gr.addColorStop(0.35, col.replace(/[\d.]+\)$/, function (m) { return (parseFloat(m) * 0.45) + ')'; })); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = gr; g.fillRect(0, 0, S, S); c._r = r; return c; }
function m2_stamp(c, sp, x, y, r) { c.drawImage(sp, x - r, y - r, r * 2, r * 2); }
function m2_at(P, s) { var L = P.L, p = P.p; s = Math.max(0, Math.min(L[L.length - 1], s)); var i = 1; while (i < L.length - 1 && L[i] < s) i++; var f = (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f]; }

// Code Night: data pulses run along the traces, LEDs blink, code glyphs hover

UIC.compsci = {L: ['#2F8A72', '#1D5E4D', 'rgba(255,255,255,0.84)', '#12302A', '#4D6B63', '#1B7F66', '#1B7F66', '#25967A', '#FFFFFF'], D: ['#123544', '#081B24', 'rgba(10,30,40,0.78)', '#E3F6F3', '#9CC2BC', '#5FE6D2', '#5FE6D2', '#9AF0E2', '#062027']};

// Gear Works: gears turn slowly and mesh, a little steam engine ticks over

ENGINES.compsci = function (A, v, dk) {
  var W = v.bw, H = v.bh, u = A.u, S = A.scr, F = A.fan, R = F[2], rot = 0, spd = 1, mom = -99, pulses = [], blades = [], i, vis = new Path2D(A.vis), chars = 0, hold = 0, act = 0, B = {};
  for (i = 0; i < 7; i++) blades.push(new Path2D(compsci_blade(R * 0.3, R * 0.95, i / 7 * 6.283)));
  ['{', '}'].forEach(function (s) { B[s] = new Path2D(m2_glyph(s, 0, 0, 1)); }); var len = 0; compsci_CODE.forEach(function (l) { l[1].forEach(function (t) { len += t[0]; }); len += 2; });
  var ts = S[2] * 0.128, tw = m2_textW('LEVEL UP', ts, 3), up = new Path2D(m2_text('LEVEL UP', S[0] + S[2] / 2 - tw / 2, S[1] + S[3] * 0.27, ts, 0, null, 3).d);
  var cols = dk ? ['#8FF5E4', '#FFB0D8', '#FFE08A', '#CDBBFF'] : ['#FFFFFF', '#FF6FA8', '#FFB836', '#7B5CE0'], glow = cols.map(function (c) { return m2_spr(c.replace(/^#(..)(..)(..)$/, function (m, a, b, d) { return 'rgba(' + parseInt(a, 16) + ',' + parseInt(b, 16) + ',' + parseInt(d, 16) + ',' + (dk ? 0.7 : 0.5) + ')'; }), 14 * u); }), RG = ['rgba(127,240,220,0.5)', 'rgba(127,176,255,0.5)', 'rgba(190,150,255,0.5)', 'rgba(255,150,205,0.5)'].map(function (c) { return m2_spr(c, 60 * u); }), lg = ['rgba(95,240,180,0.7)', 'rgba(255,205,100,0.7)', 'rgba(255,120,170,0.7)'].map(function (c) { return m2_spr(c, 16 * u); }), wht = m2_spr(dk ? 'rgba(150,170,255,0.5)' : 'rgba(255,255,255,0.7)', 120 * u);
  function T(l) { return l.L[l.L.length - 1]; } var long = A.lanes.filter(function (l) { return T(l) > 60 * u; });
  function add() { var l = long[Math.floor(Math.random() * long.length)]; pulses.push({l: l, s: 0, v: (90 + Math.random() * 70) * u, c: Math.floor(Math.random() * 4), back: Math.random() < 0.4}); }
  for (i = 0; i < 7; i++) { add(); pulses[i].s = Math.random() * T(pulses[i].l); }
  function boxes(c) { return function (x, y, w, h, col) { c.fillStyle = col; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, h * 0.3); else c.rect(x, y, w, h); c.fill(); }; }
  return {
    step: function (dt, t, f) {
      var M = t - mom, on = m2_env(M, 0, 0.8, 4.6, 6.2); spd += ((1 + on * 2.2) - spd) * Math.min(1, dt * 2); rot += dt * spd * 2.6 * f.s; if (rot > 6283) rot -= 6283;
      pulses.forEach(function (p) { p.s += p.v * dt * f.s * (1 + on * 1.6); }); pulses = pulses.filter(function (p) { return p.s < T(p.l); }); while (pulses.length < 7 + Math.round(on * 16)) add();
      if (chars < len) chars = Math.min(len, chars + dt * 7 * f.s); else { hold += dt * f.s; if (hold > 7) { hold = 0; chars = 0; } } act += dt * f.s;
    },
    draw: function (ca, cb, t, f) {
      var M = t - mom, on = m2_env(M, 0, 0.8, 4.6, 6.2), rad = M >= 0 && M < 6.4 ? m2_ease(M / 1.5) * Math.hypot(W, H) : 0, j;
      // power runs out along the tracks from the plug; the parts lie over it
      if (on > 0) { ca.save(); ca.beginPath(); ca.arc(A.pwr[0], A.pwr[1], rad, 0, 7); ca.clip(); ca.lineCap = ca.lineJoin = 'round'; ca.globalAlpha = on * (dk ? 0.28 : 0.4); ca.strokeStyle = dk ? '#7FE8FF' : '#FFFFFF'; ca.lineWidth = 9 * u; ca.stroke(vis); ca.globalAlpha = on; ca.strokeStyle = dk ? '#9FF6EA' : '#FF86B8'; ca.lineWidth = 3.4 * u; ca.stroke(vis); ca.strokeStyle = '#FFFFFF'; ca.lineWidth = 1 * u; ca.stroke(vis); ca.restore(); }
      pulses.forEach(function (p) { var l = p.l, L = T(l), s = p.back ? L - p.s : p.s, a = Math.min(1, p.s / 14, (L - p.s) / 14); if (l.hid.some(function (h) { return s > h[0] && s < h[1]; })) return; var q = m2_at(l, s); ca.globalAlpha = a; m2_stamp(ca, glow[p.c], q[0], q[1], 14 * u); ca.strokeStyle = cols[p.c]; ca.lineWidth = 3.4 * u; ca.lineCap = 'round'; ca.beginPath(); for (j = 0; j < 4; j++) { var d = s + (p.back ? 1 : -1) * j * 5 * u; if (d < 0 || d > L || l.hid.some(function (h) { return d > h[0] && d < h[1]; })) break; var z = m2_at(l, d); if (j) ca.lineTo(z[0], z[1]); else ca.moveTo(z[0], z[1]); } ca.stroke(); }); ca.globalAlpha = 1;
      // fan
      cb.save(); cb.translate(F[0], F[1]); cb.save(); cb.rotate(rot); blades.forEach(function (b) { cb.fillStyle = dk ? '#7C82B8' : '#C9D0E6'; cb.fill(b); }); cb.strokeStyle = dk ? 'rgba(200,206,255,0.32)' : 'rgba(255,255,255,0.45)'; cb.lineWidth = 1.8 * u; cb.beginPath(); for (j = 0; j < 7; j++) { var a = j / 7 * 6.283; cb.moveTo(Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3); cb.quadraticCurveTo(Math.cos(a + 0.06) * R * 0.7, Math.sin(a + 0.06) * R * 0.7, Math.cos(a + 0.44) * R * 0.94, Math.sin(a + 0.44) * R * 0.94); } cb.stroke(); cb.restore(); cb.fillStyle = dk ? '#4A4E84' : '#8C93B4'; cb.beginPath(); cb.arc(0, 0, R * 0.34, 0, 7); cb.fill(); cb.fillStyle = dk ? '#A7ADD8' : '#F4F6FC'; cb.beginPath(); cb.arc(-u, -u, R * 0.3, 0, 7); cb.fill(); cb.strokeStyle = dk ? '#F26AA2' : '#FF8DB4'; cb.lineWidth = 3.4 * u; cb.beginPath(); cb.arc(-u, -u, R * 0.17, 0, 7); cb.stroke(); cb.restore();
      // the display
      if (on > 0.02 && M < 6.2) { var k = m2_ease((M - 0.4) / 1.4); cb.fillStyle = '#110F2E'; cb.fillRect(S[0], S[1], S[2], S[3]); cb.globalAlpha = on; cb.fillStyle = '#3A3F7C'; boxes(cb)(S[0] + S[2] * 0.14, S[1] + S[3] * 0.68, S[2] * 0.72, S[3] * 0.11, '#34386E'); if (k > 0.03) boxes(cb)(S[0] + S[2] * 0.14, S[1] + S[3] * 0.68, S[2] * 0.72 * k, S[3] * 0.11, '#5FE0B0'); if (k > 0.98) { cb.lineCap = cb.lineJoin = 'round'; cb.strokeStyle = '#FF8FC0'; cb.lineWidth = Math.max(1.6, ts * 0.17); cb.stroke(up); } cb.globalAlpha = 1; }
      else { cb.fillStyle = '#110F2E'; cb.fillRect(S[0], S[1], S[2], S[3]); cb.globalAlpha = hold > 6.4 ? Math.max(0, 1 - (hold - 6.4) / 0.5) : 1; var e = compsci_type(S[0], S[1], S[2], S[3], Math.floor(chars), boxes(cb), function (s, x, y, d) { cb.save(); cb.translate(x, y); cb.scale(d, d); cb.strokeStyle = '#C9CEF6'; cb.lineWidth = 1.5 * u / d; cb.lineCap = 'round'; cb.stroke(B[s]); cb.restore(); }); if (chars < len || Math.floor(act * 1.8) % 2) { cb.fillStyle = '#FFFFFF'; if (chars >= 1) cb.fillRect(e[0] + 2 * u, e[1] - 6 * u, 2.4 * u, 11 * u); } cb.globalAlpha = 1; }
      // lights: the row of LEDs counts up, the memory strips breathe
      var n = on > 0.05 ? Math.ceil(m2_ease((M - 0.3) / 1.6) * 8) : 2 + Math.floor(Math.abs(Math.sin(act * 0.9) + 0.6 * Math.sin(act * 2.3)) * 3); A.leds.forEach(function (l, i) { if (i >= n) return; m2_stamp(cb, lg[i < 5 ? 0 : i < 7 ? 1 : 2], l[0], l[1], 15 * u * (dk ? 1 : 0.8)); cb.fillStyle = l[2]; cb.fillRect(l[0] - 2.6 * u, l[1] - 3.6 * u, 5.2 * u, 7.2 * u); });
      if (dk || on > 0) { cb.save(); cb.globalCompositeOperation = dk ? 'lighter' : 'source-over'; A.ram.forEach(function (b, z) { for (j = 0; j < 4; j++) { var g = 0.5 + 0.5 * Math.sin(act * 1.1 - j * 1.2 - z * 0.7); cb.globalAlpha = Math.min(1, (dk ? 0.34 + 0.3 * g : 0) + on * (0.3 + 0.4 * g)); m2_stamp(cb, RG[j], b[0], b[1] + b[2] * (0.12 + j * 0.25), 58 * u); } }); if (dk) { cb.globalAlpha = 0.34 + 0.06 * Math.sin(act); m2_stamp(cb, wht, S[0] + S[2] / 2, S[1] + S[3] / 2, S[2] * 0.75); } cb.restore(); }
    },
    finish: function (t) { mom = t; }
  };
};

// - Gear Works life
function setAnim(a) { ANIM = a; }
// buildScene at any size
// ---- founder themes: made by scripts/founder-scenes.js from pack-src/founder-scenes (don't edit by hand) ----
function buildSceneAt(theme, dk, bw, bh, desk) {
  var seed = 0; for (var i = 0; i < theme.length; i++) seed = seed * 31 + theme.charCodeAt(i);
  var s = SCENES[theme](bw, bh, dk, SR(seed + (desk ? 7 : 13)));
  var u = UIC[theme] ? UIC[theme][dk ? 'D' : 'L'] : null, pp = !u && PAL[theme] ? PAL[theme][dk ? 'D' : 'L'] : null;
  if (!u && !pp) u = UIC.balloons.L;
  var none = Lay(0), sh = dk ? '0 8px 28px rgba(0,0,0,0.35)' : '0 8px 28px rgba(30,40,60,0.12)', ln = dk ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,50,0.10)';
  return {W: bw, H: bh, bw: bw, bh: bh, desk: desk, phone: !desk, sky: s.sky, far: s.far, mid: s.mid, near: s.near, refl: s.refl || none,
    band: s.band ? {top: Math.round(s.band.top), h: Math.round(bh - s.band.top) + 2, bg: s.band.bg} : {top: 0, h: 0, bg: 'transparent'},
    vbPad: '-40 -40 ' + (bw + 80) + ' ' + (bh + 80), vb: '0 0 ' + bw + ' ' + bh, pw: bw + 80, phh: bh + 80,
    c: pp ? {spine: pp.spine, sf: hexA(pp.sf, dk ? 0.8 : 0.86), ink: pp.ink, mu: pp.mu, ac: pp.ac, bt: pp.bt, bf: pp.bf, ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'} :
      {spine: 'linear-gradient(180deg,' + u[0] + ',' + u[1] + ')', sf: u[2], ink: u[3], mu: u[4], ac: u[5], bt: 'linear-gradient(135deg,' + u[6] + ',' + u[7] + ')', bf: u[8], ln: ln, sh: sh, mode: dk ? 'DARK' : 'LIGHT'}};
}
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, setScale: setScale, UIC: UIC};
})()];
var SCENES = {}, ENGINES = {}, UIC = {}, owner = {};
libs.forEach(function (l, i) { var id = ["ocean","sunset","galaxy","forest","sakura","japan","italy","nursing","compsci"][i]; SCENES[id] = l.SCENES[id]; if (l.ENGINES[id]) ENGINES[id] = l.ENGINES[id]; if (l.UIC[id]) UIC[id] = l.UIC[id]; owner[id] = l; });
return {SCENES: SCENES, ENGINES: ENGINES, UIC: UIC, setAnim: function (a) { libs.forEach(function (l) { l.setAnim(a); }); }, setScale: function (s) { libs.forEach(function (l) { l.setScale(s); }); },
  buildScene: function (t) { return owner[t].buildScene.apply(null, arguments); }, buildSceneAt: function (t) { return owner[t].buildSceneAt.apply(null, arguments); }};
})();
