/* Studyboard scenes for the website's showcased themes only (ocean, sunset, galaxy, forest, sakura, japan, italy, nursing, compsci). Made by scripts/theme-packs.js --website. */
const SCN20 = (function () {
var libs = [(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function circ(x, y, r) { return 'M' + PT(x - r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + n1(2 * r) + ' 0 a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + n1(-2 * r) + ' 0 '; }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(2 * rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(-2 * rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function pline(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' '; }
function rotp(pts, cx, cy, ang) { var a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(function (p) { return [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]; }); }
function rotEll(x, y, rx, ry, ang) { var pts = []; for (var i = 0; i < 22; i++) { var t = i / 22 * Math.PI * 2; pts.push([rx * Math.cos(t), ry * Math.sin(t)]); } return poly(rotp(pts, x, y, ang)); }
function leaf(x, y, len, w, ang) { var pts = [], i; for (i = 0; i <= 12; i++) { var t = i / 12; pts.push([t * len, w * Math.sin(Math.PI * t) * (1 - 0.35 * t)]); } for (i = 11; i > 0; i--) { var u = i / 12; pts.push([u * len, -w * 0.7 * Math.sin(Math.PI * u) * (1 - 0.35 * u)]); } return poly(rotp(pts, x, y, ang)); }
function rect(x, y, w, h) { return 'M' + PT(x, y) + ' h' + n1(w) + ' v' + n1(h) + ' h' + n1(-w) + ' Z '; }
function seg(x1, y1, x2, y2) { return 'M' + PT(x1, y1) + ' L' + PT(x2, y2) + ' '; }
function spread(x0, y0, w, h, cw, ch, rnd, jit) { var nx = Math.max(1, Math.round(w / cw)), ny = Math.max(1, Math.round(h / ch)), gx = w / nx, gy = h / ny, out = []; for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var sh = (j % 2) ? gx * 0.25 : -gx * 0.25; out.push({x: x0 + (i + 0.5) * gx + sh * 0.6 + (rnd() - 0.5) * gx * jit, y: y0 + (j + 0.5) * gy + (rnd() - 0.5) * gy * jit, r: rnd(), q: rnd(), k: rnd(), i: i, j: j}); } return out; }
function E() { return {d: '', c: 'none'}; }
function S() { return {d: '', c: 'none', w: 1}; }
// Fills a..h, then the extra fills i..p (drawn after h, before the strokes), then strokes s and t
function Lay(blur) { return {blur: blur, a: E(), b: E(), c: E(), d: E(), e: E(), f: E(), g: E(), h: E(), i: E(), j: E(), k: E(), l: E(), m: E(), n: E(), o: E(), p: E(), s: S(), t: S()}; }
function add(L, k, d, c) { L[k].d += d; if (c) L[k].c = c; }
function stk(L, k, d, c, w) { L[k].d += d; if (c) L[k].c = c; if (w) L[k].w = w; }

var ANIM = null;
var SCENES = {};


// scenes_b1.js
function b1_bird(x, y, s) { return 'M' + PT(x - 7 * s, y - 3 * s) + ' Q' + PT(x - 3 * s, y - 5 * s) + ' ' + PT(x, y) + ' Q' + PT(x + 3 * s, y - 5 * s) + ' ' + PT(x + 7 * s, y - 3 * s) + ' '; }
function b1_cloud(x, y, s) { return ell(x, y, 70 * s, 16 * s) + ell(x - 28 * s, y - 9 * s, 34 * s, 18 * s) + ell(x + 20 * s, y - 13 * s, 40 * s, 22 * s); }
function b1_sail(x, y, s) { return {hull: poly([[x - 22 * s, y], [x + 22 * s, y], [x + 15 * s, y + 7 * s], [x - 15 * s, y + 7 * s]]) + rect(x - 0.8 * s, y - 48 * s, 1.6 * s, 48 * s),
  sail: poly([[x + 2 * s, y - 4 * s], [x + 2 * s, y - 46 * s], [x + 21 * s, y - 4 * s]]) + poly([[x - 2 * s, y - 4 * s], [x - 2 * s, y - 40 * s], [x - 17 * s, y - 4 * s]])}; }

// 1. Ocean Waves
SCENES.ocean = function (W, H, dk, rnd) {
  var ph = H > W, hz = H * (ph ? 0.5 : 0.4), far = Lay(14), refl = Lay(3), mid = Lay(1), near = Lay(0), p1 = Math.round(hz / H * 100);
  var sky = dk ? 'linear-gradient(180deg,#051318 0%,#0B2830 ' + Math.round(p1 * 0.6) + '%,#1E4C55 ' + p1 + '%,#071C21 100%)' : 'linear-gradient(180deg,#8ECDDA 0%,#C6E8EE ' + Math.round(p1 * 0.62) + '%,#F5F0E2 ' + p1 + '%,#EEF7F8 100%)';
  var sea = dk ? 'linear-gradient(180deg,#1C4E58 0%,#0F3743 22%,#092631 60%,#061A21 100%)' : 'linear-gradient(180deg,#A6D8DC 0%,#62B6C2 22%,#23899B 62%,#0E6878 100%)';
  var sx = W * (ph ? 0.3 : 0.7), sy = hz - (ph ? 50 : H * 0.14);
  function b1_offDisk(c, sc, r) { return Math.abs(c.x - sx) > 100 * sc + r + 6 || Math.abs(c.y - sy) > 30 * sc + r + 6; }
  if (dk) { add(far, 'a', circ(sx, sy, 80), 'rgba(210,240,240,0.28)'); add(mid, 'e', circ(sx, sy, 22), '#EAF6F2');
    var stars = spread(0, 0, W, hz - 10, 42, 42, rnd, 1), cls = [];
    spread(0, 20, W, hz * 0.7, 380, 160, rnd, 0.8).forEach(function (c) { var sc = 0.9 + c.r * 0.5; if (c.q < 0.6 && b1_offDisk(c, sc, 22)) { cls.push([c.x, c.y, sc]); add(far, 'b', b1_cloud(c.x, c.y, sc), 'rgba(60,110,120,0.3)'); } });
    stars.forEach(function (c) { if (c.q >= 0.55) return; for (var j = 0; j < cls.length; j++) { var dx = (c.x - cls[j][0]) / (95 * cls[j][2]), dy = (c.y - cls[j][1] + 8 * cls[j][2]) / (34 * cls[j][2]); if (dx * dx + dy * dy < 1) return; } add(mid, 'a', circ(c.x, c.y, 0.6 + c.r * 1.1), 'rgba(235,250,250,0.85)'); }); }
  else { add(far, 'a', circ(sx, sy, 110), 'rgba(255,242,205,0.95)'); add(mid, 'e', circ(sx, sy, 34), '#FFF8E4');
    spread(0, 10, W, hz * 0.8, 360, 150, rnd, 0.8).forEach(function (c) { var sc = 0.8 + c.r * 0.6; if (c.q < 0.8 && b1_offDisk(c, sc, 34)) add(far, 'b', b1_cloud(c.x, c.y, sc), 'rgba(255,255,255,0.9)'); }); }
  var lx = W * (ph ? 0.82 : 0.9), R = ph ? 80 : 130, hh = ph ? 22 : 30, isl = [];
  for (var i = 0; i <= 24; i++) { var u = i / 24 * 2 - 1; isl.push([lx + u * R, hz + 1 - hh * Math.pow(1 - u * u, 0.8) * (1 + 0.12 * Math.sin(u * 9))]); }
  add(mid, 'b', poly(isl), dk ? '#0A2229' : '#5E8E86');
  var tr = ''; for (i = 0; i < 7; i++) { var tx = lx - R * 0.6 + i * R * 0.18, ty = hz - hh * Math.pow(1 - Math.pow((tx - lx) / R, 2), 0.8) + 3; tr += circ(tx, ty - 5, 6 + rnd() * 4); }
  // the lighthouse stands on the island among its trees: drawn after the ground, before the trees and a rocky plinth that hide its foot
  var s = ph ? 0.56 : 1, bx = lx + R * 0.25, bu = (bx - lx) / R, by = hz + 1 - hh * Math.pow(1 - bu * bu, 0.8) * (1 + 0.12 * Math.sin(bu * 9)) - 2 * s, th = 62 * s;
  add(mid, 'l', tr, dk ? '#0C2A30' : '#4D7C70'); add(mid, 'm', poly([[bx - 16 * s, by + 8 * s], [bx - 12 * s, by - 2 * s], [bx - 6 * s, by - 6 * s], [bx + 1 * s, by - 7 * s], [bx + 8 * s, by - 5 * s], [bx + 14 * s, by - 1 * s], [bx + 18 * s, by + 8 * s]]), dk ? '#0C2A30' : '#4D7C70');
  add(mid, 'i', poly([[bx - 8 * s, by], [bx + 8 * s, by], [bx + 5.5 * s, by - th], [bx - 5.5 * s, by - th]]) + rect(bx - 8 * s, by - th - 3 * s, 16 * s, 3 * s), dk ? '#B9C8C8' : '#FBF8F0');
  add(mid, 'j', poly([[bx - 7.4 * s, by - th * 0.3], [bx + 7.4 * s, by - th * 0.3], [bx + 6.8 * s, by - th * 0.5], [bx - 6.8 * s, by - th * 0.5]]) + poly([[bx - 6.3 * s, by - th * 0.7], [bx + 6.3 * s, by - th * 0.7], [bx + 5.8 * s, by - th * 0.88], [bx - 5.8 * s, by - th * 0.88]]) + poly([[bx - 7 * s, by - th - 12 * s], [bx + 7 * s, by - th - 12 * s], [bx, by - th - 20 * s]]), dk ? '#8E3A3A' : '#D8574E');
  add(mid, 'k', rect(bx - 4.5 * s, by - th - 12 * s, 9 * s, 9 * s), dk ? '#FFE9A8' : '#F6E6B8');
  if (dk) { var lyy = by - th - 7 * s; add(far, 'c', circ(bx, lyy, 40), 'rgba(255,230,160,0.55)');
    if (ANIM) ANIM.beam = {x: bx, y: lyy, L: W * 0.45}; else add(far, 'd', poly([[bx, lyy - 3], [bx - W * 0.45, lyy - 40], [bx - W * 0.45, lyy + 30], [bx, lyy + 3]]), 'rgba(255,235,180,0.09)'); }
  if (ANIM) { ANIM.hz = hz; ANIM.n = ph ? 13 : 10; ANIM.sun = [sx, sy]; ANIM.isl = [lx, R]; }
  var n = ph ? 13 : 10, rows = [], step = 8;
  for (var k = 0; k <= n + 2; k++) { var t = k / n, y0 = hz + (H - hz) * Math.pow(t, 1.5) + 2, A = 1 + t * 5 + t * t * 9, wl = 22 + t * 90, p0 = rnd() * 6, p2 = rnd() * 6, pts = [];
    for (var x = -40; x <= W + 40; x += step) pts.push([x, y0 + A * Math.sin(x / wl + p0) + A * 0.45 * Math.sin(x / (wl * 0.47) + p2) + A * 0.3 * Math.sin(x / (wl * 2.3) + p0 * 2)]);
    rows.push({t: t, y: y0, A: A, pts: pts}); }
  var face = '', back = '', capsF = '', capsN = '', lace = '';
  rows.forEach(function (r, k) { if (k === 0 || k > n) return; var nx = rows[k + 1].pts, pv = rows[k - 1].pts, sp = rows[k + 1].y - r.y, top = [], bot = [], bt = [], bb = [], run = [], caps = '';
    r.pts.forEach(function (p, j) { var yb = Math.min(p[1] + sp * 0.62, nx[j][1]); top.push(p); bot.unshift([p[0], Math.max(p[1], yb)]);
      var ya = Math.max(p[1] - sp * 0.3, pv[j][1]); bt.push([p[0], Math.min(ya, p[1])]); bb.unshift(p);
      var hi = p[1] < r.y - r.A * 0.25 && p[1] < nx[j][1] - 1; if (hi) run.push(p); else { if (run.length > 1) caps += pline(run); run = []; } });
    if (run.length > 1) caps += pline(run);
    face += poly(top.concat(bot)); back += poly(bt.concat(bb));
    if (r.t < 0.45) capsF += caps; else { capsN += caps; if (r.t > 0.5) spread(0, r.y - 4, W, 8, 70 - r.t * 20, 8, rnd, 1).forEach(function (c) { if (c.q < 0.35) { var jj = Math.max(0, Math.min(r.pts.length - 1, Math.round((c.x + 40) / step))); if (r.pts[jj][1] < r.y - r.A * 0.3) lace += ell(c.x, r.pts[jj][1] + 2 + c.r * 3, 1.5 + r.t * 2.5, 1 + r.t); } }); } });
  if (!ANIM) { add(mid, 'f', back, dk ? 'rgba(120,200,210,0.09)' : 'rgba(255,255,255,0.2)');
  add(mid, 'g', face, dk ? 'rgba(0,8,14,0.22)' : 'rgba(6,74,92,0.12)');
  stk(mid, 's', capsF, dk ? 'rgba(170,230,235,0.35)' : 'rgba(255,255,255,0.7)', 1.1);
  stk(near, 's', capsN, dk ? 'rgba(170,230,235,0.42)' : 'rgba(255,255,255,0.8)', 2.2);
  add(near, 'h', lace, dk ? 'rgba(170,230,235,0.35)' : 'rgba(255,255,255,0.7)'); }
  var gl = '', glS = []; for (var yy = hz + 4; yy < H; yy += 5 + rnd() * 9) { var q = (yy - hz) / (H - hz), w = 4 + q * (ph ? 60 : 110) * rnd(), ox = (rnd() - 0.5) * (10 + q * 90); if (rnd() < 0.8) { gl += seg(sx + ox - w, yy, sx + ox + w, yy); glS.push({x: sx + ox, y: yy, w: w, q: q}); } }
  if (ANIM) { ANIM.glS = glS; ANIM.glX = sx; } else stk(near, 't', gl, dk ? 'rgba(235,250,245,0.4)' : 'rgba(255,248,220,0.7)', 1.6);
  add(far, 'e', ell(sx, hz + 10, ph ? 90 : 160, 24), dk ? 'rgba(200,240,240,0.18)' : 'rgba(255,245,215,0.7)');
  (ph ? [[0.66, 0.1, 0.8], [0.14, 0.02, 0.45]] : [[0.56, 0.12, 1], [0.34, 0.03, 0.5], [0.8, 0.05, 0.6]]).forEach(function (b) { var x = W * b[0], y = hz + (H - hz) * b[1], bt = b1_sail(x, y, b[2]);
    if (ANIM) { (ANIM.boats = ANIM.boats || []).push({x: x, y: y, s: b[2]}); return; }
    add(near, 'd', bt.hull, dk ? '#2A3E48' : '#3E5560'); add(near, 'e', bt.sail, dk ? '#C9D8D6' : '#FFFDF6');
    add(refl, 'a', poly([[x - 15 * b[2], y + 8 * b[2]], [x + 18 * b[2], y + 8 * b[2]], [x + 2 * b[2], y + 40 * b[2]]]), dk ? 'rgba(200,220,220,0.18)' : 'rgba(255,255,255,0.35)');
    if (dk) { add(near, 'c', circ(x + 10 * b[2], y - 2 * b[2], 2 * b[2])); add(far, 'f', circ(x + 10 * b[2], y - 2 * b[2], 14), 'rgba(255,210,130,0.6)'); } });
  if (!dk) { var bd = ''; (ph ? [[0.62, 0.43], [0.7, 0.46], [0.56, 0.47]] : [[0.62, 0.1], [0.67, 0.07], [0.72, 0.12], [0.86, 0.2]]).forEach(function (b) { if (ANIM) (ANIM.birds = ANIM.birds || []).push({x: W * b[0], y: H * b[1]}); else bd += b1_bird(W * b[0], H * b[1], 1.1); }); stk(mid, 't', bd, '#4A6670', 1.4); }
  return {sky: sky, far: far, refl: refl, mid: mid, near: near, band: {top: hz, bg: sea}};
};

// 2. Summer: a top-down beach
function fish(x, y, L, ang) { var up = [], lo = [], N = 14; for (var i = 0; i <= N; i++) { var t = i / N * 0.8, w = L * 0.15 * Math.pow(Math.sin(Math.PI * Math.min(0.999, 0.1 + t * 1.05)), 0.75) * (1 - 0.45 * t) * Math.min(1, Math.sqrt(i / 2.2)), bend = Math.sin(t * 3) * L * 0.04; up.push([t * L, bend - w]); lo.unshift([t * L, bend + w]); } return {body: poly(rotp(up.concat(lo), x, y, ang)), tail: poly(rotp([[L * 0.76, 0], [L * 1.02, -L * 0.14], [L * 0.94, 0], [L * 1.02, L * 0.14]], x, y, ang)), fins: rotEll.apply(null, [].concat(rotp([[L * 0.26, -L * 0.14]], x, y, ang)[0], [L * 0.09, L * 0.035, ang - 50])) + rotEll.apply(null, [].concat(rotp([[L * 0.26, L * 0.14]], x, y, ang)[0], [L * 0.09, L * 0.035, ang + 50])), at: function (t, o) { return rotp([[t * L, o * L]], x, y, ang)[0]; }}; }
function jelly(L, keyBell, keyIn, x, y, r, colB, colIn) { var dome = [], i; for (i = 0; i <= 20; i++) { var a = Math.PI + i / 20 * Math.PI; dome.push([x + r * Math.cos(a), y + r * 0.85 * Math.sin(a)]); } for (i = 0; i <= 16; i++) { var xx = x + r - i / 16 * 2 * r; dome.push([xx, y + r * 0.1 + Math.abs(Math.sin(i / 16 * Math.PI * 4)) * r * 0.12]); } add(L, keyBell, poly(dome), colB); add(L, keyIn, ell(x, y - r * 0.28, r * 0.55, r * 0.4), colIn); }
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
  var cBack = dk ? 'rgba(120,200,210,0.09)' : 'rgba(255,255,255,0.2)', cFace = dk ? 'rgba(0,8,14,0.22)' : 'rgba(6,74,92,0.12)', cCapRGB = dk ? 'rgb(170,230,235)' : '#FFFFFF', aCapF = dk ? 0.35 : 0.7, aCapN = dk ? 0.42 : 0.8;
  var RATE = 0.2, cx = W * 0.5, K = 3, NL = 26, TTMAX = (n + 3.2) / n, WL0 = 22, WL1 = 22 + 90 * TTMAX, lv = null, dpr = 0, NSLOT = 32, PM = null;
  function Aof(tt) { return 1 + tt * 5 + tt * tt * 9; } function wlOf(tt) { return 22 + tt * 90; } function yOf(tt) { return hz + (H - hz) * Math.pow(Math.max(0, tt), 1.5) + 2; }
  function spOf(tt) { return yOf(tt + 1 / n) - yOf(tt); }
  function levelTT(L) { return (WL0 * Math.pow(WL1 / WL0, L / (NL - 1)) - 22) / 90; }
  function capW(tt) { return 1.1 + 1.1 * b1_ss((tt - 0.3) / 0.3); }
  function nearK(tt) { return b1_ss((tt - 0.36) / 0.18); }
  function laceK(tt) { return b1_ss((tt - 0.45) / 0.15); }
  function paintLevel(L, vv, d) {
    var tt = levelTT(L), A = Aof(tt), wl = wlOf(tt), sp = spOf(tt), p0 = hash(vv * 13.1 + 0.5) * 6.28, p2 = hash(vv * 13.1 + 7.7) * 6.28, TAU = 2 * Math.PI, st = Math.max(1, Math.min(4, wl / 14));
    function strip(dd, top, bot, paint) { var Pd = Math.max(4, Math.round(4 * Math.PI * wl * dd)), P = Pd / dd, cv = b1_scratch(Pd, (bot - top) * dd), c = cv.getContext('2d');
      c.setTransform(dd, 0, 0, dd, 0, -top * dd); c.lineCap = 'round'; c.lineJoin = 'round';
      paint(c, function (x) { var u = x / P * TAU; return A * Math.sin(2 * u + p0) + A * 0.45 * Math.sin(4 * u + p2) + A * 0.3 * Math.sin(u + p0 * 2); }, P, -24, P + 24);
      return {cv: cv, top: top, h: bot - top}; }
    var band = strip(Math.min(d, 1), Math.floor(-A * 1.8 - sp * 0.3 - 3), Math.ceil(A * 1.8 + sp * 0.62 + 6), function (c, fy, P, X0, X1) { var x, y;
      c.beginPath(); for (x = X0; x <= X1; x += st) { y = fy(x); if (x === X0) c.moveTo(x, y - sp * 0.3); else c.lineTo(x, y - sp * 0.3); } for (x = X1; x >= X0; x -= st) c.lineTo(x, fy(x)); c.closePath(); c.fillStyle = cBack; c.fill();
      c.beginPath(); for (x = X0; x <= X1; x += st) { y = fy(x); if (x === X0) c.moveTo(x, y); else c.lineTo(x, y); } for (x = X1; x >= X0; x -= st) c.lineTo(x, fy(x) + sp * 0.62); c.closePath(); c.fillStyle = cFace; c.fill(); });
    var lk = laceK(tt) * aCapF / (aCapF + (aCapN - aCapF) * nearK(tt));
    var caps = strip(d, Math.floor(-A * 1.8 - 4), Math.ceil(-A * 0.25 + 8 + tt * 2), function (c, fy, P, X0, X1) { var x, y, run = 0;
      c.beginPath(); for (x = X0; x <= X1; x += st / 2) { y = fy(x); if (y < -A * 0.25) { if (run) c.lineTo(x, y); else c.moveTo(x, y); run++; } else run = 0; }
      c.strokeStyle = cCapRGB; c.lineWidth = capW(tt); c.stroke();
      if (lk > 0.01) { c.beginPath();
        for (var i = 0; i < NSLOT; i++) { if (hash(vv * 3.3 + i * 1.7) > 0.42) continue; var lx0 = (i + hash(vv * 7.1 + i)) * P / NSLOT;
          [lx0 - P, lx0, lx0 + P].forEach(function (lx) { var yy = fy(lx); if (yy < -A * 0.3) { var ly = yy + 2 + hash(i + vv) * 3, rx = 1.5 + tt * 2.5, ry = 1 + tt; c.moveTo(lx + rx, ly); c.ellipse(lx, ly, rx, ry, 0, 0, 7); } }); }
        c.globalAlpha = lk; c.fillStyle = cCapRGB; c.fill(); c.globalAlpha = 1; } });
    return {band: band, caps: caps, A: A};
  }
  function buildLevels(c, d) { dpr = d; lv = []; for (var vv = 0; vv < K; vv++) { lv.push([]); for (var L = 0; L < NL; L++) { var S = paintLevel(L, vv, d); S.band.pat = c.createPattern(S.band.cv, 'repeat-x'); S.caps.pat = c.createPattern(S.caps.cv, 'repeat-x'); lv[vv].push(S); } } }
  function levelPos(tt) { var p = Math.log(wlOf(tt) / WL0) / Math.log(WL1 / WL0) * (NL - 1); return Math.max(0, Math.min(NL - 1, p)); }
  function put(c, S, Q, a, wl, y0, bob, drift, ww) { if (a <= 0.003) return;
    var per = 4 * Math.PI * wl, sy = ww / S.A * bob, yT = y0 + Q.top * sy, hh = Q.h * sy;
    PM.a = per / Q.cv.width; PM.b = 0; PM.c = 0; PM.d = hh / Q.cv.height; PM.e = cx - drift * wl; PM.f = yT; if (Q.pat.setTransform) Q.pat.setTransform(PM);
    c.globalAlpha = a; c.fillStyle = Q.pat; c.fillRect(0, yT, W, hh); }
  function drawSwells(c, t) {
    var d = b1_dpr(c); if (!lv || Math.abs(d - dpr) > 0.01) buildLevels(c, d); if (!PM) PM = {a: 1, b: 0, c: 0, d: 1, e: 0, f: 0};
    var s = t * RATE, base = Math.floor(s), fr = s - base;
    for (var m = 1; m <= n + 2; m++) {
      var tt = (m + fr) / n, id = m - base, A = Aof(tt), y0 = yOf(tt); if (y0 - A * 2 > H + 4) continue;
      var vv = ((id % K) + K) % K, wl = wlOf(tt), pos = levelPos(tt), L0 = Math.min(NL - 2, Math.floor(pos)), f = pos - L0, Ln = f < 0.5 ? L0 : L0 + 1;
      var bob = 1 + 0.14 * Math.sin(t * 0.55 + id * 1.3), dr = t * 0.07 * (hash(vv * 13.1 + 3.1) < 0.5 ? 1 : -1), ra = m === 1 ? fr : 1, S0 = lv[vv][L0], S1 = lv[vv][L0 + 1], Sn = lv[vv][Ln];
      put(c, S0, S0.band, ra * (1 - f), wl, y0, bob, dr, A); put(c, S1, S1.band, ra * f, wl, y0, bob, dr, A);
      put(c, Sn, Sn.caps, ra * (aCapF + (aCapN - aCapF) * nearK(tt)), wl, y0, bob, dr, A);
    }
    c.globalAlpha = 1;
  }
  var boats = (A.boats || []).map(function (b, i) { var bt = b1_sail(0, 0, b.s), s = b.s; return {x0: b.x, y: b.y, s: s, ph: hash(i + 1.3) * 6.28, hull: new Path2D(bt.hull), sail: new Path2D(bt.sail), refl: new Path2D(poly([[-15 * s, 8 * s], [18 * s, 8 * s], [2 * s, 40 * s]]))}; });
  var cHull = dk ? '#2A3E48' : '#3E5560', cSail = dk ? '#C9D8D6' : '#FFFDF6', cRefl = dk ? 'rgba(200,220,220,0.18)' : 'rgba(255,255,255,0.35)', gLamp = null;
  var birds = (A.birds || []).map(function (b, i) { return {x: b.x, y: b.y, ph: hash(i + 4.2) * 6.28}; });
  var fish = [], splashes = [], nextFish = 1.2, wh = null, wq = 0, gMist = null;
  var fishBody = new Path2D(leaf(10, 0, 20, 5, 180)), fishBelly = new Path2D(leaf(8, 1.4, 14, 1.6, 180)), fishTail = new Path2D(poly([[-8, 0], [-14, -5], [-12, 0], [-14, 5]])), fishEye = new Path2D(circ(6, -1, 0.9));
  var cFish = dk ? '#86B7C0' : '#3F7F92', cBelly = dk ? '#D6EEEF' : '#D8F0F2', cSpray = dk ? 'rgba(215,240,242,' : 'rgba(255,255,255,';
  function spawnFish(t) { var q = 0.15 + Math.random() * 0.6, x = ph ? W * (0.12 + Math.random() * 0.76) : W * (0.42 + Math.random() * 0.52), y = ph ? H * (0.54 + q * 0.4) : hz + (H - hz) * q, L = (ph ? 9 : 10) + q * 16;
    var F = {x: x, y: y, L: L, dir: Math.random() < 0.5 ? -1 : 1, t0: t, D: 0.95 + q * 0.3, s: Math.random() * 9}; fish.push(F); splashes.push({x: x, y: y, t0: t, L: L, s: F.s}); }
  function whaleStart(t) { var L = ph ? 110 : 170; wh = {t0: t, x: ph ? W * 0.44 : W * (0.58 + Math.random() * 0.12), y: ph ? H * 0.7 : hz + (H - hz) * 0.42, L: L}; }
  var cWhale = dk ? '#3D6874' : '#2E5B6B', cWhaleHi = dk ? 'rgba(215,242,244,0.75)' : 'rgba(150,200,210,0.9)';
  function drawWhale(c, t) {
    var u = t - wh.t0, L = wh.L, wx = wh.x + u * L * 0.1, wy = wh.y, rise = b1_env(u, 0, 0.8, 2.1, 2.9), ry = L * 0.17 * rise, i;
    if (u < 0.3 && !wh.sp0) { wh.sp0 = 1; splashes.push({x: wx, y: wy, t0: t, L: L * 0.35, s: 1}); }
    if (rise > 0.01) {
      var slide = (1 - rise) * (u > 1.5 ? L * 0.25 : 0);
      c.save(); c.translate(wx + slide, wy);
      c.fillStyle = cSpray + (0.5 * rise) + ')'; c.beginPath(); c.ellipse(0, 1, L * 0.6, 4 + 2 * rise, 0, 0, 7); c.fill();
      c.beginPath(); c.moveTo(-L * 0.5, 0);
      for (i = 0; i <= 20; i++) { var a = Math.PI + i / 20 * Math.PI, bump = 1 + 0.12 * Math.sin(i / 20 * Math.PI * 2 - 1); c.lineTo(Math.cos(a) * L * 0.5, Math.sin(a) * ry * bump); }
      c.closePath(); c.fillStyle = cWhale; c.fill();
      c.beginPath(); c.moveTo(-L * 0.3, -ry * 0.72); c.quadraticCurveTo(-L * 0.24, -ry * 0.72 - L * 0.08 * rise, -L * 0.3, -ry * 0.72 - L * 0.1 * rise); c.lineTo(-L * 0.16, -ry * 0.86); c.closePath(); c.fill();
      c.strokeStyle = cWhaleHi; c.lineWidth = 1.6; c.beginPath(); c.ellipse(0, 0, L * 0.46, ry * 0.95, 0, Math.PI * 1.2, Math.PI * 1.75); c.stroke();
      c.fillStyle = cSpray + (0.7 * rise) + ')'; c.beginPath(); c.ellipse(L * 0.44, -1, L * 0.1, 3, 0, 0, 7); c.fill();
      c.restore();
    }
    var bx = wx + L * 0.28, by = wy - L * 0.14, g = L * 1.6, P = 64;
    c.fillStyle = cSpray + '0.85)';
    for (i = 0; i < P; i++) { var e = 0.3 + i / P * 1.5, age = u - e; if (age <= 0 || age > 1.4) continue;
      var vx = (hash(i + 0.21) - 0.5) * L * 0.4 + L * 0.06, vy = L * (1.2 + hash(i + 0.57) * 0.3), px = bx + vx * age, py = by - vy * age + 0.5 * g * age * age, pr = (1 + hash(i + 0.9) * 1.6) * L / 140;
      c.globalAlpha = Math.pow(1 - age / 1.4, 0.7); c.beginPath(); c.arc(px, py, pr + age * 1.2, 0, 7); c.fill(); }
    c.globalAlpha = 1;
    var mist = b1_env(u, 0.6, 1.2, 2.0, 3.0);
    if (mist > 0) { if (!gMist) gMist = b1_glow(c, dk ? '#D8EEF0' : '#FFFFFF', 0.55); c.globalAlpha = mist; b1_dot(c, gMist, bx + L * 0.08, by - L * 0.5, L * 0.3); c.globalAlpha = 1;
      var bow = b1_env(u, 0.9, 1.5, 2.3, 3.1) * (dk ? 0.3 : 0.42), rcx = bx + L * 0.12, rcy = by - L * 0.18, rr = L * 0.42;
      (dk ? [['#E8F4F6', 0], ['#C8DCF0', 3.2]] : [['#FF8C8C', 0], ['#FFD27A', 3], ['#9BE0A8', 6], ['#8CC4FF', 9]]).forEach(function (q) { c.strokeStyle = rgba(q[0], bow); c.lineWidth = 3; c.beginPath(); c.arc(rcx, rcy, rr - q[1], Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }); }
    var tf = b1_env(u, 2.6, 3.2, 3.7, 4.5);
    if (tf > 0) { var tx = wx - L * 0.02, th = L * 0.5, lift = th * (1 - tf);
      c.save(); c.beginPath(); c.rect(tx - L, wy - L * 2, L * 2, L * 2 + 1); c.clip(); c.translate(tx, wy + lift); c.rotate((1 - tf) * 0.25);
      c.fillStyle = cWhale; c.beginPath(); c.moveTo(-L * 0.05, 4); c.quadraticCurveTo(-L * 0.035, -th * 0.5, -L * 0.02, -th * 0.8);
      c.quadraticCurveTo(-L * 0.16, -th * 0.86, -L * 0.3, -th * 1.08); c.quadraticCurveTo(-L * 0.12, -th * 1.02, 0, -th * 0.92);
      c.quadraticCurveTo(L * 0.12, -th * 1.02, L * 0.3, -th * 1.08); c.quadraticCurveTo(L * 0.16, -th * 0.86, L * 0.02, -th * 0.8);
      c.quadraticCurveTo(L * 0.035, -th * 0.5, L * 0.05, 4); c.closePath(); c.fill(); c.restore();
      c.fillStyle = cSpray + '0.8)';
      for (i = 0; i < 8; i++) { var dt0 = hash(i + 3.3) * 0.8, da = u - 3.3 - dt0; if (da <= 0 || da > 0.7) continue; var sx = tx + (i % 2 ? 1 : -1) * L * (0.12 + hash(i) * 0.16); c.beginPath(); c.arc(sx, wy - th * (1 - tf) * 0.9 - th * 0.1 + da * da * 300 * L / 140, 1.4, 0, 7); c.fill(); }
      c.fillStyle = cSpray + (0.55 * tf) + ')'; c.beginPath(); c.ellipse(tx, wy + 1, L * 0.14 + (1 - tf) * L * 0.2, 3, 0, 0, 7); c.fill();
      if (u > 4.1 && !wh.sp1) { wh.sp1 = 1; splashes.push({x: tx, y: wy, t0: t, L: L * 0.3, s: 2}); } }
  }
  function drawSplash(c, S, t) { var a = t - S.t0, k = a / 1.1; if (k >= 1 || k < 0) return;
    c.strokeStyle = cSpray + (0.6 * (1 - k)) + ')'; c.lineWidth = 1.3; c.beginPath(); c.ellipse(S.x, S.y + 2, S.L * (0.4 + k * 1.3), S.L * (0.4 + k * 1.3) * 0.28, 0, 0, 7); c.stroke();
    c.fillStyle = cSpray + (0.85 * (1 - k)) + ')';
    for (var i = 0; i < 5; i++) { var vx = (hash(i + S.s) - 0.5) * S.L * 2.2, vy = S.L * (2.2 + hash(i + S.s + 0.5) * 1.6), py = S.y - (vy * a - 0.5 * S.L * 9 * a * a); if (py > S.y + 1) continue; c.beginPath(); c.arc(S.x + vx * a, py, 1.1 + S.L * 0.04, 0, 7); c.fill(); }
  }
  var glints = []; for (k = 0; k < (ph ? 12 : 18); k++) { var q = hash(k + 0.13), gy = hz + 8 + q * (H - hz - 16); glints.push({x: A.sun[0] + (hash(k + 0.61) - 0.5) * (14 + q * (ph ? 70 : 120)), y: gy, w: 3 + q * 12, sp: 0.5 + hash(k + 0.33) * 0.7, ph: hash(k + 0.87) * 6.28}); }
  var cGlint = dk ? 'rgba(235,250,245,' : 'rgba(255,252,236,', beam = A.beam, gBeam = null, gFlare = null, gBoat = null;
  var glS = (A.glS || []).map(function (g, i) { return {x: g.x, y: g.y, w: g.w, q: g.q, ph: hash(i + 41) * 6.28, sp: 0.6 + hash(i + 43) * 0.9}; }), cGl = dk ? 'rgba(235,250,245,0.4)' : 'rgba(255,248,220,0.7)';
  var beamPath = beam ? new Path2D(poly([[0, -3], [-beam.L, -40], [-beam.L, 30], [0, 3]])) : null;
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
        if (!gBeam) { gBeam = ca.createLinearGradient(0, 0, -beam.L, 0); gBeam.addColorStop(0, 'rgba(255,235,180,0.2)'); gBeam.addColorStop(1, 'rgba(255,235,180,0)'); gFlare = b1_glow(ca, '#FFE6AA', 0.5); }
        ca.save(); ca.translate(beam.x, beam.y); ca.scale(cs, 1); ca.fillStyle = gBeam; ca.fill(beamPath); ca.restore();
        var fl = Math.sin(th) > 0 ? Math.pow(1 - Math.abs(cs), 4) : 0; if (fl > 0.01) { ca.globalAlpha = fl; b1_dot(ca, gFlare, beam.x, beam.y, 46); ca.globalAlpha = 1; } }
      drawSwells(ca, t);
      // the moon's glimmer: streaks sway with the swell, stretch and shrink, and twinkle
      if (glS.length) { ca.lineCap = 'round'; ca.strokeStyle = cGl; ca.lineWidth = 1.6;
        for (i = 0; i < glS.length; i++) { var g = glS[i], sw = Math.sin(t * 0.5 * f.s + g.ph) * (4 + g.q * 34) + Math.sin(t * 1.3 * f.s + g.ph * 2) * (2 + g.q * 10), wk = 0.55 + 0.45 * Math.sin(t * g.sp * f.s + g.ph * 3), ww = g.w * (0.45 + 0.75 * wk), yb = Math.sin(t * 0.9 * f.s + g.x * 0.03 + g.ph) * (0.6 + g.q * 2.4);
          ca.globalAlpha = 0.35 + 0.65 * wk; ca.beginPath(); ca.moveTo(g.x + sw - ww, g.y + yb); ca.lineTo(g.x + sw + ww, g.y + yb); ca.stroke(); }
        ca.globalAlpha = 1; }
      ca.lineWidth = 1.5; for (i = 0; i < glints.length; i++) { var G = glints[i], a = Math.pow(Math.max(0, Math.sin(t * G.sp + G.ph)), 10); if (a < 0.03) continue;
        ca.strokeStyle = cGlint + (0.75 * a) + ')'; ca.beginPath(); ca.moveTo(G.x - G.w, G.y); ca.lineTo(G.x + G.w, G.y); ca.moveTo(G.x, G.y - G.w * 0.35); ca.lineTo(G.x, G.y + G.w * 0.35); ca.stroke(); }
      boats.forEach(function (b) { var x = b.x0 + Math.sin(t * 0.035 + b.ph) * 26 * b.s, y = b.y + Math.sin(t * 0.9 + b.ph) * 1.3 * b.s, rot = Math.sin(t * 0.7 + b.ph * 1.3) * 0.045;
        ca.save(); ca.translate(x, b.y); ca.fillStyle = cRefl; ca.fill(b.refl); ca.translate(0, y - b.y); ca.rotate(rot); ca.fillStyle = cHull; ca.fill(b.hull); ca.fillStyle = cSail; ca.fill(b.sail);
        if (dk) { if (!gBoat) gBoat = b1_glow(ca, '#FFD282', 0.55); b1_dot(ca, gBoat, 10 * b.s, -2 * b.s, 16); ca.fillStyle = '#FFE9A8'; ca.beginPath(); ca.arc(10 * b.s, -2 * b.s, 2 * b.s, 0, 7); ca.fill(); }
        ca.restore(); });
      if (birds.length) { ca.strokeStyle = '#4A6670'; ca.lineWidth = 1.4; ca.lineCap = 'round'; ca.beginPath();
        birds.forEach(function (b) { var s = 1.1, x = b.x + Math.sin(t * 0.07 + b.ph) * 50, y = b.y + Math.sin(t * 0.19 + b.ph * 2) * 8, fp = Math.sin(t * 2.4 + b.ph * 3) * (0.55 + 0.45 * Math.sin(t * 0.4 + b.ph));
          ca.moveTo(x - 7 * s, y - 3 * s + fp * 2.6 * s); ca.quadraticCurveTo(x - 3 * s, y - 5 * s + fp * 1.2 * s, x, y); ca.quadraticCurveTo(x + 3 * s, y - 5 * s + fp * 1.2 * s, x + 7 * s, y - 3 * s + fp * 2.6 * s); });
        ca.stroke(); }
      fish.forEach(function (F) { var u = (t - F.t0) / F.D; if (u <= 0 || u >= 1) return; var x = F.x + F.dir * u * F.L * 3.4, y = F.y - Math.sin(Math.PI * u) * F.L * 2.4, ang = Math.atan2(-Math.cos(Math.PI * u) * Math.PI * F.L * 2.4, F.dir * F.L * 3.4);
        ca.save(); ca.globalAlpha = b1_cl(u / 0.12) * b1_cl((1 - u) / 0.12); ca.translate(x, y); ca.rotate(ang); if (F.dir < 0) ca.scale(1, -1); ca.scale(F.L / 20, F.L / 20);
        ca.fillStyle = cFish; ca.fill(fishBody); ca.fill(fishTail); ca.fillStyle = cBelly; ca.fill(fishBelly); ca.fillStyle = dk ? '#20343A' : '#1E3A44'; ca.fill(fishEye); ca.restore(); });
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
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, UIC: UIC};
})(),
(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function circ(x, y, r) { return 'M' + PT(x - r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + n1(2 * r) + ' 0 a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + n1(-2 * r) + ' 0 '; }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(2 * rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(-2 * rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function pline(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' '; }
function rotp(pts, cx, cy, ang) { var a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(function (p) { return [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]; }); }
function leaf(x, y, len, w, ang) { var pts = [], i; for (i = 0; i <= 12; i++) { var t = i / 12; pts.push([t * len, w * Math.sin(Math.PI * t) * (1 - 0.35 * t)]); } for (i = 11; i > 0; i--) { var u = i / 12; pts.push([u * len, -w * 0.7 * Math.sin(Math.PI * u) * (1 - 0.35 * u)]); } return poly(rotp(pts, x, y, ang)); }
function seg(x1, y1, x2, y2) { return 'M' + PT(x1, y1) + ' L' + PT(x2, y2) + ' '; }
function lerp(a, b, t) { return a + (b - a) * t; }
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


// scenes_b1.js
function b1_star4(x, y, r) { var k = r * 0.16; return 'M' + PT(x, y - r) + ' Q' + PT(x + k, y - k) + ' ' + PT(x + r, y) + ' Q' + PT(x + k, y + k) + ' ' + PT(x, y + r) + ' Q' + PT(x - k, y + k) + ' ' + PT(x - r, y) + ' Q' + PT(x - k, y - k) + ' ' + PT(x, y - r) + ' Z '; }
function b1_bird(x, y, s) { return 'M' + PT(x - 7 * s, y - 3 * s) + ' Q' + PT(x - 3 * s, y - 5 * s) + ' ' + PT(x, y) + ' Q' + PT(x + 3 * s, y - 5 * s) + ' ' + PT(x + 7 * s, y - 3 * s) + ' '; }
function b1_moon(x, y, r) { return 'M' + PT(x, y - r) + ' A' + n1(r) + ' ' + n1(r) + ' 0 1 1 ' + PT(x, y + r) + ' A' + n1(r * 0.72) + ' ' + n1(r) + ' 0 1 0 ' + PT(x, y - r) + ' Z '; }
function b1_scallop(x, y, r, deg) { var pts = [[0, r * 0.15]], rib = ''; for (var i = 0; i <= 20; i++) { var aa = Math.PI * (1.12 + i / 20 * 0.76), rr = r * (0.94 + 0.06 * Math.abs(Math.sin(i * Math.PI / 2.5))); pts.push([rr * Math.cos(aa), r * 0.1 + rr * Math.sin(aa)]); }
  for (var k = 1; k < 5; k++) { var a2 = Math.PI * (1.12 + k / 5 * 0.76); rib += poly(rotp([[-r * 0.04, r * 0.1], [r * 0.9 * Math.cos(a2) - r * 0.04, r * 0.1 + r * 0.9 * Math.sin(a2)], [r * 0.9 * Math.cos(a2) + r * 0.04, r * 0.1 + r * 0.9 * Math.sin(a2)], [r * 0.04, r * 0.1]], x, y, deg)); }
  return {body: poly(rotp(pts, x, y, deg)) + poly(rotp([[-r * 0.28, r * 0.05], [r * 0.28, r * 0.05], [r * 0.2, r * 0.3], [-r * 0.2, r * 0.3]], x, y, deg)), rib: rib}; }
function b1_conch(x, y, r, deg) { var pts = [], i; for (i = 0; i <= 16; i++) { var t = i / 16; pts.push([t * r * 2 - r, -r * 0.5 * Math.pow(Math.sin(Math.PI * t), 0.8) * (1.1 - 0.5 * t)]); } for (i = 15; i > 0; i--) { var u = i / 16; pts.push([u * r * 2 - r, r * 0.42 * Math.pow(Math.sin(Math.PI * u), 0.8) * (1.1 - 0.55 * u)]); }
  var bands = ''; for (i = 1; i <= 3; i++) { var bx = -r + r * (0.55 + i * 0.32); bands += 'M' + PT.apply(null, rotp([[bx, -r * 0.34 * (1.2 - i * 0.25)]], x, y, deg)[0]) + ' Q' + PT.apply(null, rotp([[bx + r * 0.16, 0]], x, y, deg)[0]) + ' ' + PT.apply(null, rotp([[bx, r * 0.3 * (1.2 - i * 0.25)]], x, y, deg)[0]) + ' '; }
  return {body: poly(rotp(pts, x, y, deg)), band: bands}; }
function b1_starfish(x, y, r, deg) { var d = ''; for (var i = 0; i < 5; i++) { var a0 = (deg + i * 72 - 90) * Math.PI / 180, a1 = a0 + 36 * Math.PI / 180, a2 = a0 + 72 * Math.PI / 180; if (!i) d += 'M' + PT(x + r * Math.cos(a0), y + r * Math.sin(a0)); d += ' Q' + PT(x + r * 0.3 * Math.cos(a1), y + r * 0.3 * Math.sin(a1)) + ' ' + PT(x + r * Math.cos(a2), y + r * Math.sin(a2)); } return d + ' Z '; }
function b1_crab(x, y, s, flip) { var f = flip ? -1 : 1, legs = '', i;
  for (i = 0; i < 3; i++) for (var sd = -1; sd <= 1; sd += 2) legs += 'M' + PT(x + sd * 10 * s, y + (i - 1) * 3 * s) + ' Q' + PT(x + sd * (18 + i * 2) * s, y - (4 - i * 2) * s) + ' ' + PT(x + sd * (21 + i * 3) * s, y + (6 + i * 2) * s) + ' ';
  legs += 'M' + PT(x - 8 * s, y - 5 * s) + ' Q' + PT(x - 16 * s, y - 10 * s) + ' ' + PT(x - 17 * s, y - 17 * s) + ' M' + PT(x + 8 * s, y - 5 * s) + ' Q' + PT(x + 16 * s, y - 10 * s) + ' ' + PT(x + 17 * s, y - 17 * s) + ' ';
  legs += seg(x - 3.5 * s, y - 6 * s, x - 4.3 * s, y - 11 * s) + seg(x + 3.5 * s, y - 6 * s, x + 4.3 * s, y - 11 * s);
  var body = ell(x, y, 13 * s, 8.5 * s) + leaf(x - 17 * s, y - 17 * s, 10 * s, 4.5 * s, -105) + leaf(x - 17 * s, y - 17 * s, 9 * s, 3.5 * s, -140) + leaf(x + 17 * s, y - 17 * s, 10 * s, 4.5 * s, -75) + leaf(x + 17 * s, y - 17 * s, 9 * s, 3.5 * s, -40);
  var det = circ(x - 4.5 * s, y - 13.5 * s, 2 * s) + circ(x + 4.5 * s, y - 13.5 * s, 2 * s);
  return {legs: legs, body: body, eyes: det}; }
function b1_frond(x, y, len, deg, droop) { var a = deg * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), pts = [], lf = '', i;
  for (i = 0; i <= 10; i++) { var t = i / 10; pts.push([x + dx * len * t, y + dy * len * t + droop * len * t * t]); }
  for (i = 1; i <= 13; i++) { var t2 = 0.1 + i / 13 * 0.88, bx = x + dx * len * t2, by = y + dy * len * t2 + droop * len * t2 * t2, tx = dx, ty = dy + 2 * droop * t2, tl = Math.hypot(tx, ty); tx /= tl; ty /= tl;
    var L = len * 0.3 * (1 - t2 * 0.6), wv = L * 0.16;
    for (var sd = -1; sd <= 1; sd += 2) { var ax = tx * 0.55 - sd * ty * 0.84, ay = ty * 0.55 + sd * tx * 0.84 + 0.35, al = Math.hypot(ax, ay); ax /= al; ay /= al; var ex = bx + ax * L, ey = by + ay * L, nx = -ay * wv, ny = ax * wv;
      lf += 'M' + PT(bx, by) + ' Q' + PT(bx + ax * L * 0.5 + nx, by + ay * L * 0.5 + ny) + ' ' + PT(ex, ey) + ' Q' + PT(bx + ax * L * 0.5 - nx, by + ay * L * 0.5 - ny) + ' ' + PT(bx, by) + ' Z '; } }
  var L1 = [], L2 = []; pts.forEach(function (p, k) { var t = k / 10, tx = dx, ty = dy + 2 * droop * t, tl = Math.hypot(tx, ty), hw = (1.5 * (1 - t) + 0.5); L1.push([p[0] - ty / tl * hw, p[1] + tx / tl * hw]); L2.unshift([p[0] + ty / tl * hw, p[1] - tx / tl * hw]); });
  return {rib: poly(L1.concat(L2)), leaves: lf}; }
SCENES.sunset = function (W, H, dk, rnd) {
  var ph = H > W, hz = H * (ph ? 0.5 : 0.45), shore = H * (ph ? 0.64 : 0.64), far = Lay(16), refl = Lay(2.5), mid = Lay(1), near = Lay(0), p1 = Math.round(hz / H * 100);
  var sky = dk ? 'linear-gradient(180deg,#1A0E2E 0%,#3A1A4A ' + Math.round(p1 * 0.45) + '%,#8A3A62 ' + Math.round(p1 * 0.8) + '%,#E9785E ' + p1 + '%,#1E1020 100%)' : 'linear-gradient(180deg,#F4A7A8 0%,#FBC3AE ' + Math.round(p1 * 0.5) + '%,#FFD9B0 ' + Math.round(p1 * 0.85) + '%,#FFE8BE ' + p1 + '%,#FFF3EC 100%)';
  var sea = dk ? 'linear-gradient(180deg,#9A4A6A 0%,#5A2A58 20%,#2E1840 100%)' : 'linear-gradient(180deg,#F6B89A 0%,#E48E8E 25%,#B96A8E 100%)';
  var sx = W * (ph ? 0.64 : 0.7), sr = ph ? 44 : 62;
  add(far, 'a', ell(sx, hz, sr * (dk ? 4 : 2.6), sr * (dk ? 1.3 : 1.5)), dk ? 'rgba(255,140,100,0.55)' : 'rgba(255,226,160,0.85)'); if (!dk) add(far, 'e', circ(sx, hz - sr * 0.3, sr * 1.25), 'rgba(255,246,210,0.9)');
  if (!dk) { var half = []; for (var i = 0; i <= 24; i++) { var aa = Math.PI + i / 24 * Math.PI; half.push([sx + sr * Math.cos(aa), hz + 1 + sr * Math.sin(aa)]); } add(mid, 'a', poly(half), '#FFDD8C'); }
  var stars = [], mx = W * (ph ? 0.2 : 0.47), my = ph ? H * 0.43 : H * 0.08;
  if (dk) { add(far, 'd', circ(mx, my, 46), 'rgba(255,220,220,0.25)'); add(mid, 'a', b1_moon(mx, my, 16), '#FFE9DC'); stars = spread(0, 0, W, hz * 0.7, 40, 40, rnd, 1); }
  var streaks = [];
  spread(0, hz * 0.12, W, hz * 0.8, ph ? 260 : 420, ph ? 90 : 110, rnd, 0.8).forEach(function (c) { if (c.q > 0.75) return; var w = 90 + c.r * 140, h = 5 + c.k * 5; streaks.push([c.x, c.y, w, h]);
    add(far, 'b', ell(c.x, c.y, w * 1.1, h * 2.4), dk ? 'rgba(255,120,140,0.18)' : 'rgba(255,255,240,0.45)'); add(mid, 'b', ell(c.x, c.y, w, h) + ell(c.x + w * 0.3, c.y - h * 0.8, w * 0.5, h * 0.9), dk ? 'rgba(220,110,140,0.45)' : 'rgba(255,214,200,0.9)'); });
  var sd = ''; stars.forEach(function (c) { if (c.q >= 0.5 || Math.hypot(c.x - mx, c.y - my) < 22) return;
    for (var j = 0; j < streaks.length; j++) { var S = streaks[j], dx = (c.x - S[0] - S[2] * 0.1) / (S[2] * 1.2), dy = (c.y - S[1] + S[3] * 0.4) / (S[3] * 2.2 + 3); if (dx * dx + dy * dy < 1) return; }
    sd += circ(c.x, c.y, 0.6 + c.r * 1.1); });
  if (sd) add(mid, 'f', sd, 'rgba(255,240,235,0.85)');
  var hx = ph ? W * 0.02 : W * 0.02, hw = ph ? W * 0.45 : W * 0.3, hd = [];
  for (i = 0; i <= 20; i++) { var u = i / 20; hd.push([hx - hw * 0.4 + u * hw * 1.4, hz + 1 - (ph ? 26 : 38) * Math.pow(Math.max(0, 1 - u), 0.6) * (1 + 0.1 * Math.sin(u * 14))]); }
  add(mid, 'c', poly(hd), dk ? '#3E1E44' : '#C98A92');
  var gl = '', wl = ''; for (var yy = hz + 3; yy < shore; yy += 4 + rnd() * 6) { var q = (yy - hz) / (shore - hz), w2 = 3 + (8 + q * (ph ? 50 : 90)) * rnd(), ox = (rnd() - 0.5) * (sr * 1.2 + q * 60); if (rnd() < 0.85) gl += seg(sx + ox - w2, yy, sx + ox + w2, yy); }
  stk(refl, 's', gl, dk ? 'rgba(255,190,150,0.6)' : 'rgba(255,245,200,0.95)', 2);
  add(refl, 'a', ell(sx, hz + 18, sr * 1.1, 22), dk ? 'rgba(255,150,120,0.35)' : 'rgba(255,230,170,0.6)');
  spread(0, hz + 10, W, shore - hz - 30, 150, 26, rnd, 1).forEach(function (c) { if (c.q < 0.55) wl += 'M' + PT(c.x, c.y) + ' q' + n1(12 + c.r * 16) + ' -3 ' + n1(24 + c.r * 32) + ' 0 '; });
  stk(refl, 't', wl, dk ? 'rgba(255,170,190,0.35)' : 'rgba(255,236,220,0.8)', 1.4);
  var sh = ridge(W, shore, [[6, 140, 0.4], [3, 50, 1.3]], 10), wet = ridge(W, shore + (ph ? 26 : 30), [[9, 170, 2.2], [4, 60, 0.3]], 10), wash = ridge(W, shore - 12, [[5, 120, 1.1], [3, 44, 2.3]], 10);
  if (ANIM) { ANIM.shore = shore; ANIM.sh = sh; ANIM.wash = wash; ANIM.wet = wet; ANIM.hz = hz; ANIM.sun = [sx, sr]; } else add(mid, 'd', below(wash, H + 10), dk ? 'rgba(210,140,170,0.35)' : 'rgba(255,240,230,0.55)');
  add(mid, 'e', below(sh, H + 10), dk ? '#6A3A5A' : '#E8B996');
  add(mid, 'g', below(wet, H + 10), dk ? '#4E2A48' : '#F6D5AE');
  if (!ANIM) stk(mid, 't', pline(sh) + pline(wash.map(function (p) { return [p[0], p[1] + 2]; })), dk ? 'rgba(255,210,225,0.55)' : 'rgba(255,255,255,0.95)', 2.2);
  add(refl, 'b', below(ridge(W, shore + 4, [[5, 140, 0.4]], 20), shore + 22), dk ? 'rgba(255,150,160,0.18)' : 'rgba(255,220,180,0.45)');
  spread(0, shore + 50, W, H - shore - 50, 170, 60, rnd, 1).forEach(function (c) { if (c.q < 0.5) add(mid, 'h', ell(c.x, c.y, 20 + c.r * 30, 1.6), dk ? 'rgba(30,10,30,0.25)' : 'rgba(200,140,100,0.25)'); });
  var pb = ph ? [W * 0.02, H + 10] : [W * 0.985, H + 10], pc = ph ? [W * 0.2, H * 0.47] : [W * 0.88, H * 0.18], trunk = [], tw = ph ? 11 : 15;
  for (i = 0; i <= 14; i++) { var t = i / 14, bx = lerp(pb[0], pc[0], t) + Math.sin(t * Math.PI) * (ph ? -30 : 40), by = lerp(pb[1], pc[1], t); trunk.push([bx, by, tw * (1 - t * 0.45)]); }
  var tl = trunk.map(function (p) { return [p[0] - p[2], p[1]]; }), trr = trunk.map(function (p) { return [p[0] + p[2], p[1]]; }).reverse(), rings = '';
  trunk.forEach(function (p, j) { if (j % 1 === 0 && j < 14) rings += ell(p[0], p[1], p[2] * 1.02, 1.6); });
  add(near, 'b', poly(tl.concat(trr)), dk ? '#2A1428' : '#8A5A48');
  var fronds = '', ribs = '', fl = ph ? 100 : 150; [[190, 0.9], [215, 0.7], [250, 0.35], [290, 0.35], [325, 0.7], [350, 0.9], [160, 1.1], [20, 1.1], [270, 0.1]].forEach(function (d, j) { var fr = b1_frond(pc[0], pc[1], fl * (0.8 + (j % 3) * 0.12), d[0], d[1] * 0.6); fronds += fr.leaves + fr.rib; if (ANIM) (ANIM.fronds = ANIM.fronds || []).push([fl * (0.8 + (j % 3) * 0.12), d[0], d[1] * 0.6]); });
  if (ANIM) { ANIM.crown = pc; ANIM.palmX = pb[0]; add(near, 'd', rings, dk ? '#1E0E1E' : '#6E4436'); }
  else { add(near, 'c', fronds, dk ? '#2A1A30' : '#6A7A48');
  add(near, 'd', rings + circ(pc[0] + 6, pc[1] + 8, 6) + circ(pc[0] - 5, pc[1] + 9, 6) + circ(pc[0], pc[1] + 15, 6), dk ? '#1E0E1E' : '#6E4436'); }
  var peb = '', sa = '', sb = '', rib = '', star = '', crabB = '', crabL = '', eyes = '', gl2 = '';
  var top = shore + (ph ? 44 : 56), cells = spread(0, top, W, H - top - (ph ? 30 : 10), ph ? 105 : 150, ph ? 90 : 85, rnd, 0.85);
  var crabs = ph ? [[0.34, 0.79, 1.25, 0], [0.76, 0.86, 1.4, 1]] : [[0.52, 0.8, 1.45, 0], [0.76, 0.91, 1.65, 1], [0.3, 0.93, 1.35, 1]];
  cells.forEach(function (c, idx) { if (c.q > 0.8) { if (c.q > 0.9) peb += ell(c.x, c.y, 3 + c.r * 3, 2 + c.r * 2); return; } if (!ph && Math.abs(c.x - pb[0]) < 50) return; if (crabs.some(function (cb) { return Math.abs(c.x - W * cb[0]) < 60 && Math.abs(c.y - H * cb[1]) < 50; })) return;
    var r = (ph ? 14 : 19) + c.r * 10 + (c.y - top) / H * 30, deg = (c.k - 0.5) * 70, kind = idx % 4;
    if (kind === 0 || kind === 2) { var sc = b1_scallop(c.x, c.y, r, deg); if (kind === 0) sa += sc.body; else sb += sc.body; rib += sc.rib; }
    else if (kind === 1) { var cn = b1_conch(c.x, c.y, r * 1.1, deg - 20); sb += cn.body; rib += cn.band; }
    else star += b1_starfish(c.x, c.y, r * 0.95, c.k * 70);
    if (dk) gl2 += circ(c.x, c.y, r * 1.6); });
  crabs.forEach(function (cb) { if (ANIM) { (ANIM.crabs = ANIM.crabs || []).push({x: W * cb[0], y: H * cb[1], s: cb[2]}); ANIM.sandTop = top; return; } var cr = b1_crab(W * cb[0], H * cb[1], cb[2], cb[3]); crabB += cr.body; crabL += cr.legs; eyes += cr.eyes; });
  add(near, 'a', eyes, '#2A1420'); add(mid, 'h', peb, null);
  add(near, 'e', sa, dk ? '#D98A9E' : '#F7A9A0'); add(near, 'f', sb, dk ? '#E8C8B8' : '#FFF0DE');
  add(near, 'g', star, dk ? '#E08A5A' : '#F08A4E'); add(near, 'h', crabB, dk ? '#C8505A' : '#E0584E');
  stk(near, 's', crabL, dk ? '#C8505A' : '#E0584E', 2.2);
  stk(near, 't', rib, dk ? 'rgba(120,50,80,0.55)' : 'rgba(200,110,95,0.55)', 1.3);
  if (dk) add(far, 'c', gl2, 'rgba(255,190,200,0.12)');
  if (ANIM) ANIM.gulls = (ph ? [[0.62, 0.44], [0.7, 0.42], [0.55, 0.45]] : [[0.56, 0.12], [0.61, 0.09], [0.66, 0.13], [0.78, 0.26]]).map(function (b) { return {x: W * b[0], y: H * b[1]}; });
  else if (!dk) { var bd = ''; (ph ? [[0.62, 0.44], [0.7, 0.42], [0.55, 0.45]] : [[0.56, 0.12], [0.61, 0.09], [0.66, 0.13], [0.78, 0.26]]).forEach(function (b) { bd += b1_bird(W * b[0], H * b[1], 1.1); }); stk(mid, 's', bd, '#8A4A5A', 1.5); }
  return {sky: sky, far: far, refl: refl, mid: mid, near: near, band: {top: hz, bg: sea}};
};

// 4. Galaxy: a soft Milky Way band across the sky, a ringed planet
function jelly(L, keyBell, keyIn, x, y, r, colB, colIn) { var dome = [], i; for (i = 0; i <= 20; i++) { var a = Math.PI + i / 20 * Math.PI; dome.push([x + r * Math.cos(a), y + r * 0.85 * Math.sin(a)]); } for (i = 0; i <= 16; i++) { var xx = x + r - i / 16 * 2 * r; dome.push([xx, y + r * 0.1 + Math.abs(Math.sin(i / 16 * Math.PI * 4)) * r * 0.12]); } add(L, keyBell, poly(dome), colB); add(L, keyIn, ell(x, y - r * 0.28, r * 0.55, r * 0.4), colIn); }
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
function b1_tiles(cv, T) { var w = cv.width, h = cv.height, id = cv.getContext('2d').getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = -1, y1 = -1, x, y;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (id[(y * w + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  if (x1 < 0) return [];
  var c = b1_scratch(x1 - x0 + 1, y1 - y0 + 1); c.getContext('2d').drawImage(cv, -x0, -y0); return [{cv: c, x: x0, y: y0}]; }
// b1_tiles returns one cropped image, so it can move by fractions of a pixel without seams (smooth slow motion)
function b1_blit(c, tiles, dx, dy) { for (var i = 0; i < tiles.length; i++) c.drawImage(tiles[i].cv, tiles[i].x + dx, tiles[i].y + dy); }
function b1_scratch(w, h) { var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; }

// 1. Ocean Waves
ENGINES.sunset = function (A, v, dk) {
  var W = v.bw, H = v.bh, ph = !v.desk, sh = A.sh, wash = A.wash, NS = sh.length, shore = A.shore, sx = A.sun[0], sr = A.sun[1], hz = A.hz, i;
  var cFoam = dk ? 'rgba(210,140,170,0.35)' : 'rgba(255,240,230,0.55)', cEdge = dk ? 'rgba(255,210,225,0.55)' : 'rgba(255,255,255,0.95)', cWet = dk ? 'rgba(255,190,220,' : 'rgba(255,236,215,';
  var reach = ph ? 14 : 18, SURGE = ph ? 24 : 32, surge = 0, ext = new Float32Array(NS);
  var crown = A.crown, fronds = (A.fronds || []).map(function (d, j) { var fr = b1_frond(0, 0, d[0], d[1], d[2]); return {p: new Path2D(fr.leaves + fr.rib), ph: j * 0.9, k: 0.6 + d[2], len: d[0], ang: d[1] * Math.PI / 180}; }), fd = 0;
  function buildFronds(d) { fd = d; var R = Math.ceil(Math.max.apply(null, fronds.map(function (F) { return F.len; })) * 1.3 + 20), S = Math.ceil(2 * R * d);
    fronds.forEach(function (F) { var cv = b1_scratch(S, S), c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, R * d, R * d); c.fillStyle = cFrond; c.fill(F.p); F.t = b1_tiles(cv, 32); });
    var cv = b1_scratch(S, S), c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, R * d, R * d); c.fillStyle = cNut; c.beginPath(); c.arc(6, 8, 6, 0, 7); c.arc(-5, 9, 6, 0, 7); c.arc(0, 15, 6, 0, 7); c.fill(); nuts = b1_tiles(cv, 32); fR = R; }
  var nuts = null, fR = 0;
  var cFrond = dk ? '#2A1A30' : '#6A7A48', cNut = dk ? '#1E0E1E' : '#6E4436';
  var gulls = (A.gulls || []).map(function (g, j) { return {x: g.x, y: g.y, ph: hash(j + 1.7) * 6.28}; }), cGull = dk ? 'rgba(255,205,215,0.6)' : '#8A4A5A';
  var xmin = ph ? W * 0.16 : W * 0.06, xmax = ph ? W - 24 : W * 0.9, sandTop = A.sandTop || shore + 50;
  var crabs = (A.crabs || []).map(function (c, j) { var s = c.s; return {x: c.x, y: c.y, s: s, mode: 0, tm: 0.5 + j * 1.3, v: 0, wk: 0, body: new Path2D(ell(0, 0, 13 * s, 8.5 * s)), cl1: new Path2D(leaf(0, 0, 10 * s, 4.5 * s, 0)), cl2: new Path2D(leaf(0, 0, 9 * s, 3.5 * s, 0)), cheer: 0, hop: 0, target: null, ymin: sandTop}; });
  var cCrab = dk ? '#C8505A' : '#E0584E';
  function drawCrab(c, C, t) { var s = C.s, w = C.mode ? C.wk * 18 : 0, ch = C.cheer, hy = -Math.abs(Math.sin(C.hop * Math.PI * 2)) * 9 * s * (C.hop > 0 ? 1 : 0);
    c.save(); c.translate(C.x, C.y);
    c.fillStyle = dk ? 'rgba(20,6,20,0.25)' : 'rgba(170,110,80,0.2)'; c.beginPath(); c.ellipse(0, 10 * s, 15 * s * (1 + hy / (40 * s)), 3 * s, 0, 0, 7); c.fill();
    c.translate(0, hy); c.strokeStyle = cCrab; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath();
    for (var j = 0; j < 3; j++) for (var sd = -1; sd <= 1; sd += 2) { var lift = C.mode ? Math.max(0, Math.sin(w + j * 2.1 + (sd > 0 ? Math.PI : 0))) * 3 * s : 0, sh2 = C.mode ? Math.sin(w + j * 2.1 + (sd > 0 ? Math.PI : 0)) * 2 * s : 0;
      c.moveTo(sd * 10 * s, (j - 1) * 3 * s); c.quadraticCurveTo(sd * (18 + j * 2) * s, -(4 - j * 2) * s - lift, sd * (21 + j * 3) * s + sh2, (6 + j * 2) * s - lift * 0.6); }
    var ax = 17 + 4 * ch, ay = -17 - 9 * ch;
    c.moveTo(-8 * s, -5 * s); c.quadraticCurveTo(-(16 + ch * 2) * s, -(10 + ch * 6) * s, -ax * s, ay * s); c.moveTo(8 * s, -5 * s); c.quadraticCurveTo((16 + ch * 2) * s, -(10 + ch * 6) * s, ax * s, ay * s);
    c.moveTo(-3.5 * s, -6 * s); c.lineTo(-4.5 * s, -13 * s); c.moveTo(3.5 * s, -6 * s); c.lineTo(4.5 * s, -13 * s); c.stroke();
    c.fillStyle = cCrab; c.fill(C.body);
    var clk = ch > 0 ? Math.sin(t * 16) * 0.3 * ch : 0;
    [[-1, -105, -140], [1, -75, -40]].forEach(function (q) { c.save(); c.translate(q[0] * ax * s, ay * s); c.save(); c.rotate((q[1] - q[0] * ch * 15) * Math.PI / 180); c.fill(C.cl1); c.restore(); c.rotate((q[2] + q[0] * ch * 10) * Math.PI / 180 + q[0] * clk); c.fill(C.cl2); c.restore(); });
    c.fillStyle = '#2A1420'; c.beginPath(); c.arc(-4.5 * s, -13.5 * s, 2 * s, 0, 7); c.arc(4.5 * s, -13.5 * s, 2 * s, 0, 7); c.fill(); c.restore(); }
  var shells = [], queue = 0, active = null, gGleam = null, gSun = null;
  var shell = b1_scallop(0, 0, ph ? 20 : 27, 0), shellP = new Path2D(shell.body), shellR = new Path2D(shell.rib), cShell = dk ? '#F0B8CC' : '#FFC9C9', cRib = dk ? 'rgba(140,60,100,0.55)' : 'rgba(210,120,110,0.6)';
  var starP = new Path2D(b1_star4(0, 0, 10));
  function start(t) {
    var sx0 = W * (ph ? 0.4 + Math.random() * 0.25 : 0.5 + Math.random() * 0.22), sy0 = shore + (ph ? 18 : 22);
    shells.forEach(function (S) { if (Math.abs(S.x - sx0) < 60) sx0 += 90 * (sx0 < W * 0.6 ? 1 : -1); });
    var S = {x: sx0, y: sy0, t0: t, deg: (Math.random() - 0.5) * 30}; shells.push(S); if (shells.length > 3) shells.shift();
    var best = null; crabs.forEach(function (C) { if (!best || Math.abs(C.x - sx0) + Math.abs(C.y - sy0) * 0.5 < Math.abs(best.x - sx0) + Math.abs(best.y - sy0) * 0.5) best = C; });
    active = {t0: t, S: S, C: best};
    if (best) { var side = best.x < sx0 ? -1 : 1; best.target = {x: sx0 + side * (ph ? 44 : 58) * best.s, y: Math.max(sy0 + 16 * best.s, shore + reach + SURGE + 2 + 30 * best.s), t: t + 0.8}; }
  }
  var glints = []; for (i = 0; i < (ph ? 10 : 16); i++) { var q = hash(i + 0.19), gy = hz + 4 + q * (shore - hz - 10); glints.push({x: sx + (hash(i + 0.71) - 0.5) * (sr * 1.2 + q * 60), y: gy, w: 3 + q * 10, sp: 0.5 + hash(i + 0.37) * 0.7, ph: hash(i + 0.93) * 6.28}); }
  var api = {
    step: function (dt, t, f) {
      if (active) { var u = t - active.t0; surge = b1_env(u, 0, 0.8, 0.95, 2.0); if (u > 5.2) { if (active.C) { active.C.cheer = 0; active.C.hop = 0; } active = null; if (queue > 0) { queue--; start(t); } } }
      else surge = 0;
      crabs.forEach(function (C) {
        if (C.target && t >= C.target.t) { var dx = C.target.x - C.x, dy = C.target.y - C.y, d = Math.hypot(dx, dy), spd = 95 * C.s;
          if (d > 2) { var m = Math.min(d, spd * dt); C.x += dx / d * m; C.y += dy / d * m; C.mode = 1; C.wk += dt; }
          else { C.target = null; C.mode = 0; C.ymin = Math.min(C.ymin, C.y); C.tm = 3; C.hopT = t; } return; }
        if (C.hopT && t - C.hopT < 1.8) { var hu = t - C.hopT; C.cheer = b1_env(hu, 0, 0.2, 1.5, 1.8); C.hop = hu < 1.2 ? hu / 0.6 : 0; return; } else if (C.hopT) { C.hopT = 0; C.cheer = 0; C.hop = 0; }
        C.tm -= dt;
        if (C.mode) { C.x += C.v * dt; C.wk += dt; if (C.x < xmin || C.x > xmax) { C.x = Math.max(xmin, Math.min(xmax, C.x)); C.tm = 0; } if (C.tm <= 0) { C.mode = 0; C.tm = 1.5 + Math.random() * 3.5; } }
        else if (C.tm <= 0) { var dir = Math.random() < 0.5 ? -1 : 1; if (C.x + dir * 60 < xmin || C.x + dir * 60 > xmax) dir = -dir; C.v = dir * 38 * C.s; C.mode = 1; C.tm = 0.5 + Math.random() * 1.1; } });
      shells = shells.filter(function (S) { return t - S.t0 < 40; });
    },
    draw: function (ca, cb, t, f) {
      var j, u = active ? t - active.t0 : 99;
      shells.forEach(function (S) { var su = t - S.t0, al = b1_cl((su - 0.6) / 0.5) * (1 - b1_cl((su - 34) / 6)); if (al <= 0) return; ca.save(); ca.globalAlpha = al; ca.translate(S.x, S.y); ca.rotate(S.deg * Math.PI / 180);
        ca.fillStyle = dk ? 'rgba(40,10,40,0.25)' : 'rgba(170,110,80,0.2)'; ca.beginPath(); ca.ellipse(2, 7, 24, 5, 0, 0, 7); ca.fill(); ca.fillStyle = cShell; ca.fill(shellP); ca.strokeStyle = cRib; ca.lineWidth = 1.3; ca.stroke(shellR); ca.restore(); });
      var e0 = 0.5 + 0.5 * Math.sin(t * 0.5);
      for (j = 0; j < NS; j++) { var x = sh[j][0], e = 0.5 + 0.5 * Math.sin(t * 0.5 + 0.9 * Math.sin(t * 0.17) - x * 0.0035 + 0.6 * Math.sin(x * 0.011)); e *= 0.8 + 0.2 * Math.sin(t * 0.23 + x * 0.004); ext[j] = sh[j][1] + 2 + reach * e + surge * SURGE * (0.85 + 0.15 * Math.sin(x * 0.02)); }
      ca.beginPath(); for (j = 0; j < NS; j++) { if (j) ca.lineTo(wash[j][0], wash[j][1]); else ca.moveTo(wash[j][0], wash[j][1]); } for (j = NS - 1; j >= 0; j--) ca.lineTo(sh[j][0], ext[j]); ca.closePath(); ca.fillStyle = cFoam; ca.fill();
      ca.beginPath(); for (j = 0; j < NS; j++) { if (j) ca.lineTo(sh[j][0], sh[j][1] + 1); else ca.moveTo(sh[j][0], sh[j][1] + 1); } for (j = NS - 1; j >= 0; j--) ca.lineTo(sh[j][0], ext[j]); ca.closePath(); ca.fillStyle = cWet + ((dk ? 0.12 : 0.28) + 0.1 * surge) + ')'; ca.fill();
      ca.lineCap = 'round'; ca.lineJoin = 'round'; ca.strokeStyle = cEdge; ca.lineWidth = 2.2; ca.beginPath(); for (j = 0; j < NS; j++) { if (j) ca.lineTo(sh[j][0], ext[j]); else ca.moveTo(sh[j][0], ext[j]); } ca.stroke();
      ca.lineWidth = 1.6; ca.globalAlpha = 0.7; ca.beginPath(); for (j = 0; j < NS; j++) { var wy = wash[j][1] + 2 + Math.sin(t * 0.6 + j * 0.3) * 1.5; if (j) ca.lineTo(wash[j][0], wy); else ca.moveTo(wash[j][0], wy); } ca.stroke(); ca.globalAlpha = 1;
      ca.strokeStyle = cGull; ca.lineWidth = 1.5; ca.beginPath();
      gulls.forEach(function (g) { var s = 1.2, x = g.x + Math.sin(t * 0.08 + g.ph) * 60, y = g.y + Math.sin(t * 0.2 + g.ph * 2) * 9, fp = Math.sin(t * 2.2 + g.ph * 3) * (0.3 + 0.7 * Math.max(0, Math.sin(t * 0.35 + g.ph)));
        ca.moveTo(x - 7 * s, y - 3 * s + fp * 2.6 * s); ca.quadraticCurveTo(x - 3 * s, y - 5 * s + fp * 1.2 * s, x, y); ca.quadraticCurveTo(x + 3 * s, y - 5 * s + fp * 1.2 * s, x + 7 * s, y - 3 * s + fp * 2.6 * s); });
      ca.stroke();
      for (i = 0; i < glints.length; i++) { var G = glints[i], a = Math.pow(Math.max(0, Math.sin(t * G.sp + G.ph)), 10); if (a < 0.03) continue; ca.strokeStyle = (dk ? 'rgba(255,200,170,' : 'rgba(255,250,225,') + (0.85 * a) + ')'; ca.lineWidth = 1.6; ca.beginPath(); ca.moveTo(G.x - G.w, G.y); ca.lineTo(G.x + G.w, G.y); ca.stroke(); }
      if (active) { var gl = b1_env(u, 1.1, 1.5, 2.6, 3.4); if (gl > 0) { if (!gGleam) gGleam = b1_glow(cb, dk ? '#FFE0F0' : '#FFFFFF', 0.8); var S = active.S; b1_dot(cb, gGleam, S.x, S.y - 8, 40 * gl); cb.save(); cb.translate(S.x + 8, S.y - 14); cb.rotate(u * 0.8); cb.scale(gl * 1.5, gl * 1.5); cb.fillStyle = '#FFFFFF'; cb.fill(starP); cb.restore(); } }
      crabs.forEach(function (C) { drawCrab(cb, C, t); });
      if (fronds.length) { var d = b1_dpr(cb); if (!nuts || Math.abs(d - fd) > 0.01) buildFronds(d);
        var ox = Math.round((crown[0] - fR) * fd), oy = Math.round((crown[1] - fR) * fd); cb.save(); cb.setTransform(1, 0, 0, 1, 0, 0);
        // each frond swings about the crown (its base stays put), so nothing slides or jitters where they meet
        var cxp = crown[0] * fd, cyp = crown[1] * fd;
        fronds.forEach(function (F) { var a = (Math.sin(t * 0.55 + F.ph) * 1.6 + Math.sin(t * 0.21 + F.ph * 1.7) * 1.1) * F.k * Math.PI / 180;
          cb.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), cxp, cyp); F.t.forEach(function (T) { cb.drawImage(T.cv, T.x - fR * fd, T.y - fR * fd); }); });
        cb.setTransform(1, 0, 0, 1, 0, 0);
        b1_blit(cb, nuts, ox, oy); cb.restore(); }
    },
    finish: function (t) { if (active) queue = Math.min(queue + 1, 2); else start(t); }
  };
  return api;
};

// 4. Galaxy
function setAnim(a) { ANIM = a; }
// buildScene at any size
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
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, UIC: UIC};
})(),
(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function circ(x, y, r) { return 'M' + PT(x - r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + n1(2 * r) + ' 0 a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + n1(-2 * r) + ' 0 '; }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(2 * rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(-2 * rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function rotp(pts, cx, cy, ang) { var a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(function (p) { return [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]; }); }
function rotEll(x, y, rx, ry, ang) { var pts = []; for (var i = 0; i < 22; i++) { var t = i / 22 * Math.PI * 2; pts.push([rx * Math.cos(t), ry * Math.sin(t)]); } return poly(rotp(pts, x, y, ang)); }
function rect(x, y, w, h) { return 'M' + PT(x, y) + ' h' + n1(w) + ' v' + n1(h) + ' h' + n1(-w) + ' Z '; }
function spread(x0, y0, w, h, cw, ch, rnd, jit) { var nx = Math.max(1, Math.round(w / cw)), ny = Math.max(1, Math.round(h / ch)), gx = w / nx, gy = h / ny, out = []; for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var sh = (j % 2) ? gx * 0.25 : -gx * 0.25; out.push({x: x0 + (i + 0.5) * gx + sh * 0.6 + (rnd() - 0.5) * gx * jit, y: y0 + (j + 0.5) * gy + (rnd() - 0.5) * gy * jit, r: rnd(), q: rnd(), k: rnd(), i: i, j: j}); } return out; }
function E() { return {d: '', c: 'none'}; }
function S() { return {d: '', c: 'none', w: 1}; }
// Fills a..h, then the extra fills i..p (drawn after h, before the strokes), then strokes s and t
function Lay(blur) { return {blur: blur, a: E(), b: E(), c: E(), d: E(), e: E(), f: E(), g: E(), h: E(), i: E(), j: E(), k: E(), l: E(), m: E(), n: E(), o: E(), p: E(), s: S(), t: S()}; }
function add(L, k, d, c) { L[k].d += d; if (c) L[k].c = c; }
function stk(L, k, d, c, w) { L[k].d += d; if (c) L[k].c = c; if (w) L[k].w = w; }

var ANIM = null;
var SCENES = {};


// scenes_b1.js
function b1_star4(x, y, r) { var k = r * 0.16; return 'M' + PT(x, y - r) + ' Q' + PT(x + k, y - k) + ' ' + PT(x + r, y) + ' Q' + PT(x + k, y + k) + ' ' + PT(x, y + r) + ' Q' + PT(x - k, y + k) + ' ' + PT(x - r, y) + ' Q' + PT(x - k, y - k) + ' ' + PT(x, y - r) + ' Z '; }
function b1_arc(cx, cy, rx, ry, deg, front) { var a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return 'M' + PT(cx - rx * c, cy - rx * s) + ' A' + n1(rx) + ' ' + n1(ry) + ' ' + deg + ' 0 ' + (front ? 0 : 1) + ' ' + PT(cx + rx * c, cy + rx * s) + ' '; }
// is (x, y) within pad of the ringed planet's outer ring ellipse (tilted -16 degrees)
function b1_inRing(x, y, cx, cy, R, pad) { var t = -16 * Math.PI / 180, dx = x - cx, dy = y - cy, ex = dx * Math.cos(t) + dy * Math.sin(t), ey = -dx * Math.sin(t) + dy * Math.cos(t), a = R * 2.21 + pad, b = R * 0.63 + pad; return ex * ex / (a * a) + ey * ey / (b * b) < 1; }
SCENES.galaxy = function (W, H, dk, rnd) {
  var ph = H > W, far = Lay(26), refl = Lay(10), mid = Lay(0.8), near = Lay(0);
  var sky = dk ? 'radial-gradient(130% 100% at 65% 55%,#1E1552 0%,#110C36 50%,#0B0820 100%)' : 'radial-gradient(130% 100% at 65% 55%,#FFFFFF 0%,#F1EDFD 45%,#E1D9F8 100%)';
  var A = ph ? [-40, H * 0.9] : [-40, H * 0.98], B = ph ? [W + 40, H * 0.3] : [W + 40, H * 0.02], dx = B[0] - A[0], dy = B[1] - A[1], dl = Math.hypot(dx, dy), u = [dx / dl, dy / dl], v = [-u[1], u[0]], bw = ph ? 120 : 150;
  function onB(t, o) { return [A[0] + dx * t + v[0] * o, A[1] + dy * t + v[1] * o]; }
  var cols = dk ? ['rgba(130,90,255,0.45)', 'rgba(230,110,200,0.32)', 'rgba(90,150,255,0.35)'] : ['rgba(160,135,255,0.42)', 'rgba(250,170,215,0.45)', 'rgba(150,200,255,0.45)'];
  for (var i = 0; i < 14; i++) { var t = i / 13, p = onB(t, (rnd() - 0.5) * bw * 0.9), k = i % 3; add(far, 'abc'[k], ell(p[0], p[1], bw * (0.9 + rnd() * 0.9), bw * (0.5 + rnd() * 0.5)), cols[k]); }
  spread(0, 0, W, H, 380, 380, rnd, 1).forEach(function (c) { if (c.q < 0.45) add(far, 'd', circ(c.x, c.y, 60 + c.r * 70), dk ? 'rgba(110,80,220,0.2)' : 'rgba(200,185,255,0.35)'); });
  var dust = '', dust2 = '', core = '';
  for (i = 0; i < (ph ? 380 : 620); i++) { var o = (rnd() + rnd() + rnd() - 1.5) * bw * 0.9, q = onB(rnd(), o); if (Math.abs(o) < bw * 0.35 && rnd() < 0.5) dust2 += circ(q[0], q[1], 0.6 + rnd() * 1.1); else dust += circ(q[0], q[1], 0.5 + rnd() * 0.9); }
  for (i = 0; i < 18; i++) { var q2 = onB(i / 17 + (rnd() - 0.5) * 0.05, (rnd() - 0.5) * bw * 0.4); core += ell(q2[0], q2[1], 50 + rnd() * 40, 14 + rnd() * 12); }
  add(refl, 'a', core, dk ? 'rgba(200,180,255,0.1)' : 'rgba(255,255,255,0.22)');
  add(mid, 'a', dust, dk ? 'rgba(220,210,255,0.6)' : 'rgba(120,95,220,0.35)'); add(mid, 'b', dust2, dk ? 'rgba(255,240,250,0.85)' : 'rgba(150,110,240,0.55)');
  var m = ph ? [W * 0.24, H * 0.75, 20] : [W * 0.93, H * 0.16, 26];
  var st = '', st2 = '', sp1 = '', sp2 = '', glow = '';
  var RINGD1 = '#C9A0E5', RINGD2 = '#8C75D5';
  var rx0 = W * (ph ? 0.64 : 0.76), ry0 = H * (ph ? 0.6 : 0.5), R = ph ? 46 : 64, tilt = -16;
  spread(0, 0, W, H, 46, 46, rnd, 1).forEach(function (c) { if (c.q < 0.5) st += circ(c.x, c.y, 0.7 + c.r * 1.2); else if (c.q < 0.56) st2 += circ(c.x, c.y, 1.6 + c.r); });
  spread(0, 0, W, H, ph ? 110 : 150, ph ? 120 : 150, rnd, 1).forEach(function (c) { if (c.q < 0.4) { var r = 4 + c.r * 6; if (Math.hypot(c.x - m[0], c.y - m[1]) < m[2] + r + 6 || b1_inRing(c.x, c.y, rx0, ry0, R, r + 4)) return; if (ANIM) (ANIM.sparks = ANIM.sparks || []).push({x: c.x, y: c.y, r: r, pink: c.k >= 0.6}); else if (c.k < 0.6) sp1 += b1_star4(c.x, c.y, r); else sp2 += b1_star4(c.x, c.y, r); glow += circ(c.x, c.y, r * 1.6); } });
  add(mid, 'c', st, dk ? 'rgba(255,255,255,0.8)' : 'rgba(107,78,230,0.35)'); add(mid, 'd', st2, dk ? '#FFE9B8' : 'rgba(214,120,190,0.5)');
  add(far, 'e', glow, dk ? 'rgba(190,170,255,0.55)' : 'rgba(170,140,255,0.4)');
  add(near, 'a', sp1, dk ? '#F4F0FF' : '#8C74F0'); add(near, 'b', sp2, dk ? '#FFD9F0' : '#E28AC6');
  var cx0 = W * (ph ? 0.08 : 0.58), cy0 = ph ? H * 0.46 : H * 0.07, cs = ph ? 250 : 320, dip = [[0, 0.3], [0.18, 0.26], [0.33, 0.34], [0.47, 0.41], [0.53, 0.62], [0.76, 0.66], [0.8, 0.45], [0.47, 0.41]].map(function (p) { return [cx0 + p[0] * cs, cy0 + p[1] * cs * 0.7]; }), cd = '';
  var cl = ''; for (i = 0; i < dip.length - 1; i++) { var e0 = dip[i], e1 = dip[i + 1], ll = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]), nx = -(e1[1] - e0[1]) / ll * 0.6, ny = (e1[0] - e0[0]) / ll * 0.6; cl += poly([[e0[0] + nx, e0[1] + ny], [e1[0] + nx, e1[1] + ny], [e1[0] - nx, e1[1] - ny], [e0[0] - nx, e0[1] - ny]]); }
  if (ANIM) { ANIM.dip = dip; ANIM.cs = cs; } else { add(mid, 'f', cl, dk ? 'rgba(200,190,255,0.4)' : 'rgba(107,78,230,0.3)');
  dip.forEach(function (p) { cd += circ(p[0], p[1], 2.4); }); add(mid, 'e', cd, dk ? '#FFFFFF' : '#7A5EEA'); }
  var PR = ph ? 430 : 720, pcx = ph ? W * 0.12 : W * 0.24, pcy = ph ? H + PR - 120 : H + PR - 150;
  add(far, 'f', circ(pcx, pcy, PR + 36), dk ? 'rgba(157,134,255,0.6)' : 'rgba(157,134,255,0.45)');
  add(near, 'c', circ(pcx, pcy, PR), dk ? '#221A58' : '#C9BCF5');
  var pb = ''; for (i = 1; i < 6; i++) { var yb = pcy - PR + i * (ph ? 22 : 28), hw = Math.sqrt(Math.max(0, PR * PR - (yb - pcy) * (yb - pcy))); pb += ell(pcx, yb, hw * 0.98, (ph ? 5 : 7) + i); }
  add(near, 'd', pb, dk ? 'rgba(120,100,220,0.25)' : 'rgba(255,255,255,0.35)');
  stk(near, 't', 'M' + PT(pcx - PR * 0.98, pcy - PR * 0.2) + ' A' + PR + ' ' + PR + ' 0 0 1 ' + PT(pcx + PR * 0.98, pcy - PR * 0.2) + ' ', dk ? 'rgba(190,175,255,0.8)' : 'rgba(255,255,255,0.85)', 3);
  add(far, 'g', circ(rx0, ry0, R * 2.1), dk ? 'rgba(200,140,255,0.4)' : 'rgba(255,200,230,0.5)');
  stk(mid, 's', b1_arc(rx0, ry0, R * 2.1, R * 0.52, tilt, false), dk ? RINGD1 : '#D59DE8', R * 0.22);
  stk(mid, 't', b1_arc(rx0, ry0, R * 1.62, R * 0.38, tilt, false), dk ? RINGD2 : '#C1B1FA', R * 0.14);
  add(near, 'e', circ(rx0, ry0, R), dk ? '#7A5AD8' : '#F2B6C8');
  var bands = ''; [-0.55, -0.15, 0.3, 0.62].forEach(function (f, j) { var yy = f * R, hw = Math.sqrt(R * R - yy * yy) * 0.97; bands += rotEll(rx0 - yy * Math.sin(tilt * Math.PI / 180), ry0 + yy * Math.cos(tilt * Math.PI / 180), hw, R * (0.07 + j * 0.02), tilt); });
  var shd = []; for (i = 0; i <= 20; i++) { var aa = -Math.PI / 2 + i / 20 * Math.PI; shd.push([rx0 + R * Math.cos(aa), ry0 + R * Math.sin(aa)]); } for (i = 20; i >= 0; i--) { var ab = -Math.PI / 2 + i / 20 * Math.PI; shd.push([rx0 + R * 0.45 * Math.cos(ab), ry0 + R * Math.sin(ab)]); }
  add(near, 'f', bands, dk ? 'rgba(255,190,240,0.3)' : 'rgba(255,240,230,0.55)');
  add(near, 'g', poly(rotp(shd.map(function (p) { return [p[0] - rx0, p[1] - ry0]; }), rx0, ry0, 25)), dk ? 'rgba(10,6,40,0.4)' : 'rgba(120,70,150,0.2)');
  stk(near, 's', b1_arc(rx0, ry0, R * 2.1, R * 0.52, tilt, true), dk ? RINGD1 : '#D59DE8', R * 0.22);
  var ib = [], ob = [], ta = tilt * Math.PI / 180, ca = Math.cos(ta), sa = Math.sin(ta), hwb = R * 0.07;
  for (i = 0; i <= 40; i++) { var th = Math.PI * i / 40, ex = Math.cos(th), ey = Math.sin(th);
    ib.push([rx0 + (R * 1.62 - hwb) * ex * ca - (R * 0.38 - hwb) * ey * sa, ry0 + (R * 1.62 - hwb) * ex * sa + (R * 0.38 - hwb) * ey * ca]);
    ob.unshift([rx0 + (R * 1.62 + hwb) * ex * ca - (R * 0.38 + hwb) * ey * sa, ry0 + (R * 1.62 + hwb) * ex * sa + (R * 0.38 + hwb) * ey * ca]); }
  add(near, 'h', poly(ib.concat(ob)) + circ(ib[0][0] / 2 + ob[40][0] / 2, ib[0][1] / 2 + ob[40][1] / 2, hwb) + circ(ib[40][0] / 2 + ob[0][0] / 2, ib[40][1] / 2 + ob[0][1] / 2, hwb), dk ? RINGD2 : '#C1B1FA');
  add(far, 'h', circ(m[0], m[1], m[2] * 2.2), dk ? 'rgba(180,220,255,0.35)' : 'rgba(170,210,255,0.5)');
  add(mid, 'h', circ(m[0], m[1], m[2]), dk ? '#A9C4F2' : '#BFD6F7');
  var ss = ph ? [W * 0.9, H * 0.46] : [W * 0.6, H * 0.36], sl = ph ? 110 : 170;
  if (ANIM) { ANIM.ring = [rx0, ry0, R]; ANIM.planet = [pcx, pcy, PR]; ANIM.moon = m; ANIM.ss = [ss[0], ss[1], sl]; }
  else { add(mid, 'g', poly([[ss[0], ss[1] - 2.2], [ss[0] + sl * 0.88, ss[1] - sl * 0.47], [ss[0], ss[1] + 2.2]]), dk ? 'rgba(255,245,230,0.75)' : 'rgba(140,110,240,0.6)');
  add(mid, 'e', circ(ss[0], ss[1], 3.2), dk ? '#FFFFFF' : '#7A5EEA'); }
  return {sky: sky, far: far, refl: refl, mid: mid, near: near};
};

// 5. Northern Lights
function pad(x, y, r, a0) { var pts = [[x, y]]; for (var i = 0; i <= 26; i++) { var a = a0 + 0.3 + i / 26 * (Math.PI * 2 - 0.6); pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } return poly(pts); }
function jelly(L, keyBell, keyIn, x, y, r, colB, colIn) { var dome = [], i; for (i = 0; i <= 20; i++) { var a = Math.PI + i / 20 * Math.PI; dome.push([x + r * Math.cos(a), y + r * 0.85 * Math.sin(a)]); } for (i = 0; i <= 16; i++) { var xx = x + r - i / 16 * 2 * r; dome.push([xx, y + r * 0.1 + Math.abs(Math.sin(i / 16 * Math.PI * 4)) * r * 0.12]); } add(L, keyBell, poly(dome), colB); add(L, keyIn, ell(x, y - r * 0.28, r * 0.55, r * 0.4), colIn); }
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
  var star = new Path2D(b1_star4(0, 0, 10)), cS1 = dk ? '#F4F0FF' : '#8C74F0', cS2 = dk ? '#FFD9F0' : '#E28AC6';
  var sparks = (A.sparks || []).map(function (s, j) { return {x: s.x, y: s.y, r: s.r, pink: s.pink, w: 0.5 + hash(j + 0.4) * 0.7, ph: hash(j + 2.7) * 6.28}; });
  var mo = A.moon || [-1e4, -1e4, 0], rg = A.ring, tw = []; for (i = 0; i < (ph ? 18 : 34); i++) { var tx = hash(i + 11.1) * W, ty = hash(i + 12.7) * H; if (Math.hypot(tx - mo[0], ty - mo[1]) < mo[2] + 10 || (rg && b1_inRing(tx, ty, rg[0], rg[1], rg[2], 8))) continue; tw.push({x: tx, y: ty, w: 0.4 + hash(i + 13.3) * 0.6, ph: hash(i + 14.9) * 6.28, r: 2 + hash(i + 15.2) * 2.5}); }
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
      dust.forEach(function (d) { var a = t - d.t0, al = Math.min(1, a * 4) * (1 - b1_ss((a - 1.5) / 1.3)), tw1 = 0.6 + 0.4 * Math.sin(t * 9 + d.ph); ca.globalAlpha = al * tw1; ca.save(); ca.translate(d.x, d.y); ca.rotate(d.ph + a); var s = d.r / 10 * (d.r > 3 ? 1.9 : 1); ca.scale(s, s); if (dk) b1_dot(ca, gStar, 0, 0, 22); ca.fillStyle = d.c; if (d.r > 3) ca.fill(star); else { ca.beginPath(); ca.arc(0, 0, 8, 0, 7); ca.fill(); } ca.restore(); });
      ca.globalAlpha = 1; ca.restore();
      sparks.forEach(function (s) { var k = 0.5 + 0.5 * Math.sin(t * s.w + s.ph), sc = s.r / 10 * (0.72 + 0.4 * k); ca.save(); ca.globalAlpha = 0.65 + 0.35 * k; ca.translate(s.x, s.y); ca.rotate(Math.sin(t * 0.2 + s.ph) * 0.15); ca.scale(sc, sc); ca.fillStyle = s.pink ? cS2 : cS1; ca.fill(star); ca.restore(); });
      ca.fillStyle = dk ? '#FFFFFF' : '#9A82F2';
      tw.forEach(function (s) { var a = Math.pow(Math.max(0, Math.sin(t * s.w + s.ph)), 6); if (a < 0.04) return; ca.save(); ca.globalAlpha = a * (dk ? 0.9 : 0.6); ca.translate(s.x, s.y); var sc = s.r / 10 * (0.6 + 0.4 * a); ca.scale(sc, sc); ca.fill(star); ca.restore(); });
      ca.globalAlpha = 1;
    },
    finish: function (t) { if (act) queue = Math.min(queue + 1, 2); else start(t); }
  };
  return api;
};

// 5. Northern Lights
function setAnim(a) { ANIM = a; }
// buildScene at any size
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
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, UIC: UIC};
})(),
(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function circ(x, y, r) { return 'M' + PT(x - r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + n1(2 * r) + ' 0 a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + n1(-2 * r) + ' 0 '; }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(2 * rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(-2 * rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function rotp(pts, cx, cy, ang) { var a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(function (p) { return [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]; }); }
function leaf(x, y, len, w, ang) { var pts = [], i; for (i = 0; i <= 12; i++) { var t = i / 12; pts.push([t * len, w * Math.sin(Math.PI * t) * (1 - 0.35 * t)]); } for (i = 11; i > 0; i--) { var u = i / 12; pts.push([u * len, -w * 0.7 * Math.sin(Math.PI * u) * (1 - 0.35 * u)]); } return poly(rotp(pts, x, y, ang)); }
function rect(x, y, w, h) { return 'M' + PT(x, y) + ' h' + n1(w) + ' v' + n1(h) + ' h' + n1(-w) + ' Z '; }
function rrect(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); return 'M' + PT(x + r, y) + ' h' + n1(w - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(r) + ' v' + n1(h - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(r) + ' h' + n1(-(w - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(-r) + ' v' + n1(-(h - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(-r) + ' Z '; }
function lerp(a, b, t) { return a + (b - a) * t; }
function spread(x0, y0, w, h, cw, ch, rnd, jit) { var nx = Math.max(1, Math.round(w / cw)), ny = Math.max(1, Math.round(h / ch)), gx = w / nx, gy = h / ny, out = []; for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var sh = (j % 2) ? gx * 0.25 : -gx * 0.25; out.push({x: x0 + (i + 0.5) * gx + sh * 0.6 + (rnd() - 0.5) * gx * jit, y: y0 + (j + 0.5) * gy + (rnd() - 0.5) * gy * jit, r: rnd(), q: rnd(), k: rnd(), i: i, j: j}); } return out; }
function below(pts, bottom) { return poly(pts.concat([[pts[pts.length - 1][0], bottom], [pts[0][0], bottom]])); }
function E() { return {d: '', c: 'none'}; }
function S() { return {d: '', c: 'none', w: 1}; }
// Fills a..h, then the extra fills i..p (drawn after h, before the strokes), then strokes s and t
function Lay(blur) { return {blur: blur, a: E(), b: E(), c: E(), d: E(), e: E(), f: E(), g: E(), h: E(), i: E(), j: E(), k: E(), l: E(), m: E(), n: E(), o: E(), p: E(), s: S(), t: S()}; }
function add(L, k, d, c) { L[k].d += d; if (c) L[k].c = c; }
function stk(L, k, d, c, w) { L[k].d += d; if (c) L[k].c = c; if (w) L[k].w = w; }

var ANIM = null;
var SCENES = {};


// scenes_b1.js
function b2_y(base, waves, x) { var y = base; for (var k = 0; k < waves.length; k++) y += waves[k][0] * Math.sin(x / waves[k][1] + waves[k][2]); return y; }
function b2_ridge(W, base, waves, step) { var pts = []; for (var x = -60; x <= W + 60; x += step) pts.push([x, b2_y(base, waves, x)]); return pts; }
function b2_pine(x, y, h, w, n) {
  n = n || 4; var top = y - h, bot = y - h * 0.02, th = (bot - top) / n, Lp = [[x, top]], Rp = [], caps = '', tw = Math.max(1, w * 0.06);
  for (var i = 1; i <= n; i++) { var b = top + th * i, hw = w / 2 * (0.3 + 0.7 * i / n), t0 = i === 1 ? top : top + th * (i - 1) - th * 0.22;
    Lp.push([x - hw, b]); Rp.unshift([x + hw, b]);
    if (i < n) { Lp.push([x - hw * 0.4, b - th * 0.22]); Rp.unshift([x + hw * 0.4, b - th * 0.22]); }
    caps += poly([[x - hw * 0.82, b - th * 0.14], [x, t0 - 0.6], [x + hw * 0.82, b - th * 0.14], [x + hw * 0.62, b - th * 0.26], [x, t0 + th * 0.22], [x - hw * 0.62, b - th * 0.26]]);
  }
  return {d: poly(Lp.concat([[x - tw, bot], [x - tw, y + 3], [x + tw, y + 3], [x + tw, bot]], Rp).reverse()), snow: caps};
}
// Snowman: the part of circle 1 that circle 2 doesn't cover (a shaded crescent)
SCENES.forest = function (W, H, dk, rnd) {
  var ph = H > W, far = Lay(4), refl = Lay(1.6), mid = Lay(0.8), near = Lay(0);
  var sky = dk ? 'linear-gradient(180deg,#0B140E 0%,#15241E 40%,#26392F 70%,#26392F 100%)' : 'linear-gradient(180deg,#D6E4D6 0%,#EEF3E6 40%,#F8F2DE 70%,#F8F2DE 100%)';
  var mx = W * (ph ? 0.72 : 0.7), my = ph ? H * 0.36 : H * 0.2;
  if (dk) { add(far, 'a', circ(mx, my, 90), 'rgba(200,230,210,0.25)'); add(far, 'b', circ(mx, my, 22), '#EEF4E6'); spread(0, 0, W, H * 0.4, 46, 46, rnd, 1).forEach(function (c) { if (c.q < 0.45 && c.y < H * 0.4 - (ph ? 72 : 88)) add(refl, 'h', circ(c.x, c.y, 0.6 + c.r), 'rgba(240,255,240,0.75)'); }); }
  else { add(far, 'a', circ(mx, my, 120), 'rgba(255,248,215,0.95)'); spread(0, 0, W, 10, 240, 10, rnd, 0.6).forEach(function (c) { add(far, 'b', poly([[c.x + 60, -40], [c.x + 110, -40], [c.x - 150 + c.r * 80, H + 40], [c.x - 260 + c.r * 80, H + 40]]), 'rgba(255,250,220,0.35)'); }); }
  var bases = ph ? [0.42, 0.52, 0.63, 0.76] : [0.4, 0.5, 0.62, 0.76], hs = ph ? [[34, 26], [48, 34], [66, 44], [90, 60]] : [[40, 34], [60, 44], [84, 56], [116, 70]];
  var cl = dk ? ['#34493E', '#293D33', '#1F3228', '#16261D'] : ['#AFC8B2', '#8DB095', '#6C9878', '#4D8060'];
  var mist = dk ? 'rgba(160,200,180,0.15)' : 'rgba(244,247,238,0.45)';
  var slots = [[far, 'c', 'd'], [refl, 'a', 'b'], [refl, 'c', 'd'], [mid, 'a', 'b']];
  bases.forEach(function (bf, li) {
    var base = H * bf, wv = [[8 + li * 3, 150 + li * 40, li * 1.3], [4, 55, li * 2.1]], d = below(b2_ridge(W, base - hs[li][0] * 0.4, wv, 12), H + 40), stepv = hs[li][0] * 0.28;
    for (var x = -20; x < W + 20; x += stepv * (0.6 + rnd() * 0.9)) { var h = hs[li][0] + rnd() * hs[li][1] * (0.6 + 0.4 * Math.sin(x / 130 + li)); d += b2_pine(x, b2_y(base, wv, x) + 6, h, h * 0.36, li < 2 ? 3 : 4).d; }
    var L = slots[li][0]; add(L, slots[li][1], d, cl[li]);
    var mb = b2_ridge(W, base - hs[li][0] * 0.22, [[14, 90 + li * 30, li], [6, 37, li * 2]], 14); add(L, slots[li][2], poly(mb.concat([[W + 60, base + 90], [-60, base + 90]])), mist);
  });
  var gb = H * (ph ? 0.87 : 0.86), gw = [[10, 170, 0.8], [5, 60, 2.0]];
  add(near, 'a', below(b2_ridge(W, gb, gw, 10), H + 10), dk ? '#0C1712' : '#3F6E4A');
  var big = ph ? [[-4, H - 40, 330], [W + 4, H - 50, 280]] : [[20, H - 20, 420], [W - 20, H, 560], [W - 120, H - 30, 380]], bp = '';
  var solid = [];
  var bigP = ''; big.forEach(function (b) { bigP += b2_pine(b[0], b[1], b[2], b[2] * 0.4, 6).d; solid.push({r: 1, y: b[1], tri: [b[0], b[1] - b[2], b[2] * 0.2]}); });
  var front = [], cPine = dk ? '#09120D' : '#2E5A3A', cFern = dk ? '#1F3A28' : '#4E8A58', cGrass = dk ? '#2A4A32' : '#5E9A5A';
  function fr(x0, x1, top, y, parts) { if (ANIM) front.push({x0: x0, x1: x1, top: top, y: y, parts: parts}); }
  (ph ? [0.52, 0.86] : [0.36, 0.53, 0.7]).forEach(function (f) { for (var k = 0; k < 2; k++) { var x = W * f + k * (ph ? 22 : 34) + rnd() * 10, h = (ph ? 90 : 120) * (1 - k * 0.3) + rnd() * 30, gy = b2_y(gb, gw, x) + 14, pd = b2_pine(x, gy, h, h * 0.38, 5).d; bp += pd; solid.push({r: 1, y: gy, tri: [x, gy - h, h * 0.19]}); fr(x - h * 0.2, x + h * 0.2, gy - h, gy, [[pd, cPine]]); } });
  // back to front: ferns at the treeline, the small pines, the nearer ferns, rocks and mushrooms, then the big pines
  add(near, 'c', bp, dk ? '#09120D' : '#2E5A3A'); add(near, 'i', bigP, dk ? '#09120D' : '#2E5A3A');
  var fern = '', fern0 = '';
  (ph ? [[0.3, 1], [0.7, 0.9]] : [[0.45, 1], [0.62, 0.8], [0.8, 1.1]]).forEach(function (f) { var x0 = W * f[0], y0 = b2_y(gb, gw, x0) + 12, s = f[1] * (ph ? 0.8 : 1), fd = ''; for (var k = 0; k < 7; k++) fd += leaf(x0, y0, 44 * s + rnd() * 14, 8 * s, -90 + (k - 3) * 24 + (rnd() - 0.5) * 8); fern0 += fd; fr(x0 - 60 * s, x0 + 60 * s, y0 - 60 * s, y0, [[fd, cFern]]); });
  var grass = '', rocks = '', moss = '', caps = '', stems2 = '', rk = [], mu = [], items = [];
  (ph ? [[0.62, 1], [0.22, 0.8]] : [[0.4, 1.1], [0.57, 0.8], [0.27, 1], [0.125, 0.9]]).forEach(function (r) { var x0 = W * r[0], y0 = b2_y(gb, gw, x0) + (ph ? 26 : 34), rr = (ph ? 20 : 26) * r[1]; rk.push([x0, y0, rr]); solid.push({r: 3, y: y0 + rr * 0.6, box: [x0 - rr, x0 + rr * 1.45, y0 - rr * 0.62]}); });
  (ph ? [[0.42, 1], [0.8, 0.9]] : [[0.48, 1], [0.66, 0.9], [0.78, 1.1]]).forEach(function (m) { var x0 = W * m[0], y0 = b2_y(gb, gw, x0) + (ph ? 22 : 30), ms = (ph ? 0.8 : 1) * m[1]; mu.push([x0, y0, ms]); solid.push({r: 4, y: y0 + 2, box: [x0 - 16 * ms, x0 + 16 * ms, y0 - 24 * ms]}); });
  function b2_hits(o, x0, x1, top, y) {
    if (o.box) return x0 < o.box[1] && x1 > o.box[0] && top < o.y && y > o.box[2];
    var t = o.tri; for (var i = 0; i <= 4; i++) for (var j = 0; j <= 3; j++) { var px = lerp(x0, x1, i / 4), py = lerp(top, y, j / 3); if (py > t[1] && py < o.y && Math.abs(px - t[0]) < t[2] * (py - t[1]) / (o.y - t[1])) return true; } return false;
  }
  function b2_clash(it) { return solid.some(function (o) { return ((o.r > it.r && o.y < it.y - 3) || (o.r < it.r && o.y > it.y + 3)) && b2_hits(o, it.x0, it.x1, it.top, it.y); }); }
  spread(0, gb + 6, W, H - gb, ph ? 60 : 80, 36, rnd, 1).forEach(function (c) { var y0 = Math.max(c.y, b2_y(gb, gw, c.x) + 10), s = (ph ? 0.7 : 0.9) * (0.7 + c.r * 0.5);
    if (c.q < 0.4) { var fd = ''; for (var k = 0; k < 5; k++) fd += leaf(c.x, y0, (30 + rnd() * 12) * s, 6 * s, -90 + (k - 2) * 28 + (rnd() - 0.5) * 8); items.push({r: 2, y: y0, x0: c.x - 38 * s, x1: c.x + 38 * s, top: y0 - 38 * s, d: fd, fx: [c.x - 44 * s, c.x + 44 * s, y0 - 44 * s]}); }
    else if (c.q < 0.85) { var gd = ''; for (k = 0; k < 6; k++) { var lx = c.x + (k - 2.5) * 3, h = (12 + rnd() * 14) * s, lean = (k - 2.5) * 3 + (rnd() - 0.5) * 6; gd += 'M' + PT(lx, y0) + ' Q' + PT(lx + lean * 0.3, y0 - h * 0.6) + ' ' + PT(lx + lean, y0 - h) + ' '; } items.push({r: 5, y: y0, x0: c.x - 16 * s, x1: c.x + 16 * s, top: y0 - 26 * s, d: gd, fx: [c.x - 22 * s, c.x + 22 * s, y0 - 28 * s]}); } });
  items.forEach(function (it) { if (it.r === 2 && !b2_clash(it)) { it.ok = true; fern += it.d; fr(it.fx[0], it.fx[1], it.fx[2], it.y, [[it.d, cFern]]); solid.push({r: 2, y: it.y, box: [it.x0, it.x1, it.top]}); } });
  items.forEach(function (it) { if (it.r === 5 && !b2_clash(it)) { grass += it.d; fr(it.fx[0], it.fx[1], it.fx[2], it.y, [[it.d, cGrass, 1.6]]); } });
  rk.forEach(function (r) { var x0 = r[0], y0 = r[1], rr = r[2]; var rd = ell(x0, y0, rr, rr * 0.6) + ell(x0 + rr * 0.9, y0 + rr * 0.2, rr * 0.55, rr * 0.4), md = ell(x0 - rr * 0.1, y0 - rr * 0.38, rr * 0.75, rr * 0.24); rocks += rd; moss += md; fr(x0 - rr, x0 + rr * 1.5, y0 - rr * 0.65, y0 + rr * 0.6, [[rd, dk ? '#26302B' : '#8C978C'], [md, dk ? '#2C4632' : '#6E9E5C']]); });
  mu.forEach(function (m) { var x0 = m[0], y0 = m[1], ms = m[2], sd = '', cd = ''; [[0, 1], [9, 0.7], [-7, 0.55]].forEach(function (q) { var x = x0 + q[0] * ms, h = 13 * ms * q[1], cw = 9 * ms * q[1]; sd += rrect(x - 1.8 * ms * q[1], y0 - h, 3.6 * ms * q[1], h + 2, 1.5); cd += 'M' + PT(x - cw, y0 - h + 1) + ' Q' + PT(x, y0 - h - cw * 1.3) + ' ' + PT(x + cw, y0 - h + 1) + ' Z '; }); stems2 += sd; caps += cd; fr(x0 - 18 * ms, x0 + 20 * ms, y0 - 28 * ms, y0 + 2, [[sd, dk ? '#8A8272' : '#F0E8D8'], [cd, dk ? '#8E3E30' : '#C8563E']]); });
  add(near, 'e', rocks, dk ? '#26302B' : '#8C978C'); add(near, 'f', moss, dk ? '#2C4632' : '#6E9E5C');
  add(near, 'g', stems2, dk ? '#8A8272' : '#F0E8D8'); add(near, 'h', caps, dk ? '#8E3E30' : '#C8563E');
  stk(near, 's', grass, dk ? '#2A4A32' : '#5E9A5A', 1.6);
  add(near, 'b', fern0, dk ? '#1F3A28' : '#4E8A58'); add(near, 'd', fern, dk ? '#1F3A28' : '#4E8A58');
  if (ANIM) { ANIM.ff = []; ANIM.birds = []; ANIM.gb = gb; ANIM.gw = gw; ANIM.cap = dk ? '#8E3E30' : '#C8563E'; ANIM.stem = dk ? '#8A8272' : '#F0E8D8'; ANIM.moss = dk ? '#2C4632' : '#6E9E5C'; ANIM.front = front; }
  if (dk) spread(0, H * 0.5, W, H * 0.48, 130, 90, rnd, 1).forEach(function (c) { if (c.q < 0.45) { if (ANIM) { ANIM.ff.push({x: c.x, y: c.y}); return; } add(mid, 'c', circ(c.x, c.y, 9), 'rgba(210,240,140,0.35)'); add(near, 'j', circ(c.x, c.y, 1.8), '#EEF7B0'); } });
  else { var birds = ''; (ph ? [[0.3, 0.46], [0.38, 0.44], [0.34, 0.48]] : [[0.56, 0.22], [0.61, 0.19], [0.66, 0.24]]).forEach(function (b) { var x = W * b[0], y = H * b[1]; if (ANIM) { ANIM.birds.push({x: x, y: y}); return; } birds +='M' + PT(x - 7, y - 3) + ' Q' + PT(x - 3, y - 5) + ' ' + PT(x, y) + ' Q' + PT(x + 3, y - 5) + ' ' + PT(x + 7, y - 3) + ' '; }); stk(mid, 's', birds, '#5A6A5E', 1.4); }
  return {sky: sky, far: far, refl: refl, mid: mid, near: near};
};


// scenes_b3.js
function jelly(L, keyBell, keyIn, x, y, r, colB, colIn) { var dome = [], i; for (i = 0; i <= 20; i++) { var a = Math.PI + i / 20 * Math.PI; dome.push([x + r * Math.cos(a), y + r * 0.85 * Math.sin(a)]); } for (i = 0; i <= 16; i++) { var xx = x + r - i / 16 * 2 * r; dome.push([xx, y + r * 0.1 + Math.abs(Math.sin(i / 16 * Math.PI * 4)) * r * 0.12]); } add(L, keyBell, poly(dome), colB); add(L, keyIn, ell(x, y - r * 0.28, r * 0.55, r * 0.4), colIn); }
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
  var spots = ph ? [0.27, 0.72, 0.5] : [0.6, 0.45, 0.76];
  A.birds.forEach(function (b, i) { birds.push({x: b.x, y0: b.y, ph: hash(i + 1) * 6.28, v: 18 + hash(i + 7.3) * 16, fq: 4 + hash(i + 5.1) * 2.4}); });
  A.ff.forEach(function (p, i) { ff.push({hx: p.x, hy: p.y, ph: hash(i + 3) * 6.28, sp: 0.6 + hash(i + 4) * 0.5}); });
  for (var i = 0; i < (ph ? 4 : 6); i++) mist.push({x: hash(i + 20) * W, y: H * (0.42 + 0.34 * i / (ph ? 3 : 5)), rx: (ph ? 170 : 280) * (0.8 + hash(i + 21) * 0.5), ry: ph ? 26 : 36, v: 5 + hash(i + 22) * 5});
  function groundY(x) { return b2_y(A.gb, A.gw, x); }
  function mush(c, x, y, s, k, glow) {
    if (k <= 0) return; var h = 15 * s * k, cw = 10 * s * Math.min(1, k * 1.1);
    c.fillStyle = A.stem; c.beginPath(); c.rect(x - 2.2 * s, y - h, 4.4 * s, h + 2); c.fill();
    c.fillStyle = A.cap; c.beginPath(); c.moveTo(x - cw, y - h + 1); c.quadraticCurveTo(x, y - h - cw * 1.35, x + cw, y - h + 1); c.closePath(); c.fill();
    c.fillStyle = A.stem; c.beginPath(); c.arc(x - cw * 0.35, y - h - cw * 0.3, 1.3 * s, 0, 7); c.arc(x + cw * 0.3, y - h - cw * 0.45, 1.1 * s, 0, 7); c.fill();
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
        ca.strokeStyle = '#5A6A5E'; ca.lineWidth = 1.8; ca.lineCap = 'round'; ca.beginPath();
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
        cb.save(); cb.globalCompositeOperation = dk ? 'lighter' : 'source-over'; b2_dot(cb, gG, r.x, r.y - 8, r.rx * 1.5, (dk ? 0.35 : 0.3) * b2_ease(a / 1.5) * fade * (0.8 + 0.2 * Math.sin(t * 1.5))); cb.restore(); cb.globalAlpha = 1;
        r.order.forEach(function (o) {
          if (o.m) { var k = b2_back((a - o.m.d) / 0.5) * fade; mush(cb, o.m.x, o.m.y, o.m.s, k); return; }
          var it = o.it; if (!it.p) it.p = it.parts.map(function (q) { return [new Path2D(q[0]), q[1], q[2]]; });
          it.p.forEach(function (q) { if (q[2]) { cb.strokeStyle = q[1]; cb.lineWidth = q[2]; cb.lineCap = 'round'; cb.lineJoin = 'round'; cb.stroke(q[0]); } else { cb.fillStyle = q[1]; cb.fill(q[0]); } });
        });
        r.m.forEach(function (m) { var u = (a - m.d - 0.2) / 1.1; if (u < 0 || u > 1) return; cb.globalAlpha = Math.sin(u * Math.PI); cb.fillStyle = dk ? '#E8FFD0' : '#FFF6C8'; for (var j = 0; j < 3; j++) { var sx = m.x + (j - 1) * 8 * m.s, sy = m.y - 20 * m.s - u * 22 - j * 4, z = 2.4 + j * 0.6; cb.beginPath(); cb.moveTo(sx, sy - z * 1.6); cb.lineTo(sx + z * 0.4, sy); cb.lineTo(sx, sy + z * 1.6); cb.lineTo(sx - z * 0.4, sy); cb.closePath(); cb.moveTo(sx - z * 1.6, sy); cb.lineTo(sx, sy - z * 0.4); cb.lineTo(sx + z * 1.6, sy); cb.lineTo(sx, sy + z * 0.4); cb.closePath(); cb.fill(); } });
        cb.globalAlpha = 1;
      });
    },
    finish: function (t) {
      if (rings.length >= 2) rings.shift();
      var cx = W * spots[spot % spots.length]; spot++;
      var cy = groundY(cx) + (ph ? 12 : 44), rx = ph ? 54 : 84, ry = ph ? 10 : 16, n = 7, m = [];
      for (var k = 0; k < n; k++) { var th = k / n * 6.283 + 0.3, s = (ph ? 1.35 : 1.9) * (0.85 + hash(k + t) * 0.35) * (Math.sin(th) < 0 ? 0.85 : 1); m.push({x: cx + Math.cos(th) * rx, y: cy + Math.sin(th) * ry, s: s, d: 0.15 + k * 0.28}); }
      m.sort(function (a, b) { return a.y - b.y; });
      var x0 = cx - rx - 16, x1 = cx + rx + 16, top = cy - ry - (ph ? 30 : 40), bot = cy + ry, ymin = m[0].y, order = m.map(function (q) { return {y: q.y, m: q}; });
      (A.front || []).forEach(function (it) { if (it.x1 > x0 && it.x0 < x1 && it.y > ymin && it.top < bot && it.y > top) order.push({y: it.y, it: it}); });
      order.sort(function (a, b) { return a.y - b.y; });
      rings.push({x: cx, y: cy, rx: rx, t0: t, m: m, order: order});
    }
  };
};


// engines_b3.js
function setAnim(a) { ANIM = a; }
// buildScene at any size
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
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, UIC: UIC};
})(),
(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function circ(x, y, r) { return 'M' + PT(x - r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + n1(2 * r) + ' 0 a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + n1(-2 * r) + ' 0 '; }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(2 * rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(-2 * rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function rotp(pts, cx, cy, ang) { var a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(function (p) { return [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]; }); }
function leaf(x, y, len, w, ang) { var pts = [], i; for (i = 0; i <= 12; i++) { var t = i / 12; pts.push([t * len, w * Math.sin(Math.PI * t) * (1 - 0.35 * t)]); } for (i = 11; i > 0; i--) { var u = i / 12; pts.push([u * len, -w * 0.7 * Math.sin(Math.PI * u) * (1 - 0.35 * u)]); } return poly(rotp(pts, x, y, ang)); }
function rect(x, y, w, h) { return 'M' + PT(x, y) + ' h' + n1(w) + ' v' + n1(h) + ' h' + n1(-w) + ' Z '; }
function seg(x1, y1, x2, y2) { return 'M' + PT(x1, y1) + ' L' + PT(x2, y2) + ' '; }
function lerp(a, b, t) { return a + (b - a) * t; }
function spread(x0, y0, w, h, cw, ch, rnd, jit) { var nx = Math.max(1, Math.round(w / cw)), ny = Math.max(1, Math.round(h / ch)), gx = w / nx, gy = h / ny, out = []; for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var sh = (j % 2) ? gx * 0.25 : -gx * 0.25; out.push({x: x0 + (i + 0.5) * gx + sh * 0.6 + (rnd() - 0.5) * gx * jit, y: y0 + (j + 0.5) * gy + (rnd() - 0.5) * gy * jit, r: rnd(), q: rnd(), k: rnd(), i: i, j: j}); } return out; }
function E() { return {d: '', c: 'none'}; }
function S() { return {d: '', c: 'none', w: 1}; }
// Fills a..h, then the extra fills i..p (drawn after h, before the strokes), then strokes s and t
function Lay(blur) { return {blur: blur, a: E(), b: E(), c: E(), d: E(), e: E(), f: E(), g: E(), h: E(), i: E(), j: E(), k: E(), l: E(), m: E(), n: E(), o: E(), p: E(), s: S(), t: S()}; }
function add(L, k, d, c) { L[k].d += d; if (c) L[k].c = c; }
function stk(L, k, d, c, w) { L[k].d += d; if (c) L[k].c = c; if (w) L[k].w = w; }

var ANIM = null;
var SCENES = {};


// scenes_b1.js
function b2_y(base, waves, x) { var y = base; for (var k = 0; k < waves.length; k++) y += waves[k][0] * Math.sin(x / waves[k][1] + waves[k][2]); return y; }
function b2_ridge(W, base, waves, step) { var pts = []; for (var x = -60; x <= W + 60; x += step) pts.push([x, b2_y(base, waves, x)]); return pts; }
function b2_pct(v) { return Math.round(v * 100); }
// Polygon with a fixed winding (positive area in screen space)
function b2_area(pts) { var a = 0; for (var i = 0; i < pts.length; i++) { var p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return a; }
function b2_polyA(pts) { return poly(b2_area(pts) < 0 ? pts.slice().reverse() : pts); }
function b2_circA(x, y, r) { return 'M' + PT(x - r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 1 1 ' + n1(2 * r) + ' 0 a' + n1(r) + ' ' + n1(r) + ' 0 1 1 ' + n1(-2 * r) + ' 0 '; }
// A thin filled band along a nearly horizontal polyline (a rail that can sit in a fill slot)
function b2_cloud(x, y, s) { return ell(x, y, 70 * s, 16 * s) + circ(x - 22 * s, y - 10 * s, 22 * s) + circ(x + 14 * s, y - 16 * s, 28 * s) + circ(x + 42 * s, y - 4 * s, 16 * s); }
// Tapered limb along a quadratic curve
function b2_limb(p0, p1, p2, w0, w1, N) { N = N || 14; var L = [], R = []; for (var i = 0; i <= N; i++) { var t = i / N, u = 1 - t, x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1], dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]), dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]), m = Math.sqrt(dx * dx + dy * dy) || 1, w = lerp(w0, w1, t) / 2; L.push([x - dy / m * w, y + dx / m * w]); R.unshift([x + dy / m * w, y - dx / m * w]); } return b2_polyA(L.concat(R)); }
function b2_qpt(p0, p1, p2, t) { var u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; }
// Maple leaf (5 lobes) from stem base, pointing along ang (deg)
function b2_petal(x, y, L, w, ang) { return poly(rotp([[0, 0], [L * 0.4, -w * 0.5], [L, -w * 0.3], [L * 0.82, 0], [L, w * 0.3], [L * 0.4, w * 0.5]], x, y, ang)); }
function b2_blossom(x, y, r) { var d = ''; for (var i = 0; i < 5; i++) { var a = i * 1.2566 - 1.57; d += circ(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5); } return d; }
// Tulip cup, stem top at (x,y), size s, tilt deg
SCENES.sakura = function (W, H, dk, rnd) {
  var ph = H > W, hz = H * (ph ? 0.6 : 0.56), far = Lay(10), refl = Lay(1.6), mid = Lay(1), near = Lay(0);
  var sky = dk ? 'linear-gradient(180deg,#1D0F1E 0%,#3A1E3C ' + b2_pct(hz / H * 0.6) + '%,#8A4A6A ' + b2_pct(hz / H) + '%,#8A4A6A 100%)' : 'linear-gradient(180deg,#D8E2F2 0%,#F6E4EE ' + b2_pct(hz / H * 0.6) + '%,#FFEFEF ' + b2_pct(hz / H) + '%,#FFEFEF 100%)';
  var mx = W * (ph ? 0.78 : 0.94), my = ph ? hz - 120 : hz * 0.62;
  if (dk) { add(far, 'a', circ(mx, my, 80), 'rgba(255,210,230,0.3)'); add(refl, 'h', circ(mx, my, 22), '#FBEFF2'); spread(0, 0, W, hz * 0.7, 48, 48, rnd, 1).forEach(function (c) { if (c.q < 0.45) add(refl, 'a', circ(c.x, c.y, 0.6 + c.r), 'rgba(255,240,245,0.8)'); }); }
  else { add(far, 'a', circ(mx, my, 90), 'rgba(255,245,240,0.95)'); spread(0, 20, W, hz * 0.5, 380, 150, rnd, 0.8).forEach(function (c) { add(far, 'b', b2_cloud(c.x, c.y, 0.8 + c.r * 0.4), 'rgba(255,255,255,0.8)'); }); }
  var px = W * (ph ? 0.42 : 0.6), ptop = hz - H * (ph ? 0.17 : 0.3), half = ph ? 34 : 60, span = ph ? W * 0.9 : W * 0.55, mt = [], sn = [];
  for (var i = 0; i <= 40; i++) { var x = px - span + i / 40 * span * 2, d = Math.max(0, Math.abs(x - px) - half), u = Math.min(1, d / (span - half)); mt.push([x, ptop + (hz + 4 - ptop) * (1 - Math.pow(1 - u, 2.3))]); }
  add(refl, 'b', poly([[-60, hz + 4]].concat(mt, [[W + 60, hz + 4]])), dk ? '#3E2A4C' : '#C4BCD8');
  var sl = ptop + (hz - ptop) * 0.3, top = mt.filter(function (p) { return p[1] <= sl; });
  var lowerEdge = []; for (i = 0; i <= 10; i++) { var xx = lerp(top[top.length - 1][0], top[0][0], i / 10); lowerEdge.push([xx, sl + (i % 2 ? 10 : -4) * (ph ? 0.7 : 1)]); }
  add(refl, 'c', poly(top.concat(lowerEdge)), dk ? '#A695B8' : '#FCFAFD');
  add(refl, 'd', poly(mt.map(function (p) { return [p[0], hz + (hz - p[1]) * 0.55]; }).concat([[W + 60, hz], [-60, hz]])), dk ? 'rgba(80,50,90,0.35)' : 'rgba(190,175,210,0.35)');
  add(far, 'c', ell(W / 2, hz - 6, W * 0.8, 30), dk ? 'rgba(200,120,160,0.25)' : 'rgba(255,255,255,0.8)');
  var sw = [[4, 140, 0.5], [2, 50, 1.4]], shore = b2_ridge(W, hz, sw, 12), bl1 = '', bl2 = '', tk = '', rf = '';
  add(mid, 'a', poly(shore.concat([[W + 60, hz + 6], [-60, hz + 6]])), dk ? '#3A2436' : '#B7A6B6');
  for (x = -10; x < W + 10; x += (ph ? 22 : 30) + rnd() * 40) { if (Math.abs(x - W * (ph ? 0.2 : 0.14)) < 26) continue; var y = b2_y(hz, sw, x), r = (ph ? 9 : 12) + rnd() * 9; tk += rect(x - 1.5, y - r, 3, r); var blob = circ(x, y - r * 1.4, r) + circ(x - r * 0.8, y - r * 1.0, r * 0.7) + circ(x + r * 0.8, y - r * 1.05, r * 0.75); if (rnd() < 0.5) bl1 += blob; else bl2 += blob; rf += ell(x, y + r * 1.2, r * 1.3, r * 0.5); }
  add(mid, 'b', tk, dk ? '#2A1624' : '#7A5A62');
  add(mid, 'c', bl1, dk ? '#A0506E' : '#F4B3C8'); add(mid, 'd', bl2, dk ? '#C06888' : '#F8CBD8');
  add(mid, 'e', rf, dk ? 'rgba(170,80,120,0.25)' : 'rgba(240,160,190,0.3)');
  var gx = W * (ph ? 0.2 : 0.14), gy = b2_y(hz, sw, gx) + 1, gs = ph ? 0.75 : 1, pg = '';
  for (i = 0; i < 4; i++) { var ry = gy - 14 * gs - i * 17 * gs, rw = (30 - i * 5) * gs; pg += poly([[gx - rw, ry], [gx - rw * 0.6, ry - 6 * gs], [gx + rw * 0.6, ry - 6 * gs], [gx + rw, ry], [gx + rw * 0.8, ry + 3 * gs], [gx - rw * 0.8, ry + 3 * gs]]) + rect(gx - rw * 0.5, ry + 2, rw, 13 * gs); }
  pg += rect(gx - 1.5 * gs, gy - 96 * gs, 3 * gs, 28 * gs);
  add(mid, 'f', pg, dk ? '#2A1424' : '#8A4A56');
  if (dk) add(far, 'd', circ(gx, gy - 40, 40), 'rgba(255,160,120,0.35)');
  var rip = [], gl = [];
  spread(0, hz + 12, W, H - hz - 20, 110, 26, rnd, 1).forEach(function (c) { if (c.q < 0.5) rip.push([c.x, c.x + 14 + c.r * 50, c.y]); });
  if (dk) for (var yy = hz + 8; yy < H; yy += 6 + rnd() * 12) { var ww = 6 + rnd() * 26 * (1 + (yy - hz) / H), ox = (rnd() - 0.5) * 24; if (rnd() < 0.7) gl.push([mx + ox - ww, mx + ox + ww, yy]); }
  var fp = ''; spread(0, hz + 14, W, H - hz, 70, 40, rnd, 1).forEach(function (c) { if (c.q < 0.35) fp += ell(c.x, c.y, 3 + c.r * 2, 1.4 + c.r); });
  add(near, 'a', fp, dk ? 'rgba(240,150,190,0.6)' : '#F6B8CC');
  var lxp = W * (ph ? 0.12 : 0.9), lb = ph ? H - 70 : H - 18, ls = ph ? 0.85 : 1.1;
  var bank = ell(lxp, lb + 30 * ls, ph ? 120 : 190, 44 * ls);
  var toro = rect(lxp - 7 * ls, lb - 40 * ls, 14 * ls, 40 * ls) + rect(lxp - 16 * ls, lb - 6 * ls, 32 * ls, 8 * ls) + rect(lxp - 14 * ls, lb - 46 * ls, 28 * ls, 7 * ls) + rect(lxp - 12 * ls, lb - 66 * ls, 3.5 * ls, 20 * ls) + rect(lxp + 8.5 * ls, lb - 66 * ls, 3.5 * ls, 20 * ls) + poly([[lxp - 24 * ls, lb - 66 * ls], [lxp, lb - 80 * ls], [lxp + 24 * ls, lb - 66 * ls], [lxp + 18 * ls, lb - 62 * ls], [lxp - 18 * ls, lb - 62 * ls]]) + b2_circA(lxp, lb - 83 * ls, 4 * ls);
  add(near, 'b', bank, dk ? '#2A1A26' : '#A5B08E');
  add(near, 'c', toro, dk ? '#4A3A48' : '#9A949A');
  add(near, 'g', rect(lxp - 8.5 * ls, lb - 62 * ls, 17 * ls, 16 * ls), dk ? '#FFD08A' : '#6E686E');
  if (dk) { add(far, 'e', circ(lxp, lb - 54 * ls, 50), 'rgba(255,190,120,0.55)'); add(far, 'f', ell(lxp, lb + 20, 60, 90), 'rgba(255,180,120,0.2)'); }
  var br = '', twigs = [], flowers1 = '', flowers2 = '', cent = '', buds = '';
  var P = ph ? [[W + 30, H * 0.7], [W * 0.62, H * 0.62], [W * 0.14, H * 0.66]] : [[W + 30, H * 0.06], [W * 0.82, H * 0.3], [W * 0.5, H * 0.36]];
  br += b2_limb(P[0], P[1], P[2], ph ? 16 : 22, 3, 18);
  [0.14, 0.26, 0.38, 0.5, 0.62, 0.74, 0.86].forEach(function (t, k) { var o = b2_qpt(P[0], P[1], P[2], t), dir = k % 2 ? 1 : -1, len = (ph ? 60 : 110) * (1 - t * 0.4); var e = [o[0] - len * 0.6, o[1] + dir * len * 0.7], m = [o[0] - len * 0.2, o[1] + dir * len * 0.6]; br += b2_limb(o, m, e, ph ? 6 : 8, 1.5, 8); twigs.push([o, m, e]); });
  if (!ANIM) add(near, 'd', br, dk ? '#2E1A22' : '#6A4640');
  var budL = [], flw = [];
  twigs.forEach(function (tw) { [0.3, 0.55, 0.8, 1].forEach(function (t) { var p = b2_qpt(tw[0], tw[1], tw[2], t); for (var q = 0; q < 2; q++) { var r = (ph ? 6 : 8) + rnd() * 4, fx = p[0] + (rnd() - 0.5) * 14, fy = p[1] + (rnd() - 0.5) * 14; if (rnd() < 0.5) flowers1 += b2_blossom(fx, fy, r); else flowers2 += b2_blossom(fx, fy, r); cent += circ(fx, fy, r * 0.22); flw.push([fx, fy]); } }); });
  for (var t = 0.1; t < 0.98; t += 0.09) { var p = b2_qpt(P[0], P[1], P[2], t), r = (ph ? 8 : 11) + rnd() * 4, ox2 = (rnd() - 0.5) * 16, oy2 = (rnd() - 0.5) * 16; if (rnd() < 0.5) flowers1 += b2_blossom(p[0] + ox2, p[1] + oy2, r); else flowers2 += b2_blossom(p[0] + ox2, p[1] + oy2, r); cent += circ(p[0] + ox2, p[1] + oy2, r * 0.22); flw.push([p[0] + ox2, p[1] + oy2]); if (rnd() < 0.6) { buds += circ(p[0] - ox2, p[1] - oy2 + 8, 3.5); budL.push({x: p[0] - ox2, y: p[1] - oy2 + 8, t: t}); } }
  var blk = [function (x, y) { return Math.pow((x - lxp) / (ph ? 124 : 194), 2) + Math.pow((y - lb - 30 * ls) / (44 * ls + 4), 2) < 1; }, function (x, y) { return Math.abs(x - lxp) < 28 * ls && y > lb - 90 * ls && y < lb + 4; }];
  if (!ANIM) { var hit = flw.map(function (f) { return [f[0], f[1], ph ? 16 : 20]; }); for (var q = 0; q <= 24; q++) { var bp = b2_qpt(P[0], P[1], P[2], q / 24); hit.push([bp[0], bp[1], lerp(ph ? 10 : 13, 4, q / 24)]); } twigs.forEach(function (tw) { for (var q = 0; q <= 6; q++) { var tp = b2_qpt(tw[0], tw[1], tw[2], q / 6); hit.push([tp[0], tp[1], 6]); } }); blk.push(function (x, y) { for (var i = 0; i < hit.length; i++) if (Math.abs(x - hit[i][0]) < hit[i][2] && Math.abs(y - hit[i][1]) < hit[i][2]) return true; return false; }); }
  function b2_lines(list, pad) { var d = ''; list.forEach(function (l) { var on = false, st = 0; for (var x = l[0]; x <= l[1] + 0.01; x += 2) { var free = !blk.some(function (f) { return f(x, l[2]); }); if (free && !on) { on = true; st = x > l[0] ? x + pad : x; } else if (!free && on) { on = false; if (x - 2 - pad - st > 3) d += seg(st, l[2], x - 2 - pad, l[2]); } } if (on && l[1] - st > 3) d += seg(st, l[2], l[1], l[2]); }); return d; }
  stk(near, 's', b2_lines(rip, 2), dk ? 'rgba(255,200,230,0.18)' : 'rgba(255,255,255,0.7)', 1.4);
  stk(near, 't', b2_lines(gl, 2), dk ? 'rgba(255,230,240,0.35)' : 'rgba(255,255,255,0.85)', dk ? 1.6 : 2);
  var cF1 = dk ? '#E88AB0' : '#F4A6C2', cF2 = dk ? '#F6B6CE' : '#FBD0DE', cC = dk ? '#B84A78' : '#D6557E';
  if (ANIM) ANIM.branch = {piv: P[0], P: P, w0: ph ? 16 : 22, br: br, f1: flowers1, f2: flowers2, cent: cent, buds: budL, flw: flw, cBr: dk ? '#2E1A22' : '#6A4640', cF1: cF1, cF2: cF2, cC: cC, ph: ph};
  else { add(near, 'e', flowers1 + buds, cF1); add(near, 'f', flowers2, cF2); add(near, 'h', cent, cC); }
  if (dk) add(far, 'g', b2_limb(P[0], P[1], P[2], 90, 50, 10), 'rgba(255,140,190,0.18)');
  var pt = ''; if (ANIM) { ANIM.petals = []; ANIM.hz = hz; ANIM.pc = dk ? 'rgba(250,170,205,0.8)' : '#F7B2C8'; ANIM.rc = dk ? 'rgba(255,215,235,' : 'rgba(255,255,255,'; }
  spread(0, 0, W, H, ph ? 70 : 90, ph ? 80 : 90, rnd, 1).forEach(function (c) { if (c.q < 0.45) { if (ANIM) ANIM.petals.push({x: c.x, y: c.y, L: 7 + c.r * 5, w: 5 + c.r * 3, a: c.k * 360}); else pt += b2_petal(c.x, c.y, 7 + c.r * 5, 5 + c.r * 3, c.k * 360); } });
  add(mid, 'h', pt, dk ? 'rgba(250,170,205,0.8)' : '#F7B2C8');
  return {sky: sky, far: far, refl: refl, mid: mid, near: near, band: {top: hz + 2, bg: dk ? 'linear-gradient(180deg,#4A2A48,#1E1020)' : 'linear-gradient(180deg,#F2DCE6,#D8C6DE)'}};
};

function pad(x, y, r, a0) { var pts = [[x, y]]; for (var i = 0; i <= 26; i++) { var a = a0 + 0.3 + i / 26 * (Math.PI * 2 - 0.6); pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } return poly(pts); }
function jelly(L, keyBell, keyIn, x, y, r, colB, colIn) { var dome = [], i; for (i = 0; i <= 20; i++) { var a = Math.PI + i / 20 * Math.PI; dome.push([x + r * Math.cos(a), y + r * 0.85 * Math.sin(a)]); } for (i = 0; i <= 16; i++) { var xx = x + r - i / 16 * 2 * r; dome.push([xx, y + r * 0.1 + Math.abs(Math.sin(i / 16 * Math.PI * 4)) * r * 0.12]); } add(L, keyBell, poly(dome), colB); add(L, keyIn, ell(x, y - r * 0.28, r * 0.55, r * 0.4), colIn); }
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
// butterfly: o = how open the wings are (0 folded up, 1 spread), k = flap squash
ENGINES.sakura = function (A, v, dk) {
  var W = v.bw, H = v.bh, B = A.branch, hz = A.hz, piv = B.piv, petals = [], gP = null, ph = !v.desk;
  var pBr = new Path2D(B.br), pF1 = new Path2D(B.f1), pF2 = new Path2D(B.f2), pC = new Path2D(B.cent), sway = 0, amp = 7 / Math.max(200, Math.hypot(piv[0] - W * 0.5, piv[1] - H * 0.5));
  var buds = B.buds.slice().sort(function (a, b) { return a.t - b.t; }).map(function (b) { return {x: b.x, y: b.y, tB: -1, tE: -1}; }), br = ph ? 11 : 15;
  function land(i, y) { var l = hz + 14 + hash(i + 40) * (H - hz - 24); return y > l - 10 ? Math.min(H + 40, y + 60 + hash(i + 41) * 120) : l; }
  A.petals.forEach(function (p, i) { petals.push({x: p.x, y: p.y, a: p.a * Math.PI / 180, L: p.L, p: new Path2D(b2_petal(-p.L / 2, 0, p.L, p.w, 0)), vy: 11 + p.L * 0.5, spin: (hash(i) - 0.5) * 1.6, ph: hash(i + 2) * 6.28, fr: 1 + hash(i + 3) * 1.4, land: land(i, p.y), fl: -1, n: i, age: 9, vx: 0, lc: 1}); });
  var bird = null, bs = ph ? 1.6 : 2.1, perch = b2_qpt(B.P[0], B.P[1], B.P[2], ph ? 0.5 : 0.62), pw = lerp(B.w0, 3, ph ? 0.5 : 0.62) / 2;
  perch = [perch[0], perch[1] - pw - 7 * bs];
  var cBody = dk ? '#7E9450' : '#93AE52', cBelly = dk ? '#CFC89A' : '#E6E2B0', cWing = dk ? '#5E7440' : '#6F8C3C';
  function drawBird(c, x, y, a, flying, t) {
    c.save(); c.translate(x, y); c.scale(bs, bs); c.rotate(a);
    c.fillStyle = cWing; c.beginPath(); c.moveTo(7, -1); c.lineTo(16, -4); c.lineTo(15, 1); c.closePath(); c.fill();
    c.fillStyle = cBody; c.beginPath(); c.ellipse(0, 0, 9, 6.5, -0.15, 0, 7); c.fill(); c.beginPath(); c.arc(-7, -4, 5.2, 0, 7); c.fill();
    c.fillStyle = cBelly; c.beginPath(); c.ellipse(-1, 3, 6, 3.2, -0.1, 0, 7); c.fill();
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(-8.2, -4.8, 2.1, 0, 7); c.fill(); c.fillStyle = '#2A2224'; c.beginPath(); c.arc(-8.4, -4.8, 1.1, 0, 7); c.fill();
    c.beginPath(); c.moveTo(-11.8, -4.6); c.lineTo(-15, -3.6); c.lineTo(-11.8, -2.8); c.closePath(); c.fill();
    c.fillStyle = cWing; c.save(); c.translate(1, -2);
    if (flying) c.rotate(-0.4 + Math.sin(t * 16) * 0.9);
    c.beginPath(); c.ellipse(3, 0, 7, 3.4, flying ? -0.9 : 0.15, 0, 7); c.fill(); c.restore();
    if (!flying) { c.strokeStyle = '#4A3A38'; c.lineWidth = 1; c.beginPath(); c.moveTo(-2, 6); c.lineTo(-2, 8.5); c.moveTo(2, 6); c.lineTo(2, 8.5); c.stroke(); }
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
      cb.fillStyle = B.cBr; cb.fill(pBr); cb.fillStyle = B.cF1; cb.fill(pF1);
      buds.forEach(function (b) { cb.beginPath(); cb.arc(b.x, b.y, 3.5, 0, 7); cb.fill(); });
      cb.fillStyle = B.cF2; cb.fill(pF2); cb.fillStyle = B.cC; cb.fill(pC);
      buds.forEach(function (b) {
        if (b.tB < 0 || t < b.tB) return;
        var a = t - b.tB, k = b.tE >= 0 && t > b.tE ? 1 - b2_ease((t - b.tE) / 1.2) : b2_back(a / 0.55); if (k <= 0) return;
        if (a < 1.4) { if (!gP) gP = b2_soft(cb, dk ? '255,160,210' : '255,255,255'); cb.save(); cb.globalCompositeOperation = dk ? 'lighter' : 'source-over'; b2_dot(cb, gP, b.x, b.y, br * (1.5 + a * 2.2), (dk ? 0.55 : 0.8) * (1 - a / 1.4)); cb.restore(); cb.globalAlpha = 1; }
        var r = br * k; cb.fillStyle = B.cF2;
        for (var i = 0; i < 5; i++) { var an = i * 1.2566 - 1.57 + a * 0.15; cb.beginPath(); cb.arc(b.x + Math.cos(an) * r * 0.55, b.y + Math.sin(an) * r * 0.55, r * 0.5, 0, 7); cb.fill(); }
        cb.fillStyle = B.cC; cb.beginPath(); cb.arc(b.x, b.y, r * 0.22, 0, 7); cb.fill();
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
function setAnim(a) { ANIM = a; }
// buildScene at any size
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
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, UIC: UIC};
})(),
(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(2 * rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(-2 * rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function pline(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' '; }
function rect(x, y, w, h) { return 'M' + PT(x, y) + ' h' + n1(w) + ' v' + n1(h) + ' h' + n1(-w) + ' Z '; }
function seg(x1, y1, x2, y2) { return 'M' + PT(x1, y1) + ' L' + PT(x2, y2) + ' '; }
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


// scenes_b1.js
function jelly(L, keyBell, keyIn, x, y, r, colB, colIn) { var dome = [], i; for (i = 0; i <= 20; i++) { var a = Math.PI + i / 20 * Math.PI; dome.push([x + r * Math.cos(a), y + r * 0.85 * Math.sin(a)]); } for (i = 0; i <= 16; i++) { var xx = x + r - i / 16 * 2 * r; dome.push([xx, y + r * 0.1 + Math.abs(Math.sin(i / 16 * Math.PI * 4)) * r * 0.12]); } add(L, keyBell, poly(dome), colB); add(L, keyIn, ell(x, y - r * 0.28, r * 0.55, r * 0.4), colIn); }
function japan_area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }
function japan_pg(p) { return poly(japan_area(p) < 0 ? p.slice().reverse() : p); }
function japan_e(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(2 * rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(-2 * rx) + ' 0 Z '; }
function japan_c(x, y, r) { return japan_e(x, y, r, r); }
// a smooth curve through the control points (Catmull-Rom), n samples per span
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
// a cloud of cherry blossom
function japan_bloom(x, y, rx, ry, n, seed, S) { var d = japan_e(x, y + ry * 0.05, rx * 0.78, ry * 0.72), hi = '', dots = [], pts = [];
  for (var i = 0; i < n; i++) { var a = hash(seed + i * 3.1) * Math.PI * 2, q = Math.sqrt(hash(seed + i * 7.7)), r = (0.17 + hash(seed + i * 5.3) * 0.17) * Math.min(rx, ry) + 2.6 * S, cx = x + Math.cos(a) * Math.max(0, rx - r * 0.7) * q, cy = y + Math.sin(a) * Math.max(0, ry - r * 0.7) * q;
    d += japan_c(cx, cy, r); pts.push([cx, cy, r]); if (cy < y + ry * 0.2 && hash(seed + i * 2.9) < 0.75) hi += japan_c(cx - r * 0.3, cy - r * 0.32, r * 0.5);
    for (var k = 0; k < 3; k++) { var b = hash(seed + i * 11 + k) * 6.28, rr = r * (0.5 + hash(seed + i + k * 13) * 0.45); dots.push([cx + Math.cos(b) * rr, cy + Math.sin(b) * rr]); } }
  return {d: d, hi: hi, dots: dots, pts: pts}; }
// fills a convex shape with close vertical strokes
function japan_hatch(p) { var x0 = Infinity, x1 = -Infinity, out = '', i, x; p.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); });
  for (x = Math.ceil(x0 * 2) / 2 + 0.25; x < x1; x += 0.8) { var lo = Infinity, hi = -Infinity; for (i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) { var yy = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); lo = Math.min(lo, yy); hi = Math.max(hi, yy); } }
    if (hi > lo + 0.3) out += seg(x, lo, x, hi); } return out; }
// a sloped Japanese roof seen side-on
function japan_roof(x, y, w, h, curl) { var p = [], k, c = curl == null ? 0.2 : curl;
  for (k = 0; k <= 8; k++) { var u = k / 8; p.push([x - w / 2 + u * w * 0.22, y - h * (Math.pow(u, 0.65)) * 0.92 - (1 - u) * h * c]); }
  p.push([x - w * 0.24, y - h], [x + w * 0.24, y - h]);
  for (k = 8; k >= 0; k--) { u = k / 8; p.push([x + w / 2 - u * w * 0.22, y - h * (Math.pow(u, 0.65)) * 0.92 - (1 - u) * h * c]); }
  p.push([x + w / 2 - w * 0.03, y + h * 0.1], [x - w / 2 + w * 0.03, y + h * 0.1]); return japan_pg(p); }
// one roof of the pagoda
function japan_pgRoof(x, y, w, rw, s) { var p = [], k, u;
  p.push([x - rw / 2 - 3 * s, y - 11 * s]);
  for (k = 0; k <= 10; k++) { u = k / 10; p.push([x - rw / 2 + u * (rw - w) / 2, y - 6 * s * Math.pow(1 - u, 2.2)]); }
  for (k = 0; k <= 10; k++) { u = k / 10; p.push([x + w / 2 + u * (rw - w) / 2, y - 6 * s * Math.pow(u, 2.2)]); }
  p.push([x + rw / 2 + 3 * s, y - 11 * s]);
  for (k = 10; k >= 0; k--) { u = k / 10; p.push([x + w * 0.36 + u * (rw / 2 - w * 0.36), y - 9 * s - 13 * s * Math.pow(1 - u, 1.5)]); }
  for (k = 0; k <= 10; k++) { u = k / 10; p.push([x - w * 0.36 - u * (rw / 2 - w * 0.36), y - 9 * s - 13 * s * Math.pow(1 - u, 1.5)]); }
  return japan_pg(p); }

// Japan
var japan_C = {
  L: {glow: 'rgba(255,246,242,0.35)', range: '#AFC6E2', haze: 'rgba(250,244,248,0.45)', fuji: '#7C99C6', fshade: '#6884B4', snow: '#FBFDFF', sshade: '#D3DFF2', gully: 'rgba(60,86,140,0.28)', mist: 'rgba(255,250,252,0.5)',
    hill1: '#97B9AE', hill2: '#76A08C', ground: '#9CC584', forest: '#4F8A5C', wall: '#F7F0E2', roof: '#4C5670', water: '#9ECDE2', pink: '#F5B3C6', red: '#DA4630', dark: '#4A3430', shine: 'rgba(255,255,255,0.8)', gold: '#E6B23A',
    grass: '#A6CF82', shrub: '#5D9658', trunk: '#6E4838', bloom: '#F6B0C5', bhi: '#FBCBDA', stone: '#CFC8BC', torii: '#E2482E', ink: '#3A3034', step: 'rgba(110,96,84,0.45)', blade: '#7DB060', star: 'rgba(255,255,255,0)'},
  D: {glow: 'rgba(170,160,240,0.3)', range: '#3A3D72', haze: 'rgba(120,100,170,0.35)', fuji: '#3A4278', fshade: '#2F3566', snow: '#CDD3F0', sshade: '#9EA6D4', gully: 'rgba(14,16,48,0.35)', mist: 'rgba(150,130,210,0.11)',
    hill1: '#2C3462', hill2: '#232A52', ground: '#28384E', forest: '#1A283A', wall: '#7E7FA2', roof: '#1C2036', water: '#2A3468', pink: '#C98AB0', red: '#A8343C', dark: '#16142A', shine: 'rgba(200,210,255,0.3)', gold: '#D9A848',
    grass: '#2B4152', shrub: '#1C3040', trunk: '#2A1E2C', bloom: '#B97CA4', bhi: '#CC94B8', stone: '#5C5C7E', torii: '#B4383A', ink: '#120E1E', step: 'rgba(10,8,30,0.45)', blade: '#3A5866', star: 'rgba(255,246,226,0.85)'}
};
SCENES.japan = function (W, H, dk, rnd) {
  var ph = H > W, far = Lay(14), bg = Lay(1.2), mid = Lay(0), near = Lay(0), C = japan_C[dk ? 'D' : 'L'], i, j, k, x, y;
  var S = ph ? Math.min(1, W / 390) * 0.78 : Math.max(0.6, Math.min(1.15, H / 800));
  var sky = dk ? 'linear-gradient(180deg,#141A3A 0%,#2A2D5A 45%,#5A4570 78%,#3A3560 100%)' : 'linear-gradient(180deg,#BFDDF2 0%,#EAF3F8 46%,#FBE6EA 76%,#F6DCE2 100%)';
  var moon = [W * (ph ? 0.84 : 0.87), H * (ph ? 0.2 : 0.19), (ph ? 22 : 34) * (ph ? 1 : S)];
  // far: a soft glow, the far ranges and the haze
  add(far, 'a', japan_e(dk ? moon[0] : W * 0.6, dk ? moon[1] : H * 0.12, W * (ph ? 0.5 : 0.26), H * 0.16), C.glow);
  var rg = ridge(W, H * (ph ? 0.5 : 0.48), [[H * 0.05, 140, 0.4], [H * 0.02, 50, 1.9]], 8, true);
  add(far, 'b', below(rg, H + 40), C.range);
  add(far, 'c', japan_e(W * 0.5, H * (ph ? 0.55 : 0.56), W * 0.9, H * 0.06), C.haze);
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
  var NT = ph ? 60 : 110; for (i = NT; i >= 0; i--) { x = xa + (xb - xa) * i / NT; var oy = japan_yAt(FU, x), taper = Math.min(1, Math.min(x - xa, xb - x) / (bw * 0.12)), xu = (x - fx) / bw * 40, fing = hf * (0.012 + 0.11 * Math.pow(Math.max(0, Math.sin(xu * 0.9 + 1.3)), 2) * (0.55 + 0.45 * Math.sin(xu * 0.31 + 0.6)) + 0.045 * Math.pow(Math.max(0, Math.sin(xu * 2.1 + 2)), 3));
    bot.push([x, Math.max(oy + 1, ys) + fing * taper]); }
  var snowPts = top.concat(bot), snow = japan_pg(snowPts);
  add(bg, 'c', snow, C.snow);
  var ssh = '', snowBot = function (xx) { return japan_yAt(bot.slice().reverse(), xx); };
  var onSnow = function (pts) { var out = []; for (var q = 0; q < pts.length; q++) { var a = pts[q], b = pts[(q + 1) % pts.length]; for (var m = 0; m < 12; m++) { var xx = a[0] + (b[0] - a[0]) * m / 12, yy = a[1] + (b[1] - a[1]) * m / 12, lo = japan_yAt(FU, xx) + 1.5, hi = xx > xa && xx < xb ? snowBot(xx) - 1.5 : lo; out.push([xx, Math.max(lo, Math.min(Math.max(lo, hi), yy))]); } } return japan_pg(out); };
  [[0.03, 0.1, 0.022], [0.06, 0.22, 0.03], [0.1, 0.34, 0.03], [0.13, 0.44, 0.024], [-0.05, -0.16, 0.014], [-0.1, -0.3, 0.016]].forEach(function (q) {
    var x0 = fx + q[0] * bw, x1 = fx + q[1] * bw, y0 = japan_yAt(FU, x0) + 3, y1 = snowBot(x1) - 4; if (y1 > y0 + 8) ssh += onSnow([[x0 - q[2] * bw * 0.3, y0], [x0 + q[2] * bw * 0.3, y0], [x1 + q[2] * bw, y1], [x1 - q[2] * bw * 0.4, y1 - hf * 0.03]]); });
  var rsx = []; top.forEach(function (p) { if (p[0] > fx + bw * 0.03) rsx.push(p); });
  if (rsx.length > 2) { var rpo = rsx.concat([[rsx[rsx.length - 1][0] - 2, snowBot(rsx[rsx.length - 1][0] - 2) - 2]]); for (i = 10; i >= 0; i--) { x = fx + bw * 0.03 + (rsx[rsx.length - 1][0] - fx - bw * 0.03) * i / 10; rpo.push([x + bw * 0.03 * Math.sin(i), Math.min(snowBot(x) - 2, japan_yAt(FU, x) + (snowBot(x) - japan_yAt(FU, x)) * 0.55)]); } ssh += onSnow(rpo); }
  add(bg, 'd', ssh, C.sshade);
  var gul = ''; [-0.32, -0.22, -0.14, -0.06, 0.04, 0.12, 0.2, 0.28, 0.36].forEach(function (q, n) { var x0 = fx + q * bw * 0.55, y0 = snowBot(x0) - 2, x1 = x0 + q * bw * 0.45, y1 = y0 + hf * (0.2 + 0.08 * hash(n + 3)); if (x0 > xa && x0 < xb && y0 > japan_yAt(FU, x0) + 4 && y1 > japan_yAt(FU, x1) + hf * 0.04) gul += 'M' + PT(x0, y0) + ' Q' + PT((x0 + x1) / 2 + q * 14, (y0 + y1) / 2) + ' ' + PT(x1, y1) + ' '; });
  stk(bg, 's', gul, C.gully, ph ? 1.2 : 1.8);
  var mist = ''; [[0.3, 0.455, 0.2], [0.62, 0.47, 0.26], [0.9, 0.44, 0.16], [0.48, 0.5, 0.3], [0.08, 0.49, 0.2], [0.78, 0.515, 0.22]].forEach(function (q, n) { var mx = W * q[0], my = H * q[1] + (ph ? H * 0.02 : 0); mist += japan_e(mx, my, W * q[2], H * 0.011) + japan_e(mx - W * q[2] * 0.3, my - H * 0.008, W * q[2] * 0.45, H * 0.012); }); add(bg, 'e', mist, C.mist);
  var fh1 = ridge(W, H * (ph ? 0.53 : 0.52), [[H * 0.025, 110, 1.2], [H * 0.012, 37, 0.3]], 6, false), fh2 = [];
  add(bg, 'f', below(fh1, H + 40), C.hill1);
  for (x = -60; x <= W + 60; x += ph ? 9 : 12) { var bump = (ph ? 6 : 9) * (0.6 + 0.6 * Math.abs(Math.sin(x * 0.13 + 1.7))); fh2.push([x, H * (ph ? 0.575 : 0.565) + Math.sin(x / 140 + 2.1) * H * 0.015 - bump]); }
  add(bg, 'g', below(fh2, H + 40), C.hill2);
  if (dk) { var stars = ''; spread(0, 0, W, H * 0.46, 44, 40, rnd, 1).forEach(function (c) { if (c.q < 0.45 && Math.hypot(c.x - moon[0], c.y - moon[1]) > moon[2] * 2.4 && c.y < japan_yAt(FU, c.x) - 6) stars += seg(c.x, c.y, c.x + 0.1, c.y); }); stk(bg, 't', stars, C.star, 1.6 + rnd()); }
  if (dk && !ANIM) add(bg, 'h', japan_c(moon[0], moon[1], moon[2]), '#FFF4D6');
  var horizon = fh2.map(function (p) { return [p[0], p[1]]; });

  // mid: the pagoda hill, the town and the river
  var ground = '', forest = '', wall = '', roofs = '', water = '', pink = '', red = '', dark = '', shine = '', gold = '';
  ground += rect(-40, H * (ph ? 0.58 : 0.575), W + 80, H);
  var px = W * (ph ? 0.2 : 0.165), pyb = H * (ph ? 0.66 : 0.645), ps = ph ? H * 0.32 / 245 : H * 0.44 / 245;
  var HL = [], hx1 = W * (ph ? 0.62 : 0.5);
  for (x = -60; x <= hx1; x += ph ? 7 : 10) { var tt = Math.max(0, Math.min(1, x / hx1)), base = H * ((ph ? 0.42 : 0.36) + (ph ? 0.2 : 0.25) * tt * tt * (3 - 2 * tt)), bb = (ph ? 7 : 11) * (0.5 + 0.7 * Math.abs(Math.sin(x * 0.11 + 0.4))) * (1 - tt * 0.5); HL.push([x, base - bb]); }
  HL.push([hx1 + 30, H * (ph ? 0.64 : 0.62)]);
  forest += japan_pg(HL.concat([[hx1 + 30, H * (ph ? 0.7 : 0.68)], [-60, H * (ph ? 0.8 : 0.78)]]));
  [0.03, 0.09, 0.29, 0.36].forEach(function (q, n) { var cx = W * q * (ph ? 1.3 : 1), cy = japan_yAt(HL, cx) + 6, ch = (ph ? 34 : 54) * (0.8 + hash(n + 4) * 0.4); forest += japan_pg([[cx - ch * 0.22, cy], [cx - ch * 0.12, cy - ch * 0.55], [cx, cy - ch], [cx + ch * 0.12, cy - ch * 0.55], [cx + ch * 0.22, cy]]); });
  horizon = horizon.map(function (p) { var hy = p[0] <= hx1 ? japan_yAt(HL, p[0]) - (ph ? 36 : 56) * 0.2 : p[1]; return [p[0], Math.min(p[1], hy)]; });
  var hillT = [];
  var japan_tree3d = function (b, cx, cy, rx, ry) { var gy = cy + ry * 1.25;
    dark += japan_limb(cx - rx * 0.06, gy, cx + rx * 0.02, cy + ry * 0.62, 5 * S, 3.4 * S, 1.5 * S);
    forest += japan_e(cx, gy, rx * 0.55, 2.6 * S);
    b.pts.forEach(function (q, n) { if (q[1] < cy + ry * 0.15 && q[0] < cx + rx * 0.5 && hash(q[0] * 0.37 + n) < 0.8) { var hc = []; for (var m = 0; m < 14; m++) { var an = m / 14 * Math.PI * 2; hc.push([q[0] - q[2] * 0.28 + Math.cos(an) * q[2] * 0.55, q[1] - q[2] * 0.3 + Math.sin(an) * q[2] * 0.55]); } shine += japan_hatch(hc); } }); };
  [[-0.02, 0.47, 0.06], [0.07, 0.5, 0.05], [0.3, 0.56, 0.05], [0.4, 0.6, 0.045], [0.24, 0.52, 0.035]].forEach(function (q, n) { var b = japan_bloom(W * q[0] * (ph ? 1.4 : 1), H * q[1] + (ph ? H * 0.03 : 0), W * q[2] * (ph ? 1.5 : 1), H * q[2] * 0.7, 20, n * 17 + 3, S); pink += b.d; japan_tree3d(b, W * q[0] * (ph ? 1.4 : 1), H * q[1] + (ph ? H * 0.03 : 0), W * q[2] * (ph ? 1.5 : 1), H * q[2] * 0.7); hillT.push([W * q[0] * (ph ? 1.4 : 1), H * q[1] + (ph ? H * 0.03 : 0), W * q[2] * (ph ? 1.5 : 1) * 1.1]); });
  var midOcc = forest + pink;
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
  var riverPts = U.concat(D.slice().reverse()); water += japan_pg(riverPts);
  spread(W * 0.2, H * 0.7, W * 0.8, H * 0.3, ph ? 40 : 60, 14, rnd, 1).forEach(function (c) { var l = (ph ? 10 : 16) + c.r * (ph ? 16 : 30), uy = japan_yAt(U.slice().reverse(), c.x); var dx2 = japan_xAt(D, c.y); if (c.q < 0.6 && c.y > uy + 5 && c.x + l < dx2 - 4 && c.x > japan_xAt(U, c.y) + 4) shine += seg(c.x, c.y, c.x + l, c.y); });
  var wins = [], tcirc = hillT.slice(), rows = ph ? [0.6, 0.632, 0.666, 0.7] : [0.592, 0.622, 0.654, 0.688, 0.722], tx0 = ph ? W * 0.48 : W * 0.41;
  var Urev = U.slice().reverse();
  if (!ANIM) rows.forEach(function (ry, r) { var sc = S * (0.5 + r * (ph ? 0.15 : 0.13)), yb = H * ry, xx = tx0 + (r % 2) * 18 * sc - r * W * 0.02, n = 0;
    while (xx < W + 40) { var hw = (34 + hash(r * 40 + n) * 26) * sc, hh = (18 + hash(r * 40 + n + 0.5) * 8) * sc, two = hash(r * 40 + n + 0.7) < 0.32, kura = hash(r * 40 + n + 0.9) < 0.12, gap = (6 + hash(r * 9 + n) * 16) * sc;
      if (yb < japan_yAt(Urev, xx + hw / 2) - 4 && yb < japan_yAt(Urev, xx - 4) - 2 && !(xx < hx1 && yb < japan_yAt(HL, xx + hw / 2) + 8)) {
        var hgt = two ? hh * 1.7 : hh, cx = xx + hw / 2;
        if (hash(r * 40 + n + 0.3) < 0.18) { forest += japan_c(cx, yb - hh * 0.9, hh * 0.85) + japan_c(cx - hh * 0.6, yb - hh * 0.5, hh * 0.6) + japan_c(cx + hh * 0.6, yb - hh * 0.5, hh * 0.6); tcirc.push([cx, yb - hh * 0.8, hh * 1.4]); }
        else if (hash(r * 40 + n + 0.4) < 0.14) { var bl = japan_bloom(cx, yb - hh * 0.9, hh * 1.1, hh * 0.75, 6, r * 50 + n, S * 0.6); pink += bl.d; dark += rect(cx - 1.5 * sc, yb - hh * 0.5, 3 * sc, hh * 0.5); tcirc.push([cx, yb - hh * 0.9, hh * 1.5]); }
        else {
          wall += rect(xx, yb - hgt, hw, hgt);
          if (kura) dark += rect(xx, yb - hgt * 0.28, hw, hgt * 0.28);
          roofs += japan_roof(cx, yb - hgt, hw + 10 * sc, (kura ? 9 : 12) * sc, 0.25);
          if (two) roofs += japan_pg([[xx - 5 * sc, yb - hh * 0.98], [xx + hw + 5 * sc, yb - hh * 0.98], [xx + hw - 1 * sc, yb - hh * 1.2], [xx + 1 * sc, yb - hh * 1.2]]);
          var nw = Math.max(1, Math.floor(hw / (13 * sc))); for (k = 0; k < nw; k++) { var wx = xx + (k + 0.5) * hw / nw - 3.2 * sc, wy = yb - (two ? hgt * 0.9 : hgt * 0.78); if (!kura || k === 0) { var wh = (two ? hh * 0.42 : hh * 0.42); wins.push([wx, wy, 6.4 * sc, wh, hash(r * 31 + n * 7 + k)]); }
            if (two && !kura) { wins.push([wx, yb - hh * 0.62, 6.4 * sc, hh * 0.4, hash(r * 17 + n * 3 + k + 0.2)]); } }
        }
      }
      xx += hw + gap; n++; }
  });
  wins = wins.filter(function (w) { return !tcirc.some(function (c) { return Math.hypot(w[0] + w[2] / 2 - c[0], w[1] + w[3] / 2 - c[1]) < c[2]; }); });
  wins.forEach(function (w) { dark += rect(w[0], w[1], w[2], w[3]); });
  var bankY = function (xx) { return japan_yAt(Urev, xx); };
  if (!ANIM) for (x = W * (ph ? 0.3 : 0.34); x < W * (ph ? 0.5 : 0.56); x += (ph ? 20 : 30) * S) { var by2 = bankY(x) - 4 * S, tr = (9 + hash(x) * 7) * S; if (by2 < H * 0.95) { forest += japan_c(x, by2 - tr * 0.9, tr) + japan_c(x - tr * 0.7, by2 - tr * 0.5, tr * 0.7) + japan_c(x + tr * 0.7, by2 - tr * 0.5, tr * 0.7); if (hash(x + 1) < 0.35) { var bl2 = japan_bloom(x + tr * 0.4, by2 - tr * 1.3, tr * 0.9, tr * 0.7, 6, x, S * 0.6); pink += bl2.d; } } }
  var Dr = D.slice(), Ds = D.slice().sort(function (a, b) { return a[0] - b[0]; });
  var rbank = function (y2, dx) { return japan_xAt(Dr, y2) + dx * S; };
  [[0.8, 26, 11], [0.845, 34, 13], [0.9, 30, 10]].forEach(function (q, n) { var sx = rbank(H * q[0], q[1]), sy = H * q[0], r = q[2] * S; if (sx < W + 20) { forest += japan_c(sx, sy - r * 0.7, r) + japan_c(sx - r * 0.85, sy - r * 0.35, r * 0.72) + japan_c(sx + r * 0.9, sy - r * 0.4, r * 0.78); tcirc.push([sx, sy, r * 2]); } });
  var thx = W * (ph ? 0.43 : ANIM ? 0.425 : 0.47), thy = bankY(thx) - 14 * S;
  if (thy > H * 0.7 && !ANIM) { wall += rect(thx - 22 * S, thy - 16 * S, 44 * S, 16 * S); roofs += japan_roof(thx, thy - 16 * S, 58 * S, 14 * S, 0.3); dark += rect(thx - 16 * S, thy - 12 * S, 8 * S, 8 * S) + rect(thx + 6 * S, thy - 12 * S, 10 * S, 12 * S); wins.push([thx - 16 * S, thy - 12 * S, 8 * S, 8 * S, 0.1]); }
  var kpx = W * (ph ? 0.58 : 0.455), kpy = H * (ph ? 0.66 : 0.664), kph = (ph ? 84 : 120) * S;
  var bdy = H * (ph ? 0.79 : 0.786), bx0 = japan_xAt(U, bdy) - (ph ? 18 : 30) * S, bx1 = japan_xAt(D, bdy) + (ph ? 18 : 30) * S, bm = (bx0 + bx1) / 2, bL = bx1 - bx0, ah = bL * 0.16, bth = 6 * S;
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
  if (!ANIM) { dark += rect(kpx - 1.4 * S, kpy - kph, 2.8 * S, kph); [[0, '#3A3A48'], [1, '#D8402E'], [2, '#3A78C8']].forEach(function (q) { var cy = kpy - kph + (10 + q[0] * 15) * S; red += japan_pg([[kpx, cy - 4 * S], [kpx + 30 * S, cy - 3 * S], [kpx + 38 * S, cy - 6 * S], [kpx + 34 * S, cy], [kpx + 38 * S, cy + 6 * S], [kpx + 30 * S, cy + 3 * S], [kpx, cy + 4 * S]]); }); }
  add(mid, 'a', ground, C.ground); add(mid, 'b', forest, C.forest); add(mid, 'c', wall, C.wall); add(mid, 'd', roofs, C.roof); add(mid, 'e', water, C.water); add(mid, 'f', pink, C.pink); add(mid, 'g', red, C.red); add(mid, 'h', dark, C.dark);
  stk(mid, 's', shine, C.shine, ph ? 1 : 1.3); stk(mid, 't', gold, C.gold, Math.max(1.2, 1.6 * ps));

  // near: the slope in front with its cherry trees, the stair path, torii and lanterns
  var NH = japan_spline(ph ? [[-40, H * 0.63], [W * 0.14, H * 0.655], [W * 0.27, H * 0.73], [W * 0.36, H * 0.83], [W * 0.42, H * 0.93], [W * 0.44, H + 40]] : [[-40, H * 0.61], [W * 0.08, H * 0.625], [W * 0.17, H * 0.665], [W * 0.25, H * 0.74], [W * 0.31, H * 0.83], [W * 0.355, H * 0.92], [W * 0.37, H + 40]], 8);
  var NHe = [], al = 0; for (i = 0; i < NH.length - 1; i++) { var na = NH[i], nb = NH[i + 1], nl = Math.hypot(nb[0] - na[0], nb[1] - na[1]) || 1, nm = Math.max(1, Math.ceil(nl / (3 * S)));
    for (k = 0; k < nm; k++) { var ex = na[0] + (nb[0] - na[0]) * k / nm, ey = na[1] + (nb[1] - na[1]) * k / nm, fade = Math.max(0, Math.min(1, (ey - H * 0.64) / (H * 0.04))), bmp = fade * (3 + 6 * Math.abs(Math.sin(al / (9 * S) + hash(Math.floor(al / (28 * S))) * 3))) * S;
      NHe.push([ex + (nb[1] - na[1]) / nl * bmp, ey - (nb[0] - na[0]) / nl * bmp]); al += nl / nm; } }
  NHe.push(NH[NH.length - 1]);
  var grass = japan_pg(NHe.concat([[-40, H + 40]])), shrub = '', trunk = '', bloom = '', bhi = '', stone = '', torii = '', ink = '', step = '', blade = '', trees = [], petalsOn = [], bushes = [];
  var RB = japan_spline(ph ? [[W * 0.7, H + 40], [W * 0.74, H * 0.95], [W * 0.86, H * 0.925], [W + 40, H * 0.91]] : [[W * 0.66, H + 40], [W * 0.69, H * 0.955], [W * 0.79, H * 0.93], [W * 0.92, H * 0.925], [W + 40, H * 0.915]], 6);
  grass += japan_pg(RB.concat([[W + 40, H + 40]]));
  [[0.7, 0.955, 1.1], [0.74, 0.945, 0.7], [0.83, 0.93, 0.9], [0.95, 0.925, 0.6]].forEach(function (q) { var rx = W * q[0] + (ph ? W * 0.04 : 0), ryy = japan_yAt(RB, rx) + 4, s2 = 12 * S * q[2]; stone += japan_pg([[rx - s2 * 1.5, ryy + s2 * 0.3], [rx - s2, ryy - s2 * 0.6], [rx + s2 * 0.2, ryy - s2 * 0.9], [rx + s2 * 1.3, ryy - s2 * 0.4], [rx + s2 * 1.6, ryy + s2 * 0.3]]); });
  [[0.88, 1], [0.97, 0.8]].forEach(function (q) { var rx = W * q[0], ryy = japan_yAt(RB, rx) + 2; for (k = 0; k < 7; k++) { var a = -1.2 + k * 0.4, L = (22 + hash(k + q[0] * 9) * 18) * S * q[1]; blade += 'M' + PT(rx + k * 2 * S, ryy) + ' Q' + PT(rx + k * 2 * S + Math.cos(a) * L * 0.2, ryy - L * 0.6) + ' ' + PT(rx + k * 2 * S + Math.sin(a) * L * 0.5, ryy - L) + ' '; } });
  var TR = ph ? [[0.02, 0.6, 0.16, 0.07], [0.27, 0.66, 0.13, 0.06], [0.13, 0.63, 0.1, 0.05], [-0.04, 0.72, 0.12, 0.06]] : [[0.015, 0.575, 0.075, 0.075], [0.105, 0.605, 0.065, 0.06], [0.235, 0.63, 0.06, 0.06], [0.165, 0.645, 0.05, 0.045], [-0.03, 0.66, 0.06, 0.06]];
  TR.forEach(function (q, n) { var cx = W * q[0], cy = H * q[1], rx = W * q[2], ry = H * q[3], gy = Math.max(japan_yAt(NH, cx) + H * 0.04, cy + ry * 1.3);
 shrub += japan_e(cx - rx * 0.05, gy + 1 * S, 14 * S, 3 * S);
    trunk += japan_limb(cx - rx * 0.05, gy, cx + rx * 0.1, cy + ry * 0.2, 12 * S, 6 * S, 6 * S) + japan_limb(cx + rx * 0.05, cy + ry * 0.45, cx + rx * 0.55, cy + ry * 0.05, 5 * S, 2 * S, -4 * S) + japan_limb(cx, cy + ry * 0.5, cx - rx * 0.5, cy + ry * 0.1, 5 * S, 2 * S, 4 * S);
    var b = japan_bloom(cx, cy, rx, ry, ph ? 26 : 40, n * 23 + 101, S); bloom += b.d; bhi += b.hi; trees.push([cx, cy, rx, ry]); b.dots.forEach(function (d) { if (hash(d[0] + d[1]) < 0.25) bhi += japan_c(d[0], d[1], 1.6 * S); }); });
  [[0.05, 0.69, 26], [0.2, 0.75, 20], [0.3, 0.87, 18], [0.09, 0.82, 30]].forEach(function (q) { var sx = W * q[0] * (ph ? 1.2 : 1), sy = Math.max(H * q[1], japan_yAt(NH, sx) + 16 * S), r = q[2] * S; bushes.push([sx - r * 1.7, sy - r * 1.05, sx + r * 1.7, sy + r]); shrub += japan_c(sx, sy, r) + japan_c(sx - r * 0.9, sy + r * 0.3, r * 0.75) + japan_c(sx + r * 0.9, sy + r * 0.3, r * 0.75) + rect(sx - r * 1.6, sy + r * 0.3, r * 3.2, r * 0.7); });
  var st0 = [W * (ph ? 0.25 : 0.2), H * (ph ? 0.715 : 0.69)], st1 = [W * (ph ? 0.33 : 0.275), H + 20], sw0 = (ph ? 10 : 14) * S, sw1 = (ph ? 34 : 50) * S;
  var stL = [], stR = []; for (i = 0; i <= 20; i++) { var su = i / 20, scx = st0[0] + (st1[0] - st0[0]) * su + Math.sin(su * Math.PI) * W * 0.02, scy = st0[1] + (st1[1] - st0[1]) * su, sww = sw0 + (sw1 - sw0) * su; stL.push([scx - sww, scy]); stR.unshift([scx + sww, scy]); }
  stone += japan_pg(stL.concat(stR));
  var sAt = function (su) { var scx = st0[0] + (st1[0] - st0[0]) * su + Math.sin(su * Math.PI) * W * 0.02; return [scx, st0[1] + (st1[1] - st0[1]) * su, sw0 + (sw1 - sw0) * su]; };
  var tp = sAt(0.55), tw = tp[2] * 1.9, th = tw * 1.05, tgx = tp[0], tgy = tp[1];
  var tshade = '', rp = function (x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }, tPolys = [];
  [-1, 1].forEach(function (sd) { var bx = tgx + sd * tw * 0.5, tx = bx - sd * tw * 0.035, b2 = 3.6 * S, t2 = 2.6 * S;
    tPolys.push([[bx - b2 - 1.2 * S, tgy], [tx - t2, tgy - th], [tx + t2, tgy - th], [bx + b2 + 1.2 * S, tgy]]);
    torii += japan_pg([[bx - b2, tgy], [tx - t2, tgy - th], [tx + t2, tgy - th], [bx + b2, tgy]]);
    tshade += japan_hatch([[bx + b2 * 0.15, tgy], [tx + t2 * 0.15, tgy - th], [tx + t2, tgy - th], [bx + b2, tgy]]);
    tshade += japan_hatch([[bx + b2 * 0.2, tgy + 0.5 * S], [bx + b2 + tw * 0.28, tgy - 1.5 * S], [bx + b2 + tw * 0.3, tgy + 1.2 * S], [bx + b2 * 0.6, tgy + 2.6 * S]]);
    ink += japan_pg([[bx - b2 - 1.2 * S, tgy], [bx - b2 - 0.6 * S, tgy - 7 * S], [bx + b2 + 0.6 * S, tgy - 7 * S], [bx + b2 + 1.2 * S, tgy]]); });
  torii += rect(tgx - tw * 0.68, tgy - th * 0.78, tw * 1.36, 5 * S) + rect(tgx - tw * 0.6, tgy - th * 0.97, tw * 1.2, 5 * S) + rect(tgx - 2 * S, tgy - th * 0.97, 4 * S, th * 0.2);
  tshade += japan_hatch([[tgx - tw * 0.68, tgy - th * 0.78 + 3 * S], [tgx + tw * 0.68, tgy - th * 0.78 + 3 * S], [tgx + tw * 0.68, tgy - th * 0.78 + 5 * S], [tgx - tw * 0.68, tgy - th * 0.78 + 5 * S]]);
  tshade += japan_hatch([[tgx + tw * 0.66, tgy - th * 0.78], [tgx + tw * 0.68, tgy - th * 0.78], [tgx + tw * 0.68, tgy - th * 0.78 + 3 * S], [tgx + tw * 0.66, tgy - th * 0.78 + 3 * S]]);
  tshade += japan_hatch([[tgx - tw * 0.6, tgy - th * 0.97 + 2.6 * S], [tgx + tw * 0.6, tgy - th * 0.97 + 2.6 * S], [tgx + tw * 0.6, tgy - th * 0.97 + 5 * S], [tgx - tw * 0.6, tgy - th * 0.97 + 5 * S]]);
  tshade += japan_hatch([[tgx + 0.4 * S, tgy - th * 0.97 + 5 * S], [tgx + 2 * S, tgy - th * 0.97 + 5 * S], [tgx + 2 * S, tgy - th * 0.78], [tgx + 0.4 * S, tgy - th * 0.78]]);
  ink += japan_pg([[tgx - tw * 0.86, tgy - th * 1.12], [tgx, tgy - th * 1.03], [tgx + tw * 0.86, tgy - th * 1.12], [tgx + tw * 0.74, tgy - th * 0.99], [tgx - tw * 0.74, tgy - th * 0.99]]);
  tPolys.push(rp(tgx - tw * 0.68, tgy - th * 0.78, tw * 1.36, 5 * S), rp(tgx - tw * 0.6, tgy - th * 0.97, tw * 1.2, 5 * S), rp(tgx - 2 * S, tgy - th * 0.97, 4 * S, th * 0.2),
    [[tgx - tw * 0.86, tgy - th * 1.12], [tgx, tgy - th * 1.03], [tgx + tw * 0.86, tgy - th * 1.12], [tgx + tw * 0.74, tgy - th * 0.99], [tgx - tw * 0.74, tgy - th * 0.99]]);
  var toriiGaps = function (x, y0, y1) { var cov = [];
    tPolys.forEach(function (pp) { var lo = Infinity, hi = -Infinity; for (var m = 0; m < pp.length; m++) { var a = pp[m], b = pp[(m + 1) % pp.length]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) { var yy = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); lo = Math.min(lo, yy); hi = Math.max(hi, yy); } } if (hi > lo) cov.push([lo, hi]); });
    cov.sort(function (a, b) { return a[0] - b[0]; }); var out = [], cur = y0; cov.forEach(function (c) { if (c[0] > cur) out.push([cur, Math.min(c[0], y1)]); cur = Math.max(cur, c[1]); }); if (cur < y1) out.push([cur, y1]); return out.filter(function (g) { return g[1] > g[0] + 0.3; }); };
  var lanterns = [];
  [[0.88, -1, 1], [0.88, 1, 1], [0.3, -1, 0.7], [0.3, 1, 0.7]].forEach(function (q) { var p = sAt(q[0]), lx = p[0] + q[1] * (p[2] + 16 * S * q[2]), ly = p[1] + 4 * S, s2 = S * q[2] * (ph ? 0.8 : 1);
    stone += rect(lx - 9 * s2, ly - 5 * s2, 18 * s2, 5 * s2) + rect(lx - 3 * s2, ly - 24 * s2, 6 * s2, 19 * s2) + rect(lx - 8 * s2, ly - 28 * s2, 16 * s2, 4 * s2) + rect(lx - 6 * s2, ly - 40 * s2, 12 * s2, 12 * s2) + japan_pg([[lx - 13 * s2, ly - 40 * s2], [lx - 3 * s2, ly - 47 * s2], [lx + 3 * s2, ly - 47 * s2], [lx + 13 * s2, ly - 40 * s2]]) + japan_c(lx, ly - 49 * s2, 2.6 * s2);
    ink += rect(lx - 3 * s2, ly - 37 * s2, 6 * s2, 6 * s2); lanterns.push([lx, ly - 34 * s2, s2, q[0] < 0.55]); });
  var paper = [];
  [0.14, 0.42, 0.72].forEach(function (q, n) { [-1, 1].forEach(function (sd) { var p = sAt(q), lx = p[0] + sd * (p[2] + 6 * S), ly = p[1] + 2 * S, hgt = (ph ? 34 : 46) * S * (0.7 + q * 0.5), back = q < 0.55, ax = sd < 0 ? lx - 1 * S : lx - 9 * S;
    if (!back) ink += rect(lx - 1.2 * S, ly - hgt, 2.4 * S, hgt) + rect(ax, ly - hgt, 10 * S, 2 * S);
    else { for (k = 0; k < 6; k++) { var px0 = lx - 1.2 * S + k * 0.4 * S; toriiGaps(px0 + 0.2 * S, ly - hgt, ly).forEach(function (g) { ink += rect(px0, g[0], 0.4 * S + 0.3, g[1] - g[0]); }); }
      for (k = 0; k < 20; k++) { var ax0 = ax + k * 0.5 * S; toriiGaps(ax0 + 0.25 * S, ly - hgt, ly - hgt + 2 * S).forEach(function (g) { ink += rect(ax0, g[0], 0.5 * S + 0.3, g[1] - g[0]); }); } }
    paper.push([lx - sd * 7 * S, ly - hgt + 2 * S, S * (0.7 + q * 0.5), n * 2 + (sd > 0 ? 1 : 0), back]); }); });
  var hides = function (x, y) { if (trees.some(function (t) { var dx = (x - t[0]) / (t[2] * 1.15), dy = (y - t[1]) / (t[3] * 1.3); return dx * dx + dy * dy < 1; })) return true;
    if (y > tgy - th * 1.15 && y < tgy + 1 && (Math.abs(x - (tgx - tw * 0.5)) < 4 * S || Math.abs(x - (tgx + tw * 0.5)) < 4 * S)) return true;
    if (y > tgy - th * 1.13 && y < tgy - th * 0.97 + 5 * S + 1) return true; if (y > tgy - th * 0.78 - 1 && y < tgy - th * 0.78 + 5 * S + 1 && Math.abs(x - tgx) < tw * 0.7) return true;
    return false; };
  var runs = function (pts) { var out = '', cur = []; pts.forEach(function (q) { if (hides(q[0], q[1])) { if (cur.length > 1) out += pline(cur); cur = []; } else cur.push(q); }); if (cur.length > 1) out += pline(cur); return out; };
  for (su = 0.02; su < 1; su += 0.012 + su * 0.05) { var sp = sAt(su), sq = []; for (k = 0; k <= 24; k++) sq.push([sp[0] - sp[2] + 1 + (2 * sp[2] - 2) * k / 24, sp[1]]); step += runs(sq); }
  var dense = function (pts) { var out = []; for (var q = 0; q < pts.length - 1; q++) for (var m = 0; m < 6; m++) out.push([pts[q][0] + (pts[q + 1][0] - pts[q][0]) * m / 6, pts[q][1] + (pts[q + 1][1] - pts[q][1]) * m / 6]); out.push(pts[pts.length - 1]); return out; };
  step += runs(dense(stL)) + runs(dense(stR.slice().reverse()));
  var onPath = function (x, y) { var u = (y - st0[1]) / (st1[1] - st0[1]); if (u < -0.05) return false; var q = sAt(Math.max(0, Math.min(1, u))); return Math.abs(x - q[0]) < q[2] + 6 * S; };
  var nearThing = function (x, y) { return lanterns.some(function (l) { return Math.abs(x - l[0]) < 16 * l[2] && y > l[1] - 20 * l[2] && y < l[1] + 40 * l[2]; }) || paper.some(function (q) { return Math.abs(x - q[0]) < 12 * S && y > q[1] - 4 && y < q[1] + 70 * S; }) || hides(x, y - 5) || bushes.some(function (b) { return x > b[0] && x < b[2] && y > b[1] && y < b[3] + 2 * S; }); };
  for (y = H * 0.665, j = 0; y < H * 0.99; y += (26 + hash(j * 1.7) * 24) * S, j++) { var ex2 = japan_xAt(NH, y) + 3 * S, er = (7 + hash(j * 2.3) * 7) * S;
    if (hash(j * 3.1 + 0.5) < 0.85 && !nearThing(ex2, y)) { bushes.push([ex2 - er * 1.75, y - er * 1.5, ex2 + er * 1.7, y + er * 0.35]); shrub += japan_c(ex2, y - er * 0.5, er) + japan_c(ex2 - er * 0.9, y - er * 0.1, er * 0.72) + japan_c(ex2 + er * 0.95, y - er * 0.05, er * 0.68) + rect(ex2 - er * 1.6, y - er * 0.1, er * 3.2, er * 0.4);
      if (hash(j * 5.9) < 0.45) for (k = 0; k < 6; k++) bhi += japan_c(ex2 + (hash(j * 7 + k) - 0.5) * er * 2.4, y - er * 0.2 - hash(j * 9 + k) * er * 1.1, 1.5 * S); } }
  spread(0, H * 0.62, W * 0.4, H * 0.38, 14, 12, rnd, 1).forEach(function (c) { if (c.q < 0.4 && c.y > japan_yAt(NH, c.x) + 6 && !nearThing(c.x, c.y + 5)) bhi += japan_e(c.x, c.y, 1.8 * S, 1.1 * S); });
  spread(0, H * 0.7, W * 0.42, H * 0.3, 20, 18, rnd, 1).forEach(function (c) { if (c.q < 0.35 && c.y > japan_yAt(NH, c.x) + 10 && !onPath(c.x, c.y) && !nearThing(c.x, c.y)) blade += 'M' + PT(c.x - 2, c.y) + ' Q' + PT(c.x - 1, c.y - 5) + ' ' + PT(c.x - 3, c.y - 9) + ' M' + PT(c.x + 1, c.y) + ' Q' + PT(c.x + 2, c.y - 6) + ' ' + PT(c.x + 4, c.y - 8) + ' '; });
  for (y = H * 0.66; y < H; y += 9 * S) { var ex3 = japan_xAt(NH, y) + (hash(y) - 0.3) * 8 * S; if (hash(y * 1.3) < 0.55 && !nearThing(ex3, y)) { var bl2 = (6 + hash(y * 2.1) * 6) * S; blade += 'M' + PT(ex3 - 2 * S, y) + ' Q' + PT(ex3 - 2 * S, y - bl2 * 0.6) + ' ' + PT(ex3 - 4 * S, y - bl2) + ' M' + PT(ex3, y) + ' Q' + PT(ex3 + 1 * S, y - bl2 * 0.7) + ' ' + PT(ex3 + 3 * S, y - bl2 * 1.1) + ' '; } }
  spread(W * 0.15, H * 0.64, W * 0.35, H * 0.36, 11, 10, rnd, 1).forEach(function (c) { var dd = c.x - japan_xAt(NH, c.y); if (dd > 0 && c.q < 0.5 * Math.exp(-dd / (30 * S)) && c.y < japan_yAt(Urev, c.x) - 4) bhi += japan_e(c.x, c.y, 1.8 * S, 1.1 * S); });
  var rbT = [W * (ph ? 0.95 : 0.968), H * (ph ? 0.785 : 0.79), W * (ph ? 0.09 : 0.052), H * 0.055], rgy = H * 0.885;
  trunk += japan_limb(rbT[0] - rbT[2] * 0.15, rgy, rbT[0] + rbT[2] * 0.05, rbT[1] + rbT[3] * 0.3, 9 * S, 5 * S, 5 * S) + japan_limb(rbT[0], rbT[1] + rbT[3] * 0.7, rbT[0] - rbT[2] * 0.55, rbT[1] + rbT[3] * 0.1, 4 * S, 2 * S, 4 * S) + japan_limb(rbT[0] + rbT[2] * 0.03, rbT[1] + rbT[3] * 0.55, rbT[0] + rbT[2] * 0.5, rbT[1] + rbT[3] * 0.05, 4 * S, 2 * S, -3 * S);
  shrub += japan_e(rbT[0] - rbT[2] * 0.1, rgy + 1 * S, rbT[2] * 0.7, 3 * S);
  var rbB = japan_bloom(rbT[0], rbT[1], rbT[2], rbT[3], ph ? 22 : 30, 913, S); bloom += rbB.d; bhi += rbB.hi; rbB.dots.forEach(function (d) { if (hash(d[0] + d[1]) < 0.25) bhi += japan_c(d[0], d[1], 1.6 * S); }); trees.push(rbT);
  [[ph ? 0.8 : 0.83, 0.885, 9], [ph ? 0.99 : 0.995, 0.9, 12]].forEach(function (q, n) { var sx = W * q[0], sy = H * q[1], r = q[2] * S; if (sx > japan_xAt(D, sy) + 16 * S) { shrub += japan_c(sx, sy - r * 0.6, r) + japan_c(sx - r * 0.85, sy - r * 0.2, r * 0.72) + japan_c(sx + r * 0.9, sy - r * 0.25, r * 0.74);
    bloom += japan_c(sx - r * 0.2, sy - r * 0.85, r * 0.6) + japan_c(sx + r * 0.5, sy - r * 0.5, r * 0.5) + japan_c(sx - r * 0.85, sy - r * 0.35, r * 0.45); for (k = 0; k < 5; k++) bhi += japan_c(sx + (hash(n * 7 + k) - 0.5) * r * 2, sy - r * 0.3 - hash(n * 9 + k) * r * 0.9, 1.4 * S); } });
  var fpx = Math.max(W * (ph ? 0.8 : 0.868), japan_xAt(D, H * 0.83) + 44 * S), fpy = H * 0.84, fph = (ph ? 64 : 88) * S, fw = (ph ? 30 : 42) * S, fhh = fw * 0.66, flag = [], flagBox = null;
  if (fpx < W - fw - 4 * S && fpx + fw < rbT[0] - rbT[2] * 0.9) { ink += rect(fpx - 1.3 * S, fpy - fph, 2.6 * S, fph) + rect(fpx - 4 * S, fpy - 2 * S, 8 * S, 3 * S) + japan_c(fpx, fpy - fph - 1.5 * S, 2.4 * S);
    for (k = 0; k <= 12; k++) flag.push([fpx + 1.3 * S + fw * k / 12, fpy - fph + 2 * S + Math.sin(k / 12 * Math.PI * 1.6) * 2.4 * S * k / 12]);
    var fbot = flag.map(function (q) { return [q[0], q[1] + fhh]; }).reverse(), cloth = japan_pg(flag.concat(fbot));
    if (ANIM) ANIM.flag = [fpx + 1.3 * S, fpy - fph + 2 * S, fw, fhh];
    else { if (dk) stone += cloth; else bhi += cloth; torii += japan_c(fpx + 1.3 * S + fw * 0.5, fpy - fph + 2 * S + fhh / 2 + Math.sin(0.8 * Math.PI) * 2.4 * S * 0.5, fhh * 0.3); } flagBox = [fpx - 6 * S, fpy - fph - 6 * S, fpx + fw + 4 * S, fpy + 4 * S]; }
  spread(W * 0.6, H * 0.79, W * 0.4, H * 0.21, 26, 16, rnd, 1).forEach(function (c) { if (c.x < japan_xAt(D, c.y) + 10 * S || hides(c.x, c.y - 6) || (flagBox && c.x > flagBox[0] && c.x < flagBox[2] && c.y > flagBox[1] && c.y < flagBox[3])) return;
    if (c.q < 0.32) blade += 'M' + PT(c.x - 2, c.y) + ' Q' + PT(c.x - 1, c.y - 5) + ' ' + PT(c.x - 3, c.y - 9) + ' M' + PT(c.x + 1, c.y) + ' Q' + PT(c.x + 2, c.y - 6) + ' ' + PT(c.x + 4, c.y - 8) + ' ';
    else if (c.q < 0.6) bhi += japan_e(c.x, c.y, 1.8 * S, 1.1 * S); });
  var BR = {x: -14, y: H * (ph ? 0.115 : 0.02), len: W * (ph ? 0.42 : 0.24), s: S};
  if (!ANIM) { trunk += japan_limb(BR.x, BR.y, BR.x + BR.len, BR.y + BR.len * 0.18, 16 * S, 3 * S, -BR.len * 0.06) + japan_limb(BR.x + BR.len * 0.4, BR.y + BR.len * 0.1, BR.x + BR.len * 0.62, BR.y + BR.len * 0.3, 6 * S, 2 * S, 6 * S);
    var bb2 = japan_bloom(BR.x + BR.len * 0.55, BR.y + BR.len * 0.16, BR.len * 0.3, BR.len * 0.1, 22, 777, S); bloom += bb2.d; bhi += bb2.hi;
    paper.forEach(function (p) { bhi += japan_e(p[0], p[1] + 9 * p[2], 5 * p[2], 7 * p[2]); }); }
  add(near, 'a', grass, C.grass); add(near, 'b', shrub, C.shrub); add(near, 'c', trunk, C.trunk); add(near, 'd', bloom, C.bloom); add(near, 'e', bhi, C.bhi); add(near, 'f', stone, C.stone); add(near, 'g', torii, C.torii); add(near, 'h', ink, C.ink);
  stk(near, 's', step + tshade, C.step, 1.2); stk(near, 't', blade, C.blade, 1.2);
  if (ANIM) { ANIM.moon = moon; ANIM.C = C; ANIM.S = S; ANIM.horizon = horizon; ANIM.ptop = [px - 82 * ps, ptop, px + 96 * ps, pyb]; ANIM.fuji = {x: fx, top: ftop, bw: bw, hf: hf, snow: snowPts, body: FU, base: fbase, ys: ys}; ANIM.hills = {occ: midOcc, rg: rg, fh1: fh1, fh2: fh2, HL: HL, hx1: hx1, gy: H * (ph ? 0.58 : 0.575)};
    ANIM.pagoda = {x: px, y: pyb, s: ps}; ANIM.town = {hillT: hillT, rows: rows, tx0: tx0, Urev: Urev, HL: HL, hx1: hx1, bank: [W * (ph ? 0.3 : 0.34), W * (ph ? 0.5 : 0.56)], tea: [thx, thy], kp: [kpx, kpy], castle: [W * (ph ? 0.8 : 0.85), H * rows[0] + 2 * S]};
    ANIM.wins = wins; ANIM.koi = [kpx, kpy, kph]; ANIM.river = riverPts; ANIM.U = U; ANIM.D = D; ANIM.bridge = [bx0, bx1, bdy, ah, bth]; ANIM.trees = trees; ANIM.paper = paper; ANIM.toriiPolys = tPolys; ANIM.stone = lanterns; ANIM.branch = BR; ANIM.heron = [W * (ph ? 0.52 : 0.47), H * (ph ? 0.875 : 0.885)]; ANIM.NH = NH; }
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
function japan_sprite(w, h, k, fn) { var cv = document.createElement('canvas'); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k); var o = cv.getContext('2d'); o.scale(k, k); o.translate(w / 2, h / 2); o.lineJoin = o.lineCap = 'round'; fn(o); cv.w = w; cv.h = h; return cv; }
// one sakura petal (a rounded drop with a notch), about 2s long, pointing up
function japan_petal(c, s) { c.beginPath(); c.moveTo(0, -s * 0.62); c.lineTo(-s * 0.24, -s); c.bezierCurveTo(-s * 0.72, -s * 0.9, -s * 0.72, -s * 0.2, -s * 0.44, s * 0.36); c.quadraticCurveTo(-s * 0.2, s * 0.8, 0, s); c.quadraticCurveTo(s * 0.2, s * 0.8, s * 0.44, s * 0.36); c.bezierCurveTo(s * 0.72, -s * 0.2, s * 0.72, -s * 0.9, s * 0.24, -s); c.closePath(); c.fill(); }
// a five-petal cherry blossom of radius r
function japan_flower(c, x, y, r, rot, col, mid) { c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col; for (var i = 0; i < 5; i++) { c.save(); c.rotate(i * Math.PI * 2 / 5); c.translate(0, -r * 0.5); japan_petal(c, r * 0.5); c.restore(); } c.fillStyle = mid; c.beginPath(); c.arc(0, 0, r * 0.18, 0, 7); c.fill(); c.restore(); }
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
function japan_deco(x0, y0, w, h, k, fn) { var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w * k)); cv.height = Math.max(1, Math.ceil(h * k)); var o = cv.getContext('2d');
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
  o.save(); o.clip(hill); o.fillStyle = dk ? 'rgba(8,8,30,0.22)' : 'rgba(30,50,40,0.18)'; o.beginPath();
  sil.forEach(function (q, n) { var h = q[1] * s, x = cx + q[0] * s + h * 0.42, y = by - h * 0.78; if (n) o.lineTo(x, y); else o.moveTo(x, y); });
  sil.slice().reverse().forEach(function (q) { var h = q[1] * s; o.lineTo(cx - q[0] * s * 0.4 + h * 0.42, by - h * 0.78); }); o.closePath(); o.fill(); o.restore();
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
function japan_tree(o, K, cx, yb, r, pink, sh) { var base = pink ? '#F2A8C0' : '#4E8A5A', i;
  o.fillStyle = sh; o.beginPath(); o.ellipse(cx + r * 0.7, yb - r * 0.1, r * 1.1, r * 0.32, 0, 0, 7); o.fill();
  japan_poly(o, [[cx - r * 0.1, yb], [cx - r * 0.06, yb - r * 0.8], [cx + r * 0.06, yb - r * 0.8], [cx + r * 0.12, yb]], K('#5A4034'));
  var pf = [[0, -1.05, 0.72], [-0.6, -0.68, 0.52], [0.6, -0.66, 0.54], [-0.25, -1.4, 0.48], [0.32, -1.32, 0.5]];
  o.fillStyle = K(base, 0.3); pf.forEach(function (q) { o.beginPath(); o.arc(cx + q[0] * r, yb + q[1] * r, q[2] * r, 0, 7); o.fill(); });
  o.fillStyle = K(base); pf.forEach(function (q) { o.beginPath(); o.arc(cx + q[0] * r - q[2] * r * 0.22, yb + q[1] * r - q[2] * r * 0.2, q[2] * r * 0.74, 0, 7); o.fill(); });
  o.fillStyle = K(pink ? '#FFD6E2' : '#7DB46A'); for (i = 0; i < 5; i++) { var q = pf[i]; o.beginPath(); o.arc(cx + q[0] * r - q[2] * r * 0.4, yb + q[1] * r - q[2] * r * 0.38, q[2] * r * 0.3, 0, 7); o.fill(); } }

// a town house in the oblique view
function japan_house(o, K, sh, H, wins, lamps, dk) {
  var x = H.x, yb = H.yb, w = H.w, hh = H.hh, sc = H.sc, two = H.two, kura = H.kura, r = japan_rs(H.seed * 7919 + 13), hgt = two ? hh * 1.7 : hh, d = w * 0.4 + 8 * sc, kx = 0.3, ky = 0.2, i, k, p, g;
  var Q = function (X, Y, Z) { return [x + X + Z * kx, yb - Y - Z * ky]; };
  var ov = 2.6 * sc, o2 = 3.2 * sc, he = hgt - 0.4 * sc, rz = d / 2, rh = (kura ? 0.6 : 0.5) * d + 2 * sc, hr = hgt + rh, hip = H.hip;
  var ROOF = H.roof || '#59627A', wallC = kura ? '#F4F0E6' : two ? (r() < 0.3 ? '#8A6448' : '#EFE5D3') : (r() < 0.25 ? '#E8DCC4' : '#F3ECDD'), WOOD = r() < 0.5 ? '#5E4032' : '#6E4A36';
  var rect = function (x0, y0, x1, y1, c) { japan_poly(o, [Q(x0, y0, 0), Q(x1, y0, 0), Q(x1, y1, 0), Q(x0, y1, 0)], c); };
  japan_poly(o, [Q(w, 0, 0), Q(w + hr * 0.55, 0, hr * 0.3), Q(w + hr * 0.55, 0, d + hr * 0.3), Q(hr * 0.55, 0, d + hr * 0.3), Q(0, 0, d)], sh);
  japan_poly(o, [Q(w, 0, 0), Q(w, 0, d), Q(w, hgt, d), Q(w, hgt, 0)], K(wallC, 0.34));
  if (!hip) japan_poly(o, [Q(w, hgt - 0.1, 0), Q(w, hr - 0.6 * sc, rz), Q(w, hgt - 0.1, d)], K(wallC, 0.4));
  if (kura) japan_poly(o, [Q(w, 0, 0), Q(w, 0, d), Q(w, hgt * 0.3, d), Q(w, hgt * 0.3, 0)], K('#3E4458', 0.3));
  else { japan_path(o, [Q(w, 0, d * 0.5), Q(w, hgt, d * 0.5)], K(WOOD, 0.4), 0.6 * sc); if (two) japan_path(o, [Q(w, hh, 0), Q(w, hh, d)], K(WOOD, 0.4), 0.7 * sc); }
  if (two && !kura && r() < 0.6) { var sw0 = Q(w, hh * 1.5, d * 0.25), sw1 = Q(w, hh * 1.5, d * 0.45); japan_poly(o, [sw0, sw1, [sw1[0], sw1[1] + hh * 0.3], [sw0[0], sw0[1] + hh * 0.3]], K('#3A3036', 0.2)); }
  rect(0, 0, w, hgt, K(wallC));
  var win = function (wx, wy, ww, wh, kind) {
    var p = Q(wx, wy + wh, 0); japan_poly(o, [p, [p[0] + ww, p[1]], [p[0] + ww, p[1] + wh], [p[0], p[1] + wh]], kind === 0 ? K('#FBF4E2', 0.06) : K('#3A2E2C', 0.1));
    o.strokeStyle = kind === 0 ? K('#7A6656', 0.1) : K(kind === 1 ? wallC : '#9A7656'); o.lineWidth = Math.max(0.3, (kind ? 0.6 : 0.3) * sc); o.beginPath();
    var st = kind === 0 ? 1.8 * sc : 1.1 * sc, xx, yy; for (xx = p[0] + st; xx < p[0] + ww - 0.2 * sc; xx += st) { o.moveTo(xx, p[1]); o.lineTo(xx, p[1] + wh); }
    if (kind === 0) for (yy = p[1] + st; yy < p[1] + wh - 0.2 * sc; yy += st) { o.moveTo(p[0], yy); o.lineTo(p[0] + ww, yy); } o.stroke();
    o.strokeStyle = K(WOOD, 0.1); o.lineWidth = 0.5 * sc; o.strokeRect(p[0], p[1], ww, wh); wins.push([p[0], p[1], ww, wh, r(), kind]); };
  var noren = function (nx, nw, ny, nh) { var cols = ['#2E4A7A', '#B8402E', '#F4EEE2', '#4A3A5A'], nc = cols[Math.floor(r() * cols.length)], p = Q(nx, ny, 0), pw = nw / 3;
    for (var j = 0; j < 3; j++) japan_poly(o, [[p[0] + j * pw + 0.15 * sc, p[1]], [p[0] + (j + 1) * pw - 0.15 * sc, p[1]], [p[0] + (j + 1) * pw - 0.15 * sc, p[1] + nh], [p[0] + j * pw + 0.15 * sc, p[1] + nh]], K(nc, j === 2 ? 0.12 : 0));
    o.fillStyle = K(nc === '#F4EEE2' ? '#2E4A7A' : '#F4EEE2'); o.beginPath(); o.arc(p[0] + nw / 2, p[1] + nh * 0.42, Math.min(pw, nh) * 0.22, 0, 7); o.fill(); };
  var lantern = function (lx, ly, lr) { var p = Q(lx, ly, -1.5 * sc); japan_path(o, [[p[0], p[1] - lr * 2], [p[0], p[1] - lr]], K('#2A2228'), 0.3 * sc);
    o.fillStyle = dk ? '#C8503A' : '#D8402E'; o.beginPath(); o.ellipse(p[0], p[1], lr * 0.75, lr, 0, 0, 7); o.fill(); o.fillStyle = K('#2A2228'); o.fillRect(p[0] - lr * 0.45, p[1] - lr * 1.08, lr * 0.9, lr * 0.3); o.fillRect(p[0] - lr * 0.45, p[1] + lr * 0.8, lr * 0.9, lr * 0.3);
    o.fillStyle = 'rgba(255,255,255,0.25)'; o.beginPath(); o.ellipse(p[0] - lr * 0.25, p[1] - lr * 0.2, lr * 0.2, lr * 0.55, 0, 0, 7); o.fill(); lamps.push([p[0], p[1], lr]); };
  if (kura) {
    rect(0, 0, w, hgt * 0.3, K('#3E4458')); o.save(); japan_poly(o, [Q(0, 0, 0), Q(w, 0, 0), Q(w, hgt * 0.3, 0), Q(0, hgt * 0.3, 0)]); o.clip();
    o.strokeStyle = K('#DCD8CE', 0.1); o.lineWidth = 0.35 * sc; o.beginPath(); var b0 = Q(0, 0, 0), dd = 2.4 * sc, hb = hgt * 0.3; for (k = -hb; k < w + hb; k += dd) { o.moveTo(b0[0] + k, b0[1]); o.lineTo(b0[0] + k + hb, b0[1] - hb); o.moveTo(b0[0] + k, b0[1] - hb); o.lineTo(b0[0] + k + hb, b0[1]); } o.stroke(); o.restore();
    japan_path(o, [Q(0, hgt * 0.3, 0), Q(w, hgt * 0.3, 0)], K('#2A2E3E'), 0.8 * sc);
    var kw = Math.min(w * 0.3, 6 * sc); win(w / 2 - kw / 2, hgt * 0.56, kw, kw * 0.8, 2); p = Q(w / 2 - kw / 2, hgt * 0.56 + kw * 0.8, 0); japan_poly(o, [[p[0] - kw * 0.5, p[1]], [p[0], p[1]], [p[0], p[1] + kw * 0.8], [p[0] - kw * 0.5, p[1] + kw * 0.8]], K('#2E2A30'));
  } else if (H.tea) {
    rect(1.2 * sc, 0, w - 1.2 * sc, hgt * 0.8, K('#2E2224', 0.1)); wins.push([Q(1.2 * sc, 0, 0)[0], Q(0, hgt * 0.8, 0)[1], w - 2.4 * sc, hgt * 0.8, 0.05, 3]);
    for (k = 0; k <= 3; k++) rect(k * (w - 1.4 * sc) / 3, 0, k * (w - 1.4 * sc) / 3 + 1.4 * sc, hgt, K(WOOD));
    noren(w * 0.36, w * 0.3, hgt * 0.8, hgt * 0.36); lantern(w * 0.16, hgt * 0.78, 2.2 * sc); lantern(w * 0.84, hgt * 0.78, 2.2 * sc);
  } else if (two) {
    rect(0, 0, w, hh, K(WOOD));
    var left = r() < 0.5, dx = left ? w * 0.08 : w * 0.64, dw = w * 0.28; win(left ? w * 0.42 : w * 0.08, hh * 0.08, w * 0.5, hh * 0.68, 2);
    rect(dx, 0, dx + dw, hh * 0.82, K('#24181A')); wins.push([Q(dx, 0, 0)[0], Q(dx, hh * 0.82, 0)[1], dw, hh * 0.82, r(), 3]);
    if (r() < 0.8) noren(dx, dw, hh * 0.82, hh * 0.38);
    if (r() < 0.45) lantern(left ? dx + dw + 2 * sc : dx - 2 * sc, hh * 0.66, 1.8 * sc);
    var nw = Math.max(1, Math.round(w / (16 * sc))); for (k = 0; k < nw; k++) win((k + 0.5) * w / nw - w * 0.3 / nw, hh * 1.2, w * 0.6 / nw, hh * 0.3, wallC === '#8A6448' ? 2 : 1);
    g = o.createLinearGradient(0, Q(0, hh, 0)[1], 0, Q(0, hh * 0.7, 0)[1]); g.addColorStop(0, dk ? 'rgba(4,4,20,0.5)' : 'rgba(30,20,30,0.38)'); g.addColorStop(1, 'rgba(30,20,30,0)'); o.fillStyle = g; japan_poly(o, [Q(0, hh * 0.7, 0), Q(w, hh * 0.7, 0), Q(w, hh, 0), Q(0, hh, 0)]); o.fill();
    japan_poly(o, [Q(-0.6 * sc, hh + 2.2 * sc, 0), Q(w + 0.6 * sc, hh + 2.2 * sc, 0), Q(w + 0.6 * sc, hh - 0.2 * sc, -3.4 * sc), Q(-0.6 * sc, hh - 0.2 * sc, -3.4 * sc)], K(ROOF));
    o.strokeStyle = K(ROOF, 0.3); o.lineWidth = 0.35 * sc; o.beginPath(); for (k = 1.4 * sc; k < w; k += 1.4 * sc) { var t0 = Q(k, hh + 2.2 * sc, 0), t1 = Q(k, hh - 0.2 * sc, -3.4 * sc); o.moveTo(t0[0], t0[1]); o.lineTo(t1[0], t1[1]); } o.stroke();
    japan_poly(o, [Q(w + 0.6 * sc, hh + 2.2 * sc, 0), Q(w + 0.6 * sc, hh - 0.2 * sc, -3.4 * sc), Q(w + 0.6 * sc, hh - 1 * sc, -3.4 * sc), Q(w + 0.6 * sc, hh + 1.4 * sc, 0)], K(ROOF, 0.45));
    japan_path(o, [Q(-0.6 * sc, hh - 0.6 * sc, -3.4 * sc), Q(w + 0.6 * sc, hh - 0.6 * sc, -3.4 * sc)], K('#2E3044'), 0.8 * sc);
  } else {
    var nw2 = Math.max(1, Math.round(w / (14 * sc))), door = r() < 0.4;
    for (k = 0; k < nw2; k++) { if (door && k === nw2 - 1) { var ddx = (k + 0.5) * w / nw2 - 2.6 * sc; rect(ddx, 0, ddx + 5.2 * sc, hgt * 0.74, K('#2A2022')); noren(ddx, 5.2 * sc, hgt * 0.74, hgt * 0.32); continue; }
      win((k + 0.5) * w / nw2 - w * 0.3 / nw2, hgt * 0.24, w * 0.6 / nw2, hgt * 0.46, r() < 0.7 ? 0 : 2); }
    japan_path(o, [Q(0, hgt * 0.84, 0), Q(w, hgt * 0.84, 0)], K(WOOD), 0.8 * sc);
  }
  if (!kura) { rect(0, 0, 1.1 * sc, hgt, K(WOOD)); rect(w - 1.1 * sc, 0, w, hgt, K(WOOD, 0.1)); }
  g = o.createLinearGradient(0, Q(0, hgt, 0)[1], 0, Q(0, hgt - 4 * sc, 0)[1]); g.addColorStop(0, dk ? 'rgba(4,4,20,0.55)' : 'rgba(30,20,30,0.4)'); g.addColorStop(1, 'rgba(30,20,30,0)');
  o.fillStyle = g; japan_poly(o, [Q(0, hgt - 4 * sc, 0), Q(w, hgt - 4 * sc, 0), Q(w, hgt, 0), Q(0, hgt, 0)]); o.fill();
  var RL = K(ROOF), RS = K(ROOF, 0.36), RD = K('#2C3044'), n = 12, eave = [], lf = [], rt = [], ridge;
  var lift = function (u) { return 1.2 * sc * Math.pow(Math.abs(2 * u - 1), 4); };
  for (i = 0; i <= n; i++) eave.push(Q(-ov + (w + 2 * ov) * i / n, he + lift(i / n), -o2));
  var rx0 = hip ? -ov + (rz + o2) * 0.95 : -ov, rx1 = hip ? w + ov - (rz + o2) * 0.95 : w + ov; if (rx1 < rx0 + 2 * sc) { rx0 = w / 2 - 1 * sc; rx1 = w / 2 + 1 * sc; }
  var side = function (xe, xr, t, z1) { return Q(xe + (xr - xe) * t, he + 1.2 * sc + (hr - he - 1.2 * sc) * Math.pow(t, 1.35), -o2 + (z1 + o2) * t); };
  for (i = 0; i <= 8; i++) { rt.push(side(w + ov, rx1, i / 8, rz)); lf.unshift(side(-ov, rx0, i / 8, rz)); }
  ridge = [Q(rx1, hr, rz), Q(rx0, hr, rz)];
  japan_poly(o, [Q(w, hgt - 0.3 * sc, 0), Q(w + ov, he + 1.2 * sc, -o2), Q(w + ov, he + 1.2 * sc, d + o2), Q(w, hgt - 0.3 * sc, d)], K(ROOF, 0.55));
  if (!hip) japan_poly(o, [Q(w + ov, hr, rz), Q(w + ov, he + 1.2 * sc, d + o2), Q(w, hgt - 0.3 * sc, d), Q(w, hr - 0.6 * sc, rz)], RS);
  if (hip) { var bk = []; for (i = 0; i <= 8; i++) bk.push(Q(w + ov + (rx1 - w - ov) * (1 - i / 8), he + 1.2 * sc + (hr - he - 1.2 * sc) * Math.pow(1 - i / 8, 1.35), d + o2 - (d + o2 - rz) * (1 - i / 8)));
    japan_poly(o, [Q(w + ov, he + 1.2 * sc, -o2)].concat(bk.reverse(), rt.slice().reverse()), RS); }
  else japan_poly(o, [Q(w + ov, hr, rz), Q(w + ov, he + 1.2 * sc, d + o2), Q(w + ov - 1.6 * sc, he + 1.2 * sc, d + o2)], RS);
  var fr = eave.concat(rt, ridge, lf); japan_poly(o, fr, RL);
  o.save(); japan_poly(o, fr); o.clip(); o.strokeStyle = dk ? 'rgba(6,6,20,0.32)' : 'rgba(20,24,44,0.28)'; o.lineWidth = Math.max(0.3, 0.45 * sc); o.beginPath();
  for (k = 1.5 * sc; k < w + 2 * ov; k += 1.5 * sc) { var e0 = Q(-ov + k, he, -o2), e1 = Q(Math.max(rx0, Math.min(rx1, -ov + k)), hr, rz); o.moveTo(e0[0], e0[1] + 1); o.lineTo(e1[0], e1[1]); } o.stroke();
  var gr = o.createLinearGradient(0, ridge[0][1], 0, eave[0][1]); gr.addColorStop(0, dk ? 'rgba(150,160,230,0.12)' : 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); o.fillStyle = gr; japan_poly(o, fr); o.fill(); o.restore();
  if (!hip) japan_path(o, rt.concat([Q(w + ov, he + 0.6 * sc, d + o2)]), RD, 0.9 * sc); else { japan_path(o, rt, RD, 0.9 * sc); japan_path(o, lf, RD, 0.9 * sc); }
  japan_path(o, eave.map(function (p) { return [p[0], p[1] + 0.4 * sc]; }), RD, 0.8 * sc);
  o.fillStyle = dk ? K('#A8B0CC') : japan_mix(ROOF, '#FFFFFF', 0.3); for (k = 0; k <= w + 2 * ov; k += 1.5 * sc) { var ep = Q(-ov + k, he + lift(k / (w + 2 * ov)), -o2); o.beginPath(); o.arc(ep[0], ep[1] - 0.2 * sc, 0.42 * sc, 0, 7); o.fill(); }
  japan_path(o, ridge, RD, (kura ? 2.2 : 1.7) * sc); ridge.forEach(function (p) { japan_poly(o, [[p[0] - 0.9 * sc, p[1] + 0.4 * sc], [p[0] + 0.9 * sc, p[1] + 0.4 * sc], [p[0] + 1.1 * sc, p[1] - 2 * sc], [p[0] - 0.7 * sc, p[1] - 1.6 * sc]], RD); });
  return [x - ov - 1, ridge[0][1] - 3 * sc, x + w + ov + (d + o2) * kx + 1, yb]; }

// a small castle keep on its curved stone base, far off behind the town
function japan_castle(o, K, sh, cx, yb, s, wins) { var kx = 0.34, ky = 0.16, i;
  var P = function (X, Y, Z) { return [cx + X + Z * kx, yb - Y - Z * ky]; };
  var rc = {roof: K('#4E586E'), side: K('#4E586E', 0.36), line: 'rgba(20,24,44,0.25)', ridge: K('#2C3044'), hl: 'rgba(255,255,255,0.25)', fas: K('#F2EEE6'), fasS: K('#F2EEE6', 0.32), under: K('#C8C2B8', 0.3), underS: K('#C8C2B8', 0.5), raft: K('#8A847C'), dot: null};
  japan_poly(o, [P(30 * s, 0, -20 * s), P(64 * s, 0, 0), P(64 * s, 0, 40 * s), P(30 * s, 0, 20 * s)], sh);
  var base = function (X, Z, y) { var f = 1 - 0.18 * Math.pow(y / 14, 1.6); return P(X * f, y * s, Z * f); }, fr = [], sd = [];
  for (i = 0; i <= 8; i++) { fr.push(base(-30 * s, -20 * s, 14 * i / 8)); sd.unshift(base(30 * s, -20 * s, 14 * i / 8)); } japan_poly(o, fr.concat(sd), K('#B4AA9A'));
  fr = []; sd = []; for (i = 0; i <= 8; i++) { fr.push(base(30 * s, -20 * s, 14 * i / 8)); sd.unshift(base(30 * s, 20 * s, 14 * i / 8)); } japan_poly(o, fr.concat(sd), K('#B4AA9A', 0.35));
  o.strokeStyle = K('#8A8070'); o.lineWidth = 0.35 * s; o.beginPath(); for (i = 1; i < 6; i++) { var a = base(-30 * s, -20 * s, 14 * i / 6), b = base(30 * s, -20 * s, 14 * i / 6); o.moveTo(a[0], a[1]); o.lineTo(b[0], b[1]); } o.stroke();
  var tiers = [[24, 15, 14, 12], [17, 11, 30, 10], [11, 7.5, 44, 9]];
  tiers.forEach(function (t, n) { var hx = t[0] * s, hz = t[1] * s, h = t[3] * s, Y = t[2] * s, j;
    japan_poly(o, [P(-hx, Y, -hz), P(hx, Y, -hz), P(hx, Y + h, -hz), P(-hx, Y + h, -hz)], K('#F6F2EA')); japan_poly(o, [P(hx, Y, -hz), P(hx, Y, hz), P(hx, Y + h, hz), P(hx, Y + h, -hz)], K('#F6F2EA', 0.32));
    var nw = n === 2 ? 3 : 4; for (j = 0; j < nw; j++) { var wp = P(-hx + (j + 0.5) * 2 * hx / nw - 1.2 * s, Y + h * 0.75, -hz); o.fillStyle = K('#2E2A30'); o.fillRect(wp[0], wp[1], 2.4 * s, h * 0.4); wins.push([wp[0], wp[1], 2.4 * s, h * 0.4, 0.3 + j * 0.1 + n * 0.05, 2]); }
    var g = o.createLinearGradient(0, P(0, Y + h, -hz)[1], 0, P(0, Y + h * 0.4, -hz)[1]); g.addColorStop(0, 'rgba(30,30,50,0.35)'); g.addColorStop(1, 'rgba(30,30,50,0)'); o.fillStyle = g; japan_poly(o, [P(-hx, Y + h * 0.4, -hz), P(hx, Y + h * 0.4, -hz), P(hx, Y + h, -hz), P(-hx, Y + h, -hz)]); o.fill();
    var top = n < 2 ? tiers[n + 1][2] * s : Y + h + 9 * s;
    japan_hip(o, P, hx + 6 * s, hz + 6 * s, Y + h + 0.6 * s, n < 2 ? tiers[n + 1][0] * s + 1 * s : 3 * s, n < 2 ? tiers[n + 1][1] * s + 1 * s : 1 * s, top, 2.6 * s, 1.3 * s, hx, hz, Y + h, s * 0.6, rc);
    if (n < 2) { var gp = P(0, Y + h + 0.6 * s, -hz - 6 * s), gt = P(0, Y + h + 8 * s, -hz - 3 * s); japan_poly(o, [[gp[0] - 6 * s, gp[1] - 1 * s], gt, [gp[0] + 6 * s, gp[1] - 1 * s]], K('#F6F2EA')); japan_path(o, [[gp[0] - 7.4 * s, gp[1] - 0.2 * s], gt, [gp[0] + 7.4 * s, gp[1] - 0.2 * s]], K('#2C3044'), 1.2 * s); }
    else { o.fillStyle = K('#E2B04A'); [P(-3 * s, top, -1 * s), P(3 * s, top, -1 * s)].forEach(function (p) { o.beginPath(); o.ellipse(p[0], p[1] - 1.4 * s, 0.9 * s, 1.6 * s, 0, 0, 7); o.fill(); }); }
  }); }

// the drum bridge over the river
function japan_bridgeGeo(B) { var S = B.S; return {Dw: 15 * S, kx: 0.32, ky: 0.46, T: 6 * S, RH: 13 * S, WL: -4 * S}; }
function japan_paintBridge(o, B, dk, shadow) {
  var S = B.S, x0 = B.x0, bL = B.x1 - B.x0, y0 = B.y, ah = B.ah, G = japan_bridgeGeo(B), Dw = G.Dw, kx = G.kx, ky = G.ky, T = G.T, RH = G.RH, WL = G.WL, K = japan_tone(dk, 0), i, u, a, b;
  var RED = '#DA452E', Yf = function (u) { return ah * (1 - Math.pow(2 * u - 1, 2)); };
  var Q = function (X, Y, Z) { return [x0 + X + Z * kx, y0 - Y - Z * ky]; }, U = function (u, dy, Z) { return Q(bL * u, Yf(u) + dy, Z); };
  var n = 48, PU = [0.13, 0.25, 0.37, 0.5, 0.63, 0.75, 0.87], RU = [];
  for (i = 0; i <= 14; i++) RU.push(0.025 + i / 14 * 0.95);
  if (shadow) {
    var sp = function (u, dy, Z) { var Y = Yf(u) + dy; return Q(bL * u + Y * 0.3, WL, Z - Y * 0.5); }, A = [], Bk = [];
    for (i = 0; i <= n; i++) { A.push(sp(i / n, 0, 0)); Bk.unshift(sp(i / n, 0, Dw)); } o.fillStyle = dk ? 'rgba(4,4,24,0.3)' : 'rgba(24,46,90,0.2)'; japan_poly(o, A.concat(Bk)); o.fill();
    o.strokeStyle = o.fillStyle; o.lineWidth = 1.6 * S; A = []; for (i = 0; i <= n; i++) A.push(sp(0.02 + i / n * 0.96, RH, 0)); japan_path(o, A); o.stroke();
    o.lineWidth = 1.2 * S; o.beginPath(); RU.forEach(function (u) { var a = sp(u, 0, 0), b = sp(u, RH, 0); o.moveTo(a[0], a[1]); o.lineTo(b[0], b[1]); }); o.stroke(); }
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
  var gA = [], gB = [], gs = 3.4 * S; for (i = 0; i <= n; i++) { u = i / n; gA.push(U(u, -T, 0)); gB.unshift(Q(bL * u, Math.max(WL, Yf(u) - T - gs), 0.8 * S)); }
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
  var bm = [], bb = []; for (i = 0; i <= n; i++) { bm.push(U(i / n, 0, 0)); bb.unshift(U(i / n, -T, 0)); } japan_poly(o, bm.concat(bb), K(RED));
  o.save(); japan_poly(o, bm.concat(bb)); o.clip(); var gb = o.createLinearGradient(x0, 0, x0 + bL, 0); gb.addColorStop(0, 'rgba(255,230,200,0.12)'); gb.addColorStop(0.5, 'rgba(0,0,0,0)'); gb.addColorStop(1, 'rgba(40,0,10,0.18)'); o.fillStyle = gb; o.fill(); o.restore();
  japan_path(o, bm, K('#F48A6A', dk ? 0.2 : 0), 0.7 * S); japan_path(o, bb.slice().reverse().map(function (p) { return [p[0], p[1] - 0.3 * S]; }), K('#7A2418'), 0.6 * S);
  o.fillStyle = K('#C8963A', 0.1); for (i = 0; i <= 8; i++) { u = 0.04 + i / 8 * 0.92; var cp = U(u, -T * 0.5, -0.1 * S); o.fillRect(cp[0] - 1.1 * S, cp[1] - T * 0.42, 2.2 * S, T * 0.84); }
  rail(-0.2 * S, K(RED), K(RED, 0.3), K('#C8963A', 0.05), K('#F48A6A', dk ? 0.2 : 0)); }

// the town: rows of houses from the back (small, hazy) to the front, trees among them
function japan_paintTown(o, T, dk, W, H, S, ph, which, out) {
  var rows = T.rows, items = [], wins = [], lamps = [], cast = T.castle, ROOFS = ['#59627A', '#535C74', '#5E667C', '#4F5870', '#6A6670'];
  var sh = function (hz) { return dk ? 'rgba(6,6,26,' + (0.3 * (1 - hz)).toFixed(3) + ')' : 'rgba(40,40,80,' + (0.2 * (1 - hz)).toFixed(3) + ')'; };
  var take = function (wb, lb) { var m = items.length - 1; wb.forEach(function (w) { w.n = m; wins.push(w); }); (lb || []).forEach(function (l) { l.n = m; lamps.push(l); }); };
  var firstHouse = function (rr) { var sc = S * (0.5 + rr * (ph ? 0.15 : 0.13)), yb = H * rows[rr], px0 = T.tx0 + (rr % 2) * 18 * sc - rr * W * 0.02;
    for (var pn = 0; px0 < W + 40; pn++) { var phw = (34 + hash(rr * 40 + pn) * 26) * sc;
      if (!(rr === 0 && px0 + phw > cast[0] - 34 * S && px0 < cast[0] + 44 * S) && yb < japan_yAt(T.Urev, px0 + phw / 2) - 4 && yb < japan_yAt(T.Urev, px0 - 4) - 2 && !(px0 < T.hx1 && yb < japan_yAt(T.HL, px0 + phw / 2) + 8) && !T.hillT.some(function (c) { return Math.abs(px0 + phw / 2 - c[0]) < c[2] * 1.05 + phw * 0.4 && yb < c[1] + c[2] * 0.35; }) && hash(rr * 40 + pn + 0.3) >= 0.18 && hash(rr * 40 + pn + 0.4) >= 0.14) return px0;
      px0 += phw + (6 + hash(rr * 9 + pn) * 16) * sc; }
    return W + 40; };
  rows.forEach(function (ry, r) { var sc = S * (0.5 + r * (ph ? 0.15 : 0.13)), yb = H * ry, xx = T.tx0 + (r % 2) * 18 * sc - r * W * 0.02, n = 0, hz = Math.max(0, 0.42 - r * 0.11);
    if ((which === 'back') !== (yb <= T.kp[1] + 2)) return;
    var K = japan_tone(dk, hz);
    var gap0 = function (n2) { return (6 + hash(r * 9 + n2) * 16) * sc; }, AL = {};
    var stOK = function (x2, y2) { return y2 + 1 < japan_yAt(T.Urev, x2) - 3 * sc && !(x2 < T.hx1 && y2 < japan_yAt(T.HL, x2) + 8) && !T.hillT.some(function (c) { return Math.abs(x2 - c[0]) < c[2] * 1.1 && y2 < c[1] + c[2] * 0.6; }); };
    if (r > 0) { var yP0 = H * rows[r - 1], cand = []; for (var cx0 = xx, cn = 0; cx0 < W + 40; cn++) { var chw = (34 + hash(r * 40 + cn) * 26) * sc, cgx = cx0 + chw + gap0(cn) / 2;
        if (cgx > Math.max(firstHouse(r), firstHouse(r - 1)) + 16 * sc && stOK(cgx - 12 * sc, yb) && stOK(cgx + 12 * sc, yb) && stOK(cgx - 12 * sc, yP0 + (yb - yP0) * 0.42) && stOK(cgx + 12 * sc, yP0 + (yb - yP0) * 0.42)) cand.push(cn); cx0 += chw + gap0(cn); }
      if (cand.length > 1) { AL[cand[Math.floor(cand.length / 3)]] = 1; AL[cand[Math.floor(cand.length * 2 / 3)]] = 1; } }
    var alleyAt = function (n2) { return !!AL[n2]; }, gapAt = function (n2) { return gap0(n2) + (alleyAt(n2) ? 22 * sc : 0); };
    var gapY = H * ((rows[r + 1] || ry + 0.034) - ry), stH = gapY * 0.42, top = [], bot = [];
    var sx0 = W + 40; for (var px0 = xx, pn = 0; px0 < W + 40 && sx0 > W; pn++) { var phw = (34 + hash(r * 40 + pn) * 26) * sc;
      if (!(r === 0 && px0 + phw > cast[0] - 34 * S && px0 < cast[0] + 44 * S) && yb < japan_yAt(T.Urev, px0 + phw / 2) - 4 && yb < japan_yAt(T.Urev, px0 - 4) - 2 && !(px0 < T.hx1 && yb < japan_yAt(T.HL, px0 + phw / 2) + 8) && !T.hillT.some(function (c) { return Math.abs(px0 + phw / 2 - c[0]) < c[2] * 1.05 + phw * 0.4 && yb < c[1] + c[2] * 0.35; }) && hash(r * 40 + pn + 0.3) >= 0.18 && hash(r * 40 + pn + 0.4) >= 0.14) sx0 = px0 + 2 * sc;
      px0 += phw + gapAt(pn); }
    for (var sx = sx0; sx < W + 40; sx += 6) { var bk = japan_yAt(T.Urev, sx) - 3 * sc; if (yb + 1 > bk || (sx < T.hx1 && yb < japan_yAt(T.HL, sx) + 8) || T.hillT.some(function (c) { return Math.abs(sx - c[0]) < c[2] * 1.1 && yb < c[1] + c[2] * 0.6; })) { if (top.length > 1) japan_poly(o, top.concat(bot), K('#D8CCB2')); top = []; bot = []; continue; }
      top.push([sx, yb - 4 * sc]); bot.unshift([sx, Math.min(yb + stH, bk)]); }
    if (top.length > 1) japan_poly(o, top.concat(bot), K('#D8CCB2'));
    if (r > 0) { var yP = H * rows[r - 1], stP = (yb - yP) * 0.42, scP = S * (0.5 + (r - 1) * (ph ? 0.15 : 0.13));
      for (var ax = xx, an = 0; ax < W + 40; an++) { var ahw = (34 + hash(r * 40 + an) * 26) * sc, agap = gapAt(an), gx = ax + ahw + agap * 0.58, aw = Math.min(agap * 0.5, 13 * sc);
        if (alleyAt(an) && gx > sx0 && stOK(gx - aw, yb) && stOK(gx + aw, yb) && stOK(gx - aw, yP + stP) && stOK(gx + aw, yP + stP))
          japan_poly(o, [[gx - aw / 2, yb + 1 * sc], [gx + aw / 2, yb + 1 * sc], [gx + aw * 0.4, yP + stP - 1 * scP], [gx - aw * 0.4, yP + stP - 1 * scP]], K('#D8CCB2'));
        ax += ahw + agap; } }
    if (which === 'front' && r === rows.length - 1) {
      var bxF = T.bridgeX + 4 * S, byF = T.bridgeY, lx0 = bxF - (ph ? 40 : 70) * S, lyT = yb + stH * 0.5, wl = function (u) { return (9 + 9 * u) * S; }, L1 = [], L2 = [];
      for (var u = 0; u <= 1.001; u += 0.1) { var lx = lx0 + (bxF - lx0) * (u * u * (3 - 2 * u)), ly = lyT + (byF - lyT) * u; L1.push([lx - wl(u) / 2, ly]); L2.unshift([lx + wl(u) / 2, ly]); }
      japan_poly(o, L1.concat(L2), K('#D8CCB2')); }
    if (r === 0) { var cs = S * (ph ? 0.55 : 0.78), wb = []; japan_castle(o, japan_tone(dk, hz + 0.06), sh(hz), cast[0], cast[1], cs, wb); items.push({box: [cast[0] - 32 * cs, cast[1] - 58 * cs, cast[0] + 44 * cs, cast[1]]}); take(wb); }
    while (xx < W + 40) { var hw = (34 + hash(r * 40 + n) * 26) * sc, hh = (18 + hash(r * 40 + n + 0.5) * 8) * sc, two = hash(r * 40 + n + 0.7) < 0.32, kura = hash(r * 40 + n + 0.9) < 0.12, gap = gapAt(n);
      var nearCastle = r === 0 && xx + hw > cast[0] - 34 * S && xx < cast[0] + 44 * S;
      if (!nearCastle && yb < japan_yAt(T.Urev, xx + hw / 2) - 4 && yb < japan_yAt(T.Urev, xx - 4) - 2 && !(xx < T.hx1 && yb < japan_yAt(T.HL, xx + hw / 2) + 8)) {
        var cx = xx + hw / 2, yb2 = yb - hash(r * 40 + n + 0.8) * 3 * sc;
        if (T.hillT.some(function (c) { return Math.abs(cx - c[0]) < c[2] * 1.05 + hw * 0.4 && yb < c[1] + c[2] * 0.35; })) { xx += hw + gap; n++; continue; }
        if (hash(r * 40 + n + 0.3) < 0.18) { japan_tree(o, K, cx, yb2, hh * 0.85, false, sh(hz)); items.push({box: [cx - hh, yb2 - hh * 1.9, cx + hh, yb2]}); }
        else if (hash(r * 40 + n + 0.4) < 0.14) { japan_tree(o, K, cx, yb2, hh * 0.8, true, sh(hz)); items.push({box: [cx - hh, yb2 - hh * 1.8, cx + hh, yb2]}); }
        else { var wb2 = [], lb = [], box = japan_house(o, K, sh(hz), {x: xx, yb: yb2, w: hw, hh: hh, sc: sc, two: two, kura: kura, hip: !kura && hash(r * 40 + n + 0.6) < 0.32, seed: r * 97 + n, roof: ROOFS[Math.floor(hash(r * 13 + n * 3.7) * ROOFS.length)]}, wb2, lb, dk);
          items.push({box: box}); take(wb2, lb); }
      }
      xx += hw + gap; n++; }
  });
  if (which === 'front') { var K0 = japan_tone(dk, 0), bx = T.bank, tea = T.tea;
    for (var x = bx[0]; x < Math.min(bx[1], T.bridgeX - ((ph ? 40 : 70) + 22) * S); x += (ph ? 20 : 30) * S) { if (Math.abs(x - tea[0] + 22 * S) < 52 * S) continue; var by = japan_yAt(T.Urev, x) - 4 * S, tr = (9 + hash(x) * 7) * S;
      if (by < H * 0.95) { japan_tree(o, K0, x, by + tr * 0.1, tr, hash(x + 1) < 0.35, sh(0)); items.push({box: [x - tr * 1.3, by - tr * 2, x + tr * 1.3, by]}); } }
    if (tea[1] > H * 0.7) { var wb3 = [], lb3 = [], tb = japan_house(o, K0, sh(0), {x: tea[0] - 60 * S, yb: tea[1] + 10 * S, w: 76 * S, hh: 26 * S, sc: S * 1.45, hip: true, tea: true, seed: 5, roof: '#56607A'}, wb3, lb3, dk);
      items.push({box: tb}); take(wb3, lb3);
      var px = tea[0] - 76 * S, py = tea[1] + 12 * S; o.fillStyle = sh(0); o.beginPath(); o.ellipse(px + 6 * S, py, 14 * S, 2.6 * S, 0, 0, 7); o.fill();
      japan_poly(o, [[px - 8 * S, py - 4 * S], [px + 8 * S, py - 4 * S], [px + 10 * S, py - 6 * S], [px - 6 * S, py - 6 * S]], K0('#E04A34')); japan_poly(o, [[px - 8 * S, py - 4 * S], [px + 8 * S, py - 4 * S], [px + 8 * S, py - 2.6 * S], [px - 8 * S, py - 2.6 * S]], K0('#A8301E'));
      o.fillStyle = K0('#3A2A24'); o.fillRect(px - 7 * S, py - 2.6 * S, 1 * S, 2.6 * S); o.fillRect(px + 6 * S, py - 2.6 * S, 1 * S, 2.6 * S);
      japan_path(o, [[px + 2 * S, py - 3 * S], [px + 3 * S, py - 26 * S]], K0('#4A3A30'), 0.8 * S);
      o.fillStyle = K0('#E04A34'); o.beginPath(); o.moveTo(px - 12 * S, py - 21 * S); o.quadraticCurveTo(px + 3 * S, py - 33 * S, px + 18 * S, py - 21 * S); o.quadraticCurveTo(px + 3 * S, py - 24 * S, px - 12 * S, py - 21 * S); o.fill();
      o.fillStyle = K0('#E04A34', 0.3); o.beginPath(); o.moveTo(px + 3 * S, py - 27.6 * S); o.quadraticCurveTo(px + 12 * S, py - 25 * S, px + 18 * S, py - 21 * S); o.quadraticCurveTo(px + 8 * S, py - 23.4 * S, px + 3 * S, py - 23 * S); o.fill(); } }
  var hid = function (p) { var cx = p[0] + (p[2] || 0) / 2, cy = p[1] + (p[3] || 0) / 2; for (var j = p.n + 1; j < items.length; j++) { var b = items[j].box; if (cx > b[0] && cx < b[2] && cy > b[1] && cy < b[3]) return true; } return false; };
  wins.forEach(function (w) { if (!hid(w)) out.wins.push(w); }); lamps.forEach(function (l) { if (!hid(l)) out.lamps.push(l); }); }

// Japan
ENGINES.japan = function (A, v, dk) {
  var W = v.bw, H = v.bh, ph = !v.desk, S = A.S, C = A.C, M = A.moon, F = A.fuji, T0 = -99, i, gust = 0;
  var hx = japan_ctx();
  var skyClip = new Path2D(), hp = A.horizon; skyClip.moveTo(hp[0][0], -60); hp.forEach(function (p) { skyClip.lineTo(p[0], p[1]); }); skyClip.lineTo(hp[hp.length - 1][0], -60); skyClip.closePath();
  var pt = A.ptop; skyClip.rect(pt[0], pt[1], pt[2] - pt[0], pt[3] - pt[1]);
  var river = new Path2D(japan_pg(A.river)), snow = new Path2D(japan_pg(F.snow)), fuji = new Path2D(japan_pg(F.body.concat([[F.body[F.body.length - 1][0], F.base], [F.body[0][0], F.base]])));
  var glowM = japan_rg(dk ? 'rgba(255,236,200,0.5)' : 'rgba(255,255,255,0.4)', [0.3, 0.22]), winG = japan_rg('rgba(255,196,110,0.55)', [0.35, 0.3]), lanG = japan_rg(dk ? 'rgba(255,170,90,0.75)' : 'rgba(255,200,140,0.4)', [0.3, 0.3]);
  var moonSpr = japan_sprite(M[2] * 2.2, M[2] * 2.2, 2, function (o) { var r = M[2], g = o.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r); g.addColorStop(0, '#FFFFF6'); g.addColorStop(0.75, '#FFF2D0'); g.addColorStop(1, '#F4DCA4'); o.fillStyle = g; o.beginPath(); o.arc(0, 0, r, 0, 7); o.fill();
    o.fillStyle = 'rgba(214,190,140,0.3)'; [[-0.3, -0.2, 0.2], [0.28, 0.22, 0.16], [0.05, -0.45, 0.1], [-0.15, 0.42, 0.12]].forEach(function (q) { o.beginPath(); o.arc(q[0] * r, q[1] * r, q[2] * r, 0, 7); o.fill(); }); });
  var CLD = japan_sprite(240, 56, 1.5, function (o) { o.fillStyle = dk ? 'rgba(150,146,200,0.75)' : 'rgba(255,255,255,0.9)'; [[-80, 8, 44, 10], [-26, 0, 54, 16], [34, 4, 50, 13], [88, 10, 28, 7], [0, 12, 100, 8]].forEach(function (q) { o.beginPath(); o.ellipse(q[0], q[1], q[2], q[3], 0, 0, 7); o.fill(); });
    o.fillStyle = dk ? 'rgba(220,200,240,0.3)' : 'rgba(255,236,242,0.7)'; o.beginPath(); o.ellipse(-20, -8, 44, 5, 0, 0, 7); o.fill(); });
  var clouds = [0, 1, 2].map(function (k) { return {x: F.x - F.bw * 0.8 + hash(k + 3) * F.bw * 1.8, y: F.top + F.hf * (0.32 + k * 0.1), s: (ph ? 0.6 : 1) * (0.75 + hash(k + 7) * 0.5), v: (5 + hash(k + 5) * 6) * (ph ? 0.6 : 1)}; });
  var BR = A.branch, flowerCols = dk ? ['#D896BA', '#E8B0CC', '#C47EA8'] : ['#F7B4C8', '#FFD0DE', '#F29CB8'];
  function branchSprite(len, seed) { var sc = 2;
    return japan_sprite(len * 2.3, len * 1.0, sc, function (o) { o.translate(-len * 1.15, -len * 0.3);
      o.fillStyle = C.trunk; o.strokeStyle = C.trunk; o.lineCap = 'round';
      var limb = function (x0, y0, x1, y1, w0, w1, b) { var n = 12; for (var k = 0; k < n; k++) { var u = k / n, u2 = (k + 1) / n, bx = Math.sin(Math.PI * u) * b, bx2 = Math.sin(Math.PI * u2) * b; o.lineWidth = w0 + (w1 - w0) * u; o.beginPath(); o.moveTo(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + bx); o.lineTo(x0 + (x1 - x0) * u2, y0 + (y1 - y0) * u2 + bx2); o.stroke(); } };
      limb(0, 0, len, len * 0.2, 16 * S, 3 * S, -len * 0.06); var on = function (u) { return len * (0.2 * u - 0.06 * Math.sin(Math.PI * u)); };
      limb(len * 0.35, on(0.35), len * 0.6, len * 0.32, 7 * S, 2 * S, len * 0.03); limb(len * 0.6, on(0.6), len * 0.85, len * 0.05, 5 * S, 1.6 * S, -len * 0.02); limb(len * 0.2, on(0.2), len * 0.32, len * 0.24, 5 * S, 1.6 * S, 4 * S);
      var spots = [[0.5, 0.17], [0.62, 0.3], [0.75, 0.2], [0.9, 0.2], [0.82, 0.07], [0.38, 0.12], [0.28, 0.2], [0.55, 0.08], [0.98, 0.21], [0.68, 0.12]];
      spots.forEach(function (q, n) { var cx = len * q[0], cy = len * q[1]; for (var k = 0; k < 9; k++) { var a = hash(seed + n * 9 + k) * 6.28, d = hash(seed + n * 5 + k * 3) * 16 * S; japan_flower(o, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7, (6 + hash(seed + k + n) * 4) * S, a, flowerCols[k % 3], dk ? '#8A3A60' : '#D0507A'); } });
 for (var k = 0; k < 14; k++) { var sp = spots[k % spots.length], la = hash(seed + k * 7) * 6.28, ld = (8 + hash(seed + k * 3) * 8) * S; o.fillStyle = dk ? '#5A6A40' : '#8AB860'; o.save(); o.translate(len * sp[0] + Math.cos(la) * ld, len * sp[1] + Math.sin(la) * ld * 0.7); o.rotate(la); o.beginPath(); o.ellipse(4 * S, 0, 4 * S, 1.8 * S, 0, 0, 7); o.fill(); o.restore(); }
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
  var K = A.koi, koiCols = [['#2E2E3E', '#E8E4F0'], ['#D8402E', '#FFE0D0'], ['#3A78C8', '#E0F0FF']];
  function carp(c, x, y, L, hgt, cols, t, ph3) { var n = 14, up = [], lo = [], k;
    for (k = 0; k <= n; k++) { var u = k / n, wv = Math.sin(t * 4.4 - u * 5 + ph3) * hgt * 0.45 * u + u * hgt * 0.5 * (0.6 + 0.4 * Math.sin(t * 0.7 + ph3)), w = hgt * 0.5 * (1 - 0.25 * u) * (0.85 + 0.15 * Math.sin(t * 6 - u * 7 + ph3)); up.push([x + u * L, y + wv - w]); lo.unshift([x + u * L, y + wv + w]); }
    var tw = Math.sin(t * 4.4 - 5 + ph3) * hgt * 0.45 + hgt * 0.5, tx = x + L;
    c.fillStyle = cols[0]; c.beginPath(); c.moveTo(up[0][0], up[0][1]); up.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.lineTo(tx + hgt * 0.5, y + tw - hgt * 0.7); c.lineTo(tx + hgt * 0.15, y + tw); c.lineTo(tx + hgt * 0.5, y + tw + hgt * 0.7); lo.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.closePath(); c.fill();
    c.strokeStyle = cols[1]; c.globalAlpha = 0.55; c.lineWidth = Math.max(0.8, hgt * 0.08); c.beginPath(); for (k = 3; k < n; k += 2) { c.moveTo(up[k][0], up[k][1] + hgt * 0.2); c.quadraticCurveTo(up[k][0] + hgt * 0.25, (up[k][1] + lo[n - k][1]) / 2, lo[n - k][0], lo[n - k][1] - hgt * 0.2); } c.stroke(); c.globalAlpha = 1;
    c.fillStyle = cols[1]; c.beginPath(); c.arc(x + hgt * 0.45, y - hgt * 0.05, hgt * 0.26, 0, 7); c.fill(); c.fillStyle = '#1A1820'; c.beginPath(); c.arc(x + hgt * 0.45, y - hgt * 0.05, hgt * 0.13, 0, 7); c.fill();
    c.strokeStyle = cols[1]; c.lineWidth = Math.max(1, hgt * 0.1); c.beginPath(); c.moveTo(x + 0.5, y - hgt * 0.5); c.lineTo(x + 0.5, y + hgt * 0.5); c.stroke(); }
  function koinobori(c, t) { var x = K[0], y0 = K[1], h = K[2], s = h / 120;
    c.strokeStyle = dk ? '#2A2830' : '#5A4A40'; c.lineWidth = 2.4 * s; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 - h); c.stroke();
    c.fillStyle = '#E6B23A'; c.beginPath(); c.arc(x, y0 - h - 3 * s, 3 * s, 0, 7); c.fill();
    c.save(); c.translate(x, y0 - h + 3 * s); c.rotate(t * 3); c.strokeStyle = '#E6B23A'; c.lineWidth = 1.2 * s; for (var k = 0; k < 4; k++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(-5 * s, 0); c.lineTo(5 * s, 0); c.stroke(); } c.restore();
    ['#3A78C8', '#F2F2F2', '#D8402E', '#F2C23A', '#3A9A5A'].forEach(function (col, k) { c.strokeStyle = col; c.lineWidth = 2.4 * s; c.beginPath(); for (var j = 0; j <= 10; j++) { var u = j / 10, xx = x + u * 34 * s, yy = y0 - h + 9 * s + k * 2.3 * s + Math.sin(t * 5 - u * 6 + k * 0.3) * 3 * s * u + u * 4 * s; if (j) c.lineTo(xx, yy); else c.moveTo(xx, yy); } c.stroke(); });
    carp(c, x + 1, y0 - h + 26 * s, 46 * s, 12 * s, koiCols[0], t, 0); carp(c, x + 1, y0 - h + 46 * s, 38 * s, 10 * s, koiCols[1], t, 1.1); carp(c, x + 1, y0 - h + 63 * s, 31 * s, 8 * s, koiCols[2], t, 2.3); }
  var DK = Math.min(3, Math.max(1, (typeof window !== 'undefined' && window.devicePixelRatio) || 1)), HS = A.hills, TN = A.town, lit = {wins: [], lamps: []}, litB, pagLights = [];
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
    o.save(); o.clip(skyClip, 'evenodd'); o.clip(notF, 'evenodd'); o.clip(above1); sideFaces(HS.rg, H * 0.12, dk ? 'rgba(8,8,36,0.3)' : 'rgba(60,80,150,0.2)', dk ? 'rgba(150,150,220,0.1)' : 'rgba(255,255,255,0.22)'); o.restore();
    o.save(); o.clip(skyClip, 'evenodd'); o.clip(below1); var gh = o.createLinearGradient(0, H * 0.48, 0, HS.gy); gh.addColorStop(0, dk ? 'rgba(140,150,220,0.08)' : 'rgba(255,255,240,0.16)'); gh.addColorStop(1, dk ? 'rgba(4,6,24,0.16)' : 'rgba(30,70,60,0.12)'); o.fillStyle = gh; o.fillRect(-60, 0, W + 120, H);
    var rr = japan_rs(77); for (var x = -40; x < W + 40; x += (ph ? 9 : 13) * S) { var y0 = japan_yAt(f1, x) + 5 * S, y1 = japan_yAt(f2, x) + 6 * S; if (y1 < y0 + 4 * S) continue; var y = y0 + rr() * (y1 - y0), r = (3 + rr() * 2.4) * S * (0.7 + 0.5 * (y - y0) / Math.max(1, y1 - y0));
      o.fillStyle = dk ? 'rgba(6,8,28,0.18)' : 'rgba(30,70,60,0.18)'; o.beginPath(); o.ellipse(x + r * 0.35, y + r * 0.2, r * 1.2, r * 0.85, 0, 0, 7); o.ellipse(x - r * 0.9, y + r * 0.45, r * 0.8, r * 0.6, 0, 0, 7); o.fill();
      o.fillStyle = dk ? 'rgba(120,130,200,0.08)' : 'rgba(230,245,220,0.26)'; o.beginPath(); o.ellipse(x - r * 0.35, y - r * 0.3, r * 0.7, r * 0.5, 0, 0, 7); o.fill(); } o.restore();
    var band = new Path2D(japan_pg(f2.concat([[f2[f2.length - 1][0], HS.gy], [f2[0][0], HS.gy]]))), notHill = new Path2D(); notHill.rect(-200, -200, W + 400, H + 400); notHill.addPath(hillP);
    o.save(); o.clip(band); o.clip(notHill, 'evenodd'); f2.forEach(function (p) { o.fillStyle = dk ? 'rgba(4,6,24,0.16)' : 'rgba(20,60,50,0.18)'; o.beginPath(); o.ellipse(p[0] + 4 * S, p[1] + 5 * S, 5.6 * S, 5 * S, 0, 0, 7); o.fill();
      o.fillStyle = dk ? 'rgba(120,130,200,0.08)' : 'rgba(230,245,220,0.24)'; o.beginPath(); o.ellipse(p[0] - 2.6 * S, p[1] + 2.4 * S, 3 * S, 2.2 * S, 0, 0, 7); o.fill(); }); o.restore();
    o.globalCompositeOperation = 'destination-out'; o.fillStyle = '#000'; o.fill(new Path2D(HS.occ)); o.globalCompositeOperation = 'source-over'; });
  var PG = A.pagoda, ps = PG.s, pagSpr = japan_deco(PG.x - 92 * ps, A.ptop[1] - 8 * ps, 260 * ps, PG.y - A.ptop[1] + 26 * ps, DK, function (o) { japan_paintPagoda(o, PG, dk, hillP, pagLights); });
  var BRG = A.bridge; TN.bridgeX = BRG[0]; TN.bridgeY = BRG[2];
  var tx0 = Math.min(TN.tx0 - W * 0.12, TN.bank[0]) - 60 * S, ty0 = H * TN.rows[0] - 120 * S;
  var townB = japan_deco(tx0, ty0, W + 60 - tx0, TN.kp[1] + 14 - ty0, DK, function (o) { japan_paintTown(o, TN, dk, W, H, S, ph, 'back', lit); });
  litB = lit.wins.length; var litL = lit.lamps.length;
  var townF = japan_deco(tx0, ty0, W + 60 - tx0, H * 0.97 - ty0, DK, function (o) { japan_paintTown(o, TN, dk, W, H, S, ph, 'front', lit); });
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
  function glows(c, t, list) { c.save(); c.globalCompositeOperation = 'lighter'; list.forEach(function (w) { var on = japan_ease((t - w[4] * 8) / 1.2) * (w[4] < 0.85 ? 1 : 0) * (Math.sin(t * 0.07 + w[4] * 90) > 0.93 ? 0.15 : 1); if (on <= 0) return;
      c.fillStyle = 'rgba(255,190,100,' + (0.55 * on) + ')'; c.fillRect(w[0], w[1], w[2], w[3]); japan_dot(c, winG, w[0] + w[2] / 2, w[1] + w[3] / 2, Math.max(w[2], w[3]) * 1.6, on * 0.5); }); c.restore(); }
  function lamps(c, t, list) { c.save(); c.globalCompositeOperation = 'lighter'; list.forEach(function (l, k) { japan_dot(c, lanG, l[0], l[1], l[2] * 6, 0.5 + 0.2 * flick(t, k * 1.3)); c.fillStyle = 'rgba(255,170,90,0.6)'; c.beginPath(); c.ellipse(l[0], l[1], l[2] * 0.7, l[2] * 0.9, 0, 0, 7); c.fill(); }); c.restore(); }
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
        ca.save(); ca.globalCompositeOperation = 'lighter'; japan_dot(ca, glowM, M[0], my, M[2] * 4, 0.55 + 0.05 * Math.sin(tt * 0.6)); ca.restore();
        ca.drawImage(moonSpr, M[0] - moonSpr.w / 2, my - moonSpr.h / 2, moonSpr.w, moonSpr.h); }
      if (glowK > 0) { ca.save(); ca.clip(aboveHills); ca.globalAlpha = glowK * (dk ? 0.42 : 0.55); var gg = ca.createLinearGradient(0, F.top, 0, F.ys + F.hf * 0.16); gg.addColorStop(0, 'rgba(255,120,150,0.75)'); gg.addColorStop(0.5, 'rgba(255,150,170,0.5)'); gg.addColorStop(1, 'rgba(255,190,200,0.15)'); ca.fillStyle = gg; ca.fill(snow); ca.globalAlpha = glowK * (dk ? 0.14 : 0.18); ca.fillStyle = '#F08AA6'; ca.fill(fuji); ca.restore(); }
      clouds.forEach(function (c) { ca.drawImage(CLD, c.x - 120 * c.s, c.y - 28 * c.s, 240 * c.s, 56 * c.s); });
      ca.restore();
      cranes.forEach(function (c) { var y = c.y + Math.sin(c.x * 0.01 + c.ph) * 10 * S, fl = Math.sin(tt * 4.2 + c.ph); japan_crane(ca, c.x, y, c.s, fl, dk); });
      deco(ca, pagSpr); if (dk) pagLights.forEach(function (l) { ca.save(); ca.globalCompositeOperation = 'lighter'; japan_dot(ca, lanG, l[0], l[1], l[2], 0.45 + 0.1 * flick(tt, 3)); ca.restore(); });
      deco(ca, townB); if (dk) { glows(ca, t, lit.wins.slice(0, litB)); lamps(ca, tt, lit.lamps.slice(0, litL)); }
      koinobori(ca, tt);
      deco(ca, townF); if (dk) { glows(ca, t, lit.wins.slice(litB)); lamps(ca, tt, lit.lamps.slice(litL)); }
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
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, UIC: UIC};
})(),
(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(2 * rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(-2 * rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function pline(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' '; }
function rotp(pts, cx, cy, ang) { var a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(function (p) { return [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]; }); }
function leaf(x, y, len, w, ang) { var pts = [], i; for (i = 0; i <= 12; i++) { var t = i / 12; pts.push([t * len, w * Math.sin(Math.PI * t) * (1 - 0.35 * t)]); } for (i = 11; i > 0; i--) { var u = i / 12; pts.push([u * len, -w * 0.7 * Math.sin(Math.PI * u) * (1 - 0.35 * u)]); } return poly(rotp(pts, x, y, ang)); }
function rect(x, y, w, h) { return 'M' + PT(x, y) + ' h' + n1(w) + ' v' + n1(h) + ' h' + n1(-w) + ' Z '; }
function seg(x1, y1, x2, y2) { return 'M' + PT(x1, y1) + ' L' + PT(x2, y2) + ' '; }
function spread(x0, y0, w, h, cw, ch, rnd, jit) { var nx = Math.max(1, Math.round(w / cw)), ny = Math.max(1, Math.round(h / ch)), gx = w / nx, gy = h / ny, out = []; for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var sh = (j % 2) ? gx * 0.25 : -gx * 0.25; out.push({x: x0 + (i + 0.5) * gx + sh * 0.6 + (rnd() - 0.5) * gx * jit, y: y0 + (j + 0.5) * gy + (rnd() - 0.5) * gy * jit, r: rnd(), q: rnd(), k: rnd(), i: i, j: j}); } return out; }
function E() { return {d: '', c: 'none'}; }
function S() { return {d: '', c: 'none', w: 1}; }
// Fills a..h, then the extra fills i..p (drawn after h, before the strokes), then strokes s and t
function Lay(blur) { return {blur: blur, a: E(), b: E(), c: E(), d: E(), e: E(), f: E(), g: E(), h: E(), i: E(), j: E(), k: E(), l: E(), m: E(), n: E(), o: E(), p: E(), s: S(), t: S()}; }
function add(L, k, d, c) { L[k].d += d; if (c) L[k].c = c; }
function stk(L, k, d, c, w) { L[k].d += d; if (c) L[k].c = c; if (w) L[k].w = w; }

var ANIM = null;
var SCENES = {};


// scenes_b1.js
function pad(x, y, r, a0) { var pts = [[x, y]]; for (var i = 0; i <= 26; i++) { var a = a0 + 0.3 + i / 26 * (Math.PI * 2 - 0.6); pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } return poly(pts); }
function jelly(L, keyBell, keyIn, x, y, r, colB, colIn) { var dome = [], i; for (i = 0; i <= 20; i++) { var a = Math.PI + i / 20 * Math.PI; dome.push([x + r * Math.cos(a), y + r * 0.85 * Math.sin(a)]); } for (i = 0; i <= 16; i++) { var xx = x + r - i / 16 * 2 * r; dome.push([xx, y + r * 0.1 + Math.abs(Math.sin(i / 16 * Math.PI * 4)) * r * 0.12]); } add(L, keyBell, poly(dome), colB); add(L, keyIn, ell(x, y - r * 0.28, r * 0.55, r * 0.4), colIn); }
function italy_area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }
function italy_pg(p) { return p.length < 3 ? '' : poly(italy_area(p) < 0 ? p.slice().reverse() : p); }
function italy_e(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(2 * rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(-2 * rx) + ' 0 Z '; }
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
// a striped beach umbrella
function italy_umb(x, y, r, n) { var A = '', B = '', h = r * 0.55; for (var i = 0; i < n; i++) { var p = [[x, y - h]]; for (var k = 0; k <= 4; k++) { var u = (i + k / 4) / n; p.push([x - r + 2 * r * u, y + Math.sin(Math.PI * u) * h * 0.16 + Math.sin(Math.PI * k / 4) * h * 0.14]); } var s = italy_pg(p); if (i % 2) B += s; else A += s; } return [A, B]; }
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
  o.at = function (x) { return a[ci(x)]; };
  o.min = function (x0, x1) { var i0 = ci(x0 + q / 2), i1 = Math.max(i0, ci(x1 - q / 2)), m = 1e9; for (var i = i0; i <= i1; i++) m = Math.min(m, a[i]); return m; };
  o.vis = function (x0, x1, yb) { return o.min(x0, x1) >= yb - 0.6; };
  o.put = function (x0, x1, tf) { for (var i = ci(x0 + q / 2); i <= ci(x1 - q / 2); i++) { var v = tf(i * q - 80 + q / 2); if (v < a[i]) a[i] = v; } };
  o.band = function (x0, x1, tf, bf) {
    if (x1 - x0 < 0.4) return '';
    var xs = [x0], B = [], any = false, k; for (k = ci(x0) + 1; k <= ci(x1); k++) { var xb = k * q - 80; if (xb > x0 + 0.01 && xb < x1 - 0.01) xs.push(xb); } xs.push(x1);
    for (k = 0; k < xs.length - 1; k++) { var xa = xs[k], xc = xs[k + 1], s = a[ci((xa + xc) / 2)], ta = tf(xa), tc = tf(xc), ba = Math.max(ta, Math.min(bf(xa), s)), bc = Math.max(tc, Math.min(bf(xc), s));
      B.push([xa, ba], [xc, bc]); if (ba - ta > 0.35 || bc - tc > 0.35) any = true; }
    if (!any) return '';
    return italy_pg([[x0, tf(x0)], [x1, tf(x1)]].concat(italy_simp(B.reverse())));
  };
  return o;
}

// Amalfi Coast
var italy_C = {
  L: {coast: '#BCCBE4', head: '#93B5C2', headSh: 'rgba(40,70,110,0.18)', sea: '#2C8EC2', haze: 'rgba(236,246,250,0.55)', deep: 'rgba(16,60,130,0.16)', tower: '#E8E2D4',
    back: '#A4C0BC', cove: '#3EC2D0', shallow: '#86E0DA', rock: '#DEC3A0', veg: '#6FA25C', shade: 'rgba(76,52,96,0.26)', sand: '#F3E7D2', light: '#FFFDF0', shine: 'rgba(255,255,255,0.7)', strata: 'rgba(130,96,70,0.3)',
    white: '#FFF9EE', pink: '#F9B3C0', lemonW: '#FCDC6C', peach: '#FCC495', coral: '#F08A6C', mint: '#B4E4D2', roof: '#D96A48', mshade: 'rgba(86,44,92,0.25)', haze2: 'rgba(226,238,246,0.45)', rail: '#43333E', line: 'rgba(255,255,255,0.85)',
    win: '#4C4262', pure: '#FFFFFF', green: '#2A9A70', leaf: '#4E9450', red: '#E4553C', bougain: '#E2378C', lemon: '#F9CF2E', blue: '#2F70C2', wood: '#7A5A44', foam: 'rgba(255,255,255,0.9)'},
  D: {coast: '#2E3866', head: '#2A3660', headSh: 'rgba(5,8,30,0.32)', sea: '#14295A', haze: 'rgba(120,110,170,0.22)', deep: 'rgba(0,0,20,0.22)', tower: '#4A4E78',
    back: '#28325C', cove: '#1A4670', shallow: '#296488', rock: '#5E5A7C', veg: '#2A4454', shade: 'rgba(8,6,30,0.38)', sand: '#504E68', light: 'rgba(255,246,220,0.95)', shine: 'rgba(200,215,255,0.28)', strata: 'rgba(0,0,15,0.3)',
    white: '#AEB0C8', pink: '#9C7090', lemonW: '#A89374', peach: '#A47E82', coral: '#905A64', mint: '#6E8E98', roof: '#7C4650', mshade: 'rgba(10,8,34,0.42)', haze2: 'rgba(36,40,86,0.42)', rail: '#1B1626', line: 'rgba(255,255,255,0.16)',
    win: '#2C2842', pure: '#C8CCE0', green: '#1E6A58', leaf: '#22423E', red: '#A8423E', bougain: '#A02A6A', lemon: '#FFD27A', blue: '#2C4E8A', wood: '#3A2A2A', foam: 'rgba(200,220,255,0.45)'}
};
SCENES.italy = function (W, H, dk, rnd) {
  var ph = H > W, C = italy_C[dk ? 'D' : 'L'], i, j, k, x, y, S0;
  var far = Lay(1.4), bg = Lay(0), mid = Lay(0), near = Lay(0);
  var S = ph ? 0.78 : Math.max(0.6, Math.min(1.15, H / 820)); S0 = S;
  var hz = H * (ph ? 0.33 : 0.4), yV = H * (ph ? 0.8 : 0.79);
  var sun = [W * (ph ? 0.2 : 0.15), H * (ph ? 0.16 : 0.13), (ph ? 24 : 32) * S], pc = function (v) { return Math.round(v * 1000) / 10 + '%'; };
  var sky = dk ? 'radial-gradient(circle at ' + pc(sun[0] / W) + ' ' + pc(sun[1] / H) + ',rgba(205,215,255,0.34) 0%,rgba(170,170,235,0.12) 9%,rgba(150,150,220,0) 22%),linear-gradient(180deg,#0D1736 0%,#1C2A56 ' + pc(hz / H * 0.55) + ',#45386C ' + pc(hz / H) + ',#2A2850 100%)'
    : 'radial-gradient(circle at ' + pc(sun[0] / W) + ' ' + pc(sun[1] / H) + ',rgba(255,252,234,0.95) 0%,rgba(255,246,214,0.6) 7%,rgba(255,240,205,0) 22%),linear-gradient(180deg,#86C8EE 0%,#BDE3F3 ' + pc(hz / H * 0.55) + ',#FBEBD2 ' + pc(hz / H) + ',#FBEBD2 100%)';
  var F = {a: '', b: '', c: '', d: '', e: '', f: '', g: '', h: ''}, G = {a: '', b: '', c: '', d: '', e: '', f: '', g: '', h: ''}, M = {a: '', b: '', c: '', d: '', e: '', f: '', g: '', h: ''}, N = {a: '', b: '', c: '', d: '', e: '', f: '', g: '', h: ''};
  var fS = '', gS = '', gT = '', mRail = '', mLine = '', nWood = '', nFoam = '';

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

  // far: the coast across the bay, a headland with a watchtower, the sea and its haze
  F.a += italy_pg([[W * 0.12, hz + 2], [W * 0.2, hz - H * 0.022], [W * 0.3, hz - H * 0.03], [W * 0.38, hz - H * 0.018], [W * 0.46, hz - H * 0.024], [W * 0.56, hz + 2]]);
  var hdC = ph ? [[-20, hz - 0.07 * H], [0.08 * W, hz - 0.075 * H], [0.18 * W, hz - 0.05 * H], [0.28 * W, hz - 0.02 * H], [0.36 * W, hz]] : [[-20, hz - 0.11 * H], [0.05 * W, hz - 0.12 * H], [0.1 * W, hz - 0.095 * H], [0.16 * W, hz - 0.062 * H], [0.22 * W, hz - 0.03 * H], [0.27 * W, hz - 0.008 * H], [0.29 * W, hz]];
  var hdP = []; for (x = -20; x <= hdC[hdC.length - 1][0]; x += 7) hdP.push([x, italy_lin(hdC, x, 0) + 2.5 * S * Math.sin(x / 11) + 1.5 * S * Math.sin(x / 5)]);
  F.b += italy_pg(hdP.concat([[hdC[hdC.length - 1][0] + 4, hz + 2], [-20, hz + 2]]));
  for (k = 1; k < hdC.length - 1; k++) { var hp = hdC[k], hq = hdC[k + 1]; F.c += italy_pg(italy_wob([[hp[0] + 2 * S, hp[1] + 4 * S], [hq[0], hq[1] + 3 * S], [hq[0] - 4 * S, hz + 2], [hp[0] + (hq[0] - hp[0]) * 0.55, hz + 2]], 3 * S, 4, rnd)); }
  var twX = hdC[hdC.length - 2][0], twY = italy_lin(hdC, twX, 0); F.g += rect(twX - 3.5 * S, twY - 9 * S, 7 * S, 11 * S) + rect(twX - 4.5 * S, twY - 10.5 * S, 9 * S, 2 * S);
  for (i = 0; i < (ph ? 9 : 18); i++) { var hu = 0.35 + 0.62 * Math.sqrt(rnd()), hx = hdC[1][0] + (hdC[hdC.length - 1][0] - hdC[1][0]) * hu, hyT = italy_lin(hdC, hx, 0), hy = hyT + (hz - hyT) * (0.3 + rnd() * 0.55), hs = (2 + rnd() * 2) * S * (1.2 - hu * 0.4);
    F.g += rect(hx, hy - hs, hs * (1 + rnd() * 0.6), hs); F.c += rect(hx + hs * 1.3, hy - hs, hs * 0.45, hs); }
  F.g += italy_e(W * (ph ? 0.44 : 0.33), hz + 1, 11 * S, 5 * S) + italy_e(W * (ph ? 0.49 : 0.355), hz + 1, 6 * S, 3 * S);
  F.d += rect(-30, hz, W + 60, H - hz + 40);
  var hzP = []; for (x = -30; x <= W + 30; x += 30) hzP.push([x, hz + H * 0.05 + 4 * S * Math.sin(x / 70)]); F.e += italy_pg([[-30, hz]].concat(hzP, [[W + 30, hz]]));
  var dpP = []; for (x = -30; x <= W + 30; x += 30) dpP.push([x, hz + H * 0.12 + 8 * S * Math.sin(x / 90 + 1)]); F.f += italy_pg(dpP.concat([[W + 30, H + 40], [-30, H + 40]]));
  // the back mountain, the sun or moon, stars
  var BM = ph ? [[0.3 * W, hz + 2], [0.38 * W, hz - 0.08 * H], [0.46 * W, 0.15 * H], [0.56 * W, 0.05 * H], [0.7 * W, 0.04 * H], [W + 30, 0.03 * H], [W + 30, hz + 2]]
    : [[0.27 * W, hz + 2], [0.33 * W, hz - 0.1 * H], [0.39 * W, 0.17 * H], [0.46 * W, 0.06 * H], [0.52 * W, 0.01 * H], [0.62 * W, 0.035 * H], [0.72 * W, -0.005 * H], [W + 30, -0.01 * H], [W + 30, hz + 2]];
  G.a += italy_pg(BM);
  G.h += dk ? italy_cres(sun[0], sun[1], sun[2] * 0.8) : italy_c(sun[0], sun[1], sun[2]);
  if (dk) spread(0, 0, W, hz - 10, 34, 30, rnd, 1).forEach(function (c) { if (c.q < 0.32 && Math.hypot(c.x - sun[0], c.y - sun[1]) > sun[2] * 2 && (c.x < Sx(Math.max(c.y, y0)) - 8 || c.y < ridgeY(c.x) - 8) && c.y < italy_lin(BM.slice(0, -1), c.x, 0) - 6) G.h += italy_c(c.x, c.y, 0.5 + c.r * 0.9); });
  for (i = 0; i < (ph ? 16 : 24); i++) { y = hz + 6 + Math.pow(i / (ph ? 16 : 24), 1.3) * (H * 0.5); x = sun[0] + (rnd() - 0.5) * (20 + i * 4) * S; var gl = (6 + rnd() * 12) * S * (0.6 + (y - hz) / H); if (isSea(x + gl, y) && isSea(x - gl, y)) gS += seg(x - gl, y, x + gl, y); }
  spread(0, hz + 10, W, H - hz, ph ? 60 : 90, 22, rnd, 1).forEach(function (c) { if (c.q < 0.4 && isSea(c.x - 20, c.y) && isSea(c.x + 30, c.y)) { var L = (5 + c.r * 14) * S * (0.5 + (c.y - hz) / H); gS += seg(c.x, c.y, c.x + L, c.y); } });

  // the cove: turquoise water round the foot of the hill and in front of the beach
  var y1 = hz + (yE - hz) * (ph ? 0.3 : 0.25), cv = [];
  for (k = 0; k <= 14; k++) { var u = k / 14; cv.push([Sx(y1) + 10 - u * (Sx(y1) + 40), y1 + (H * 0.97 - y1) * Math.pow(u, 1.5) + 8 * S * Math.sin(u * 9)]); }
  G.b += italy_pg([[W + 30, y1]].concat(cv, [[-30, H + 30], [W + 30, H + 30]]));
  var shP = []; for (y = y1 + 6; y < yE; y += 8) shP.push([Sx(y), y]); for (x = xE; x <= W + 30; x += 8) shP.push([x, shoreY(x)]);
  G.c += italy_pg(shP.concat(shP.slice().reverse().map(function (p, q) { return [p[0] - (p[1] < yE ? (5 + 2 * Math.sin(q)) * S : 0), p[1] + (p[1] >= yE - 1 ? (5 + 2 * Math.sin(q * 0.7)) * S : 0)]; })));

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
    G.d += italy_pg(bp); G.g += italy_pg([[bx - r * 0.75, by - r * 0.1], [bx - r * 0.35, by - r * 0.6], [bx + r * 0.15, by - r * 0.62], [bx - r * 0.1, by - r * 0.15]]); G.f += italy_pg([[bx + r * 0.1, by - r * 0.1], [bx + r * 0.5, by - r * 0.55], [bx + r * 0.95, by], [bx + r * 0.6, by + r * 0.3], [bx, by + r * 0.3]]);
    nFoam += 'M' + PT(bx - r * 1.15, by + r * 0.3) + ' Q' + PT(bx, by + r * 0.7) + ' ' + PT(bx + r * 1.15, by + r * 0.3) + ' '; rocks.push([bx, by + r * 0.3, r]); }
  for (x = xE + 4 * S; x < xbL + 12 * S; x += (7 + rnd() * 12) * S) if (rnd() < 0.75) { var th0 = thetaAt(yFoot, x), br = (2.5 + rnd() * 4) * S * (1 - 0.35 * (1 - Math.cos(th0))); boulder(x, shoreY(x) + br * 0.1, br); }
  boulder(xE - 10 * S, yE + 6 * S, 3 * S); boulder(xE + Rr * 0.25, cY(yFoot, xE + Rr * 0.25) + 9 * S, 4.4 * S); boulder(xE + Rr * 0.3, cY(yFoot, xE + Rr * 0.3) + 12 * S, 2.6 * S);
  var bchTop = yV - 1.5 * S, bch = [], bchB = [];
  for (x = xbL; x <= W + 30; x += 8) { var tp0 = Math.min(1, (x - xbL) / (W * 0.08)), sb2 = shoreY(x), tb2 = cY(bchTop, x); bch.push([x, sb2 - (sb2 - tb2) * tp0 * tp0 * (3 - 2 * tp0)]); bchB.push([x, sb2]); }
  G.g += italy_pg(bch.concat(bchB.reverse()));
  spread(xbL, bchTop + 3 * S, W - xbL, yFoot + bH * 0.4 - bchTop, 9 * S, 6 * S, rnd, 1).forEach(function (c) { if (c.y < shoreY(c.x) - 3 * S && c.y > cY(bchTop, c.x) + 4 * S && c.x > xbL + W * 0.05 && c.q < 0.6) gT += seg(c.x, c.y, c.x + (1 + c.r * 1.5) * S, c.y); });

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
  function windowAt(wx, wy, ww, wh, arch, dark) { var sh = arch ? italy_arch(wx, wy, ww, wh) : rect(wx, wy, ww, wh); var lit = dk && !dark && rnd() < 0.62; if (lit) { N.g += sh; wins.push([wx + ww / 2, wy + wh / 2, ww]); } else N.a += sh; }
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
    var sq = Math.max(0.5, o.sq || 1), fh = (ph ? 11 : 12.5) * S * kk, ww = (ph ? 4 : 4.6) * S * kk * sq, wh = (ph ? 6.4 : 7.4) * S * kk, nw = Math.max(1, Math.round((w - 5 * S * kk) / ((ph ? 10.5 : 12) * S * kk * sq))), arch = rnd() < 0.55, shc = rnd() < 0.6 ? (rnd() < 0.3 ? 'h' : 'c') : null, loggia = !o.church && rnd() < 0.12 && w > 30 * S;
    for (var fl = 0; th < 1.2; fl++) { var wy = top + (pitched ? 4.5 : 4) * S * kk + fl * fh; if (wy + wh > base - 2 * S * kk) break;
      var ground = o.row === 0 && th < 0.3 && wy + wh + fh > base - 2 * S;
      if (fl === 0 && loggia && vis(x + 3 * S, x1 - 3 * S, wy + wh + 1)) { var na = Math.max(3, Math.round((w - 6 * S) / (7 * S))), aw = (w - 6 * S) / na; for (i = 0; i < na; i++) windowAt(x + 3 * S + i * aw + aw * 0.12, wy - 1 * S, aw * 0.76, wh + 2 * S, true, true); M.g += band(x + 2 * S, x1 - 2 * S, wy + wh + 1 * S, wy + wh + 1 * S, wy + wh + 2.2 * S, wy + wh + 2.2 * S); if (dk) wins.push([x + w / 2, wy + wh / 2, w * 0.4]); continue; }
      var bal = !ground && th < 0.7 && rnd() < 0.22, flower = rnd() < 0.25, swing = 0;
      for (i = 0; i < nw; i++) { var wx = x + w * (i + 0.5) / nw - ww / 2, pad = shc ? ww * 0.62 : 0.5 * S;
        if (!vis(wx - pad, wx + ww + pad, wy + wh + (flower ? 2.5 * S : 0.6))) continue;
        if (ground && i === 0) { var dw = ww * 1.5, dx2 = x + Math.min(w * 0.3, 10 * S) - dw / 2; if (vis(dx2, dx2 + dw, base)) { if (rnd() < 0.4) N.h += italy_arch(dx2, base - 11 * S, dw, 11 * S); else N.a += italy_arch(dx2, base - 11 * S, dw, 11 * S); continue; } }
        windowAt(wx, wy, ww, wh, arch);
        if (shc) { if (shc === 'c' && swing === 0 && shutA.length < (ph ? 5 : 9) && rnd() < 0.2 && wy > H * (ph ? 0.35 : 0.45)) { shutA.push([wx, wy, ww, wh]); swing = 1; }
          else N[shc] += rect(wx - ww * 0.58, wy, ww * 0.5, wh) + rect(wx + ww * 1.08, wy, ww * 0.5, wh); }
        if (flower && !bal) { N.d += rect(wx - 0.6 * S, wy + wh, ww + 1.2 * S, 1.6 * S); N.f += italy_c(wx + ww * 0.2, wy + wh, 1.2 * S) + italy_c(wx + ww * 0.75, wy + wh - 0.2 * S, 1.3 * S); }
      }
      if (bal) { var bx0 = x + 2.5 * S, bx1 = x1 - 2.5 * S, by = wy + wh + 0.6 * S; if (vis(bx0 - S, bx1 + S, by + 2.5 * S)) {
        mRail += seg(bx0, wy + wh * 0.45, bx1, wy + wh * 0.45); for (var px = bx0; px <= bx1 + 0.1; px += 2.4 * S) mRail += seg(px, wy + wh * 0.45, px, by);
        mLine += seg(bx0 - S, by, bx1 + S, by); M.g += band(bx0 - S, bx1 + S, by + 0.4 * S, by + 0.4 * S, by + 2.4 * S, by + 2.4 * S);
        if (rnd() < 0.6) N.f += italy_bougain(bx0 + 2 * S, wy + wh * 0.5, 3 * S, rnd); if (rnd() < 0.5) N.d += italy_tuft(bx1 - 2.5 * S, wy + wh * 0.55, 1.8 * S, 0.5); } }
      if (fl === 0 && !pitched && th < 0.7 && rnd() < 0.09 && w > 22 * S) { var ax0 = x + 2 * S, ax1 = x1 - 2 * S, ay = wy - 1.5 * S, ah = 5 * S; if (vis(ax0 - 1.5 * S, ax1 + 1.5 * S, ay + ah)) { var ns = Math.max(3, Math.round((ax1 - ax0) / (3.5 * S))), aw2 = (ax1 - ax0) / ns, ac = rnd() < 0.5 ? 'h' : 'e';
        for (i = 0; i < ns; i++) { var s0 = ax0 + i * aw2, sp = italy_pg([[s0, ay], [s0 + aw2, ay], [s0 + aw2 + (i - ns / 2 + 1) * 0.3 * S, ay + ah], [s0 + (i - ns / 2) * 0.3 * S, ay + ah]]); if (i % 2) N.b += sp; else N[ac] += sp; } } }
    }
    if (o.row === 0 && th < 0.3 && rnd() < 0.5 && w > 26 * S) { var aX = x + w * 0.5, aY = base - 13 * S; if (vis(aX - 9 * S, aX + 9 * S, aY + 5 * S)) { var ac2 = rnd() < 0.5 ? 'h' : 'e'; for (i = 0; i < 5; i++) { var sq = italy_pg([[aX - 8 * S + i * 3.2 * S, aY], [aX - 4.8 * S + i * 3.2 * S, aY], [aX - 4.2 * S + i * 3.4 * S, aY + 5 * S], [aX - 7.6 * S + i * 3.4 * S, aY + 5 * S]]); if (i % 2) N.b += sq; else N[ac2] += sq; } } }
    if (rnd() < 0.2 && th < 1) bougainDrape(rnd() < 0.5 ? x + 2.5 * S : x1 - 2.5 * S, top + 2 * S, Math.min(hgt * 0.7, 26 * S));
    if (!pitched && flatVis && th < 0.9) { var rk = rnd(), rcx = x + w * 0.5 + sx * 0.5, rcy = top - sy * 0.5;
      if (rk < 0.18 && w > 22 * S) { var cr = Math.min(w * 0.2, 7 * S); M.a += italy_dome(rcx, rcy + 0.5 * S, cr, cr * 0.8); M.g += italy_domeR(rcx, rcy + 0.5 * S, cr, cr * 0.8); roofTop = Math.min(roofTop, rcy - cr * 0.85); O.put(rcx - cr, rcx + cr, function () { return rcy - cr * 0.6; }); }
      else if (rk < 0.32 && w > 24 * S) { var p0 = x + 4 * S, p1 = x1 - 3 * S, pt = top - sy * 0.3 - 8 * S; nWood += seg(p0, top - 0.5, p0, pt) + seg(p1, top - 0.5, p1, pt) + seg(p0 - 2 * S, pt, p1 + 2 * S, pt); for (var vx = p0; vx < p1; vx += 5 * S) N.d += italy_e(vx + 2 * S, pt - 0.5 * S, 3.4 * S, 2 * S); roofTop = Math.min(roofTop, pt - 2.5 * S); }
      else if (rk < 0.5) { N.d += italy_tuft(x + 4 * S, top - sy * 0.4 - 1.5 * S, 2.2 * S, 0.4); if (rnd() < 0.5) N.f += italy_bougain(x1 - 2 * S, top - sy * 0.6 - 2 * S, 3.4 * S, rnd); }
      if (rk > 0.6 && rk < 0.75 && w > 34 * S && hgt > 2 * fh && ldry.length < 4) ldry.push([x + 3 * S, top + 2.6 * S, w - 6 * S, top + 2.6 * S]); }
    O.put(x, x1 + sx, function (X) { return X < x + sx ? top - (X - x) * sy / sx : top - sy; });
    if (pitched) O.put(x + w * 0.25, x1 + sx * 0.5 - w * 0.25, function () { return roofTop; });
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
  var bells = [], domeA = [0, 0, 1], churchA = [cX, cyB - gap, cw];
  function church() { var ch = gap * 2.1, top = cyB - ch, d = 18 * S, sx = d * 0.8, sy = d * 0.55, x0 = cX - cw / 2, x1 = cX + cw / 2;
    M.c += band(x0, x1, top, top, cyB, cyB) + band(x1, x1 + sx, top, top - sy, cyB, cyB - sy); M.g += band(x1, x1 + sx, top, top - sy, cyB, cyB - sy);
    M.f += italy_pg([[x0, top], [x1, top], [x1 + sx, top - sy], [x0 + sx, top - sy]]);
    var pd = italy_pg([[x0 - 2 * S, top + 0.5], [cX, top - 15 * S], [x1 + 2 * S, top + 0.5]]); M.c += pd; M.g += italy_pg([[cX, top - 15 * S], [x1 + 2 * S, top + 0.5], [cX, top + 0.5]]);
    mLine += oLine([[x0 - 2 * S, top + 0.5], [cX, top - 15 * S], [x1 + 2 * S, top + 0.5]]) + oLine([[x0, top + 2 * S], [x1, top + 2 * S]]) + oLine([[x0 + 2 * S, top], [x0 + 2 * S, cyB]]) + oLine([[x1 - 2 * S, top], [x1 - 2 * S, cyB]]) + oLine([[x0, cyB - ch * 0.48], [x1, cyB - ch * 0.48]]);
    windowAt(cX - 5.5 * S, top - 6 * S, 11 * S, 11 * S, true, true); N.b += italy_c(cX, top - 0.5 * S, 1.6 * S);
    if (vis(cX - 8 * S, cX + 8 * S, cyB)) { N.h += italy_arch(cX - 6.5 * S, cyB - 18 * S, 13 * S, 18 * S); mLine += 'M' + PT(cX - 8 * S, cyB) + ' L' + PT(cX - 8 * S, cyB - 13 * S) + ' A' + n1(8 * S) + ' ' + n1(8 * S) + ' 0 0 1 ' + PT(cX + 8 * S, cyB - 13 * S) + ' L' + PT(cX + 8 * S, cyB) + ' '; }
    [-0.33, 0.33].forEach(function (f) { var wx = cX + cw * f - 3 * S; if (vis(wx, wx + 6 * S, top + ch * 0.4)) windowAt(wx, top + ch * 0.12 + 3 * S, 6 * S, 12 * S, true); });
    for (i = 0; i < 3; i++) M.a += band(cX - 10 * S - i * 3 * S, cX + 10 * S + i * 3 * S, cyB - 1 + i * 2 * S, cyB - 1 + i * 2 * S, cyB + 1 + i * 2 * S, cyB + 1 + i * 2 * S);
    var dR = cw * 0.4, dX = cX + sx * 0.5, dY = top - sy * 0.5 - 8 * S;
    M.a += rect(dX - dR * 0.82, dY, dR * 1.64, 9 * S); M.g += rect(dX + dR * 0.38, dY, dR * 0.44, 9 * S);
    var pedY = function (X) { return top + 0.5 - (15 * S + 0.5) * Math.max(0, 1 - Math.abs(X - cX) / (cw / 2 + 2 * S)); };
    for (i = -2; i <= 2; i++) { var dwx = dX + i * dR * 0.3 - 1.8 * S, dwb = Math.min(dY + 8 * S, pedY(dwx) - 0.6 * S, pedY(dwx + 3.6 * S) - 0.6 * S); if (dwb - dY - 2 * S >= 3 * S) windowAt(dwx, dY + 2 * S, 3.6 * S, dwb - dY - 2 * S, true, true); }
    var dh = dR * 1.08; N.c += italy_dome(dX, dY, dR, dh);
    var dia = ''; for (j = 0; j < 5; j++) for (i = -6; i <= 6; i++) { var qx = dX + (i + (j % 2) * 0.5) * dR * 0.27, qy = dY - dR * 0.16 - j * dR * 0.2, qr = dR * 0.085, ex = (qx - dX) / dR, ey = (dY - qy) / dh; if (ex * ex + ey * ey < 0.76) dia += italy_pg([[qx, qy - qr * 1.3], [qx + qr, qy], [qx, qy + qr * 1.3], [qx - qr, qy]]); }
    N.g += dia + rect(dX - dR, dY - 1.6 * S, dR * 2, 2 * S);
    N.b += rect(dX - 3.4 * S, dY - dh - 8 * S, 6.8 * S, 9 * S) + italy_dome(dX, dY - dh - 8 * S, 4.4 * S, 4.6 * S) + italy_c(dX, dY - dh - 15 * S, 1.8 * S);
    domeA = [dX, dY - dh * 0.5, dR];
    O.put(x0, x1 + sx, function (X) { return X < x0 + sx ? top - (X - x0) * sy / sx : top - sy; }); O.put(cX - 3 * S, cX + 3 * S, function () { return top - 15 * S; });
    O.put(dX - dR, dX + dR, function (X) { var u = (X - dX) / dR; return dY - dh * Math.sqrt(Math.max(0, 1 - u * u)); });
    var tH = gap * 3.4, tt = cyB - tH, td = 10 * S, tsx = td * 0.8, tsy = td * 0.55;
    M.a += band(tX, tX + tW, tt, tt, cyB, cyB) + band(tX + tW, tX + tW + tsx, tt, tt - tsy, cyB, cyB - tsy); M.g += band(tX + tW, tX + tW + tsx, tt, tt - tsy, cyB, cyB - tsy);
    for (i = 1; i < 4; i++) mLine += oLine([[tX, tt + tH * i / 4], [tX + tW, tt + tH * i / 4]]);
    windowAt(tX + tW * 0.1, tt + 5 * S, tW * 0.36, 13 * S, true, true); windowAt(tX + tW * 0.54, tt + 5 * S, tW * 0.36, 13 * S, true, true);
    windowAt(tX + tW / 2 - 2.5 * S, tt + tH * 0.42, 5 * S, 9 * S, true);
    if (vis(tX, tX + tW, cyB - tH * 0.3)) { N.b += italy_c(tX + tW / 2, tt + tH * 0.27, 4.4 * S); nWood += seg(tX + tW / 2, tt + tH * 0.27, tX + tW / 2, tt + tH * 0.27 - 3 * S) + seg(tX + tW / 2, tt + tH * 0.27, tX + tW / 2 + 2.4 * S, tt + tH * 0.27); }
    M.a += italy_pg([[tX - 1.5 * S, tt], [tX + tW + 1.5 * S, tt], [tX + tW + tsx + 1.5 * S, tt - tsy], [tX + tsx - 1.5 * S, tt - tsy]]);
    N.c += italy_dome(tX + tW / 2 + tsx * 0.5, tt - tsy * 0.5, tW * 0.5, 11 * S); N.g += italy_c(tX + tW / 2 + tsx * 0.5, tt - tsy * 0.5 - 12.5 * S, 2.1 * S);
    bells = [[tX + tW * 0.28, tt + 9 * S], [tX + tW * 0.72, tt + 9 * S]];
    O.put(tX, tX + tW + tsx, function () { return tt - tsy - 10 * S; });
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

  // the beach: rows of striped umbrellas and loungers, boats pulled up
  var bLeft = xcOf(yFoot) - Rr * 0.05, uRows = [[0.32, ph ? 34 : 54], [0.7, ph ? 38 : 60]], uCol = ['e', 'h', 'e', 'g', 'e', 'c'], uBase = [];
  uRows.forEach(function (ur2, q) { var yy = bchTop + (shoreY(W * 0.7) - bchTop) * ur2[0]; for (x = bLeft + (q ? 14 : 30) * S + (ph ? 10 * S : 0); x < W - 6 * S; x += ur2[1] * S) { if (yy > shoreY(x) - 5 * S) continue; var ur = (ph ? 10 : 14) * S, um = italy_umb(x, yy - ur * 1.2, ur, 8), uc = uCol[(uBase.length * 7 + q) % uCol.length];
    nWood += seg(x, yy - ur * 1.2 - ur * 0.5, x, yy); N[uc] += um[0]; N.b += um[1];
    var lx2 = x + ur * 0.2; N.b += italy_pg([[lx2, yy - 1.4 * S], [lx2 + ur * 1.0, yy - 1.4 * S], [lx2 + ur * 1.0, yy + 0.4 * S], [lx2, yy + 0.4 * S]]) + italy_pg([[lx2 + ur, yy - 1.4 * S], [lx2 + ur * 1.3, yy - 5 * S], [lx2 + ur * 1.4, yy - 4.2 * S], [lx2 + ur * 1.14, yy + 0.4 * S]]);
    G.f += italy_e(x + ur * 0.4, yy + 1.2 * S, ur * 0.85, ur * 0.18); uBase.push([x, yy]); } });
  var boatsUp = ph ? [0.55] : [0.5, 0.82];
  boatsUp.forEach(function (f) { var xs = xbL + (W - xbL) * f, yy = shoreY(xs) - 4 * S, L = (ph ? 16 : 22) * S;
    N.b += italy_pg([[xs - L, yy - 5 * S], [xs + L, yy - 6.5 * S], [xs + L * 0.78, yy + 1 * S], [xs - L * 0.8, yy + 1.3 * S]]);
    N.h += italy_pg([[xs - L * 0.96, yy - 3 * S], [xs + L * 0.94, yy - 4 * S], [xs + L * 0.9, yy - 2.2 * S], [xs - L * 0.92, yy - 1.2 * S]]);
    nWood += seg(xs - L, yy - 5 * S, xs + L, yy - 6.5 * S); G.f += italy_e(xs, yy + 2 * S, L * 0.9, 1.8 * S); });
  var pX = xbL + (W - xbL) * 0.24, pY = shoreY(pX) - 2 * S, pL = ph ? 0 : H * 0.07, pdx = -pL * 0.18, pwd = 12 * S;
  if (pL) {
  N.b += italy_pg([[pX, pY], [pX + pwd, pY], [pX + pwd + pdx, pY + pL], [pX + pdx, pY + pL]]);
  G.f += italy_pg([[pX + pwd, pY + 2 * S], [pX + pwd + pdx, pY + pL], [pX + pwd + pdx + 2 * S, pY + pL + 4 * S], [pX + pwd + 2 * S, pY + 4 * S]]);
  for (k = 1; k <= 4; k++) { var fk = k / 4.3, ppx = pX + pdx * fk, ppy = pY + pL * fk; nWood += seg(ppx + 0.6 * S, ppy, ppx + 0.6 * S, ppy + 4 * S) + seg(ppx + pwd - 0.6 * S, ppy, ppx + pwd - 0.6 * S, ppy + 4 * S); }
  nFoam += seg(pX + pdx - 3 * S, pY + pL + 4.6 * S, pX + pdx + pwd + 4 * S, pY + pL + 4.6 * S);
  N.e += italy_c(pX + pdx + pwd * 0.5, pY + pL - 2 * S, 1.6 * S); }

  // the foreground
  var fb = [[-20, H * (ph ? 0.12 : 0.03)], [W * 0.06, H * (ph ? 0.125 : 0.05)], [W * (ph ? 0.18 : 0.12), H * (ph ? 0.15 : 0.085)], [W * (ph ? 0.3 : 0.19), H * (ph ? 0.14 : 0.08)]];
  nWood += 'M' + PT(fb[0][0], fb[0][1]) + ' Q' + PT(fb[1][0], fb[1][1]) + ' ' + PT(fb[2][0], fb[2][1]) + ' T' + PT(fb[3][0], fb[3][1]) + ' ';
  fb.slice(1).forEach(function (p) { for (i = 0; i < 8; i++) { var lx = p[0] - 30 * S + i * 8 * S, ly = p[1] + ((i * 7) % 5 - 1) * 3 * S; N.d += italy_e(lx, ly, 8 * S, 4.6 * S) + italy_e(lx + 3 * S, ly + 5 * S, 6 * S, 3.6 * S); if (i % 2 === 0) N.f += italy_bougain(lx + 3 * S, ly + 4 * S, 10 * S, rnd); }
    for (i = 0; i < 2; i++) { var vx2 = p[0] - 12 * S + i * 20 * S, vl = (26 + rnd() * 26) * S; nWood += 'M' + PT(vx2, p[1]) + ' Q' + PT(vx2 + 6 * S, p[1] + vl * 0.5) + ' ' + PT(vx2 + 2 * S, p[1] + vl) + ' '; N.f += italy_bougain(vx2 + 2 * S, p[1] + vl, 7 * S, rnd) + italy_bougain(vx2 + 4 * S, p[1] + vl * 0.5, 5 * S, rnd); N.d += italy_e(vx2 + 4 * S, p[1] + vl * 0.3, 4.4 * S, 2.6 * S); } });
  var bx1T = W * (ph ? 0.3 : 0.17), byT = H * (ph ? 0.885 : 0.885), bal = rect(-20, byT, bx1T + 20, 6 * S) + rect(-20, H - 9 * S, bx1T + 20, 12 * S);
  var balProf = [[0, 3.4], [0.05, 3.4], [0.06, 2.2], [0.14, 1.5], [0.3, 1.9], [0.5, 3.1], [0.66, 3.7], [0.8, 3.0], [0.88, 1.7], [0.91, 2.6], [0.94, 2.6], [0.95, 3.5], [1, 3.5]], balPts = [];
  for (i = 0; i < balProf.length - 1; i++) { var q0 = balProf[Math.max(0, i - 1)], q1 = balProf[i], q2 = balProf[i + 1], q3 = balProf[Math.min(balProf.length - 1, i + 2)], sharp = q2[0] - q1[0] < 0.03;
    for (k = 0; k < (sharp ? 1 : 6); k++) { var tq = k / 6, t2 = tq * tq, t3 = t2 * tq, wq = sharp ? q1[1] : 0.5 * (2 * q1[1] + (-q0[1] + q2[1]) * tq + (2 * q0[1] - 5 * q1[1] + 4 * q2[1] - q3[1]) * t2 + (-q0[1] + 3 * q1[1] - 3 * q2[1] + q3[1]) * t3); balPts.push([q1[0] + (q2[0] - q1[0]) * tq, wq]); } }
  balPts.push(balProf[balProf.length - 1]);
  for (x = bx1T - 4 * S - 10.5 * S; x > -10 * S; x -= 14 * S) { var bh = H - 9 * S - byT - 6 * S, b0 = byT + 6 * S, bcx = x;
    bal += italy_pg(balPts.map(function (q) { return [bcx + q[1] * S, b0 + q[0] * bh]; }).concat(balPts.slice().reverse().map(function (q) { return [bcx - q[1] * S, b0 + q[0] * bh]; }))); }
  bal += rect(bx1T - 4 * S, byT - 3 * S, 10 * S, H - byT + 3 * S) + rect(bx1T - 5.5 * S, byT - 5 * S, 13 * S, 3 * S);
  N.b += bal; G.f += rect(-20, byT + 6 * S, bx1T + 16, 2.2 * S) + rect(bx1T + 3.5 * S, byT - 2 * S, 2.5 * S, H - byT + 2 * S);
  var ptX = bx1T - 22 * S, ptY = byT;
  N.e += italy_pg([[ptX - 12 * S, ptY - 18 * S], [ptX + 12 * S, ptY - 18 * S], [ptX + 9 * S, ptY], [ptX - 9 * S, ptY]]) + rect(ptX - 13.5 * S, ptY - 21 * S, 27 * S, 4 * S); nWood += seg(ptX, ptY - 21 * S, ptX, ptY - 34 * S);
  N.d += italy_e(ptX, ptY - 44 * S, 20 * S, 15 * S) + italy_e(ptX - 14 * S, ptY - 38 * S, 11 * S, 9 * S) + italy_e(ptX + 14 * S, ptY - 39 * S, 12 * S, 9 * S) + italy_e(ptX + 2 * S, ptY - 56 * S, 12 * S, 8 * S);
  var crown = [[0, -44, 20, 15], [-14, -38, 11, 9], [14, -39, 12, 9], [2, -56, 12, 8]], lem0 = lemons.length;
  for (i = 0; i < 400 && lemons.length - lem0 < 9; i++) { var lx3 = ptX + (hash(i * 3.7 + 31) * 2 - 1) * 30 * S, ly3 = ptY + (-66 + hash(i * 5.3 + 37) * 36) * S;
    if (!crown.some(function (c) { var u = (lx3 - ptX - c[0] * S) / ((c[2] - 4) * S), v = (ly3 - ptY - c[1] * S) / ((c[3] - 3.5) * S); return u * u + v * v < 1; })) continue;
    if (lemons.slice(lem0).some(function (l) { return Math.hypot(l[0] - lx3, l[1] - ly3) < 8.5 * S; })) continue;
    lemons.push([lx3, ly3, 3.2 * S]); }
  N.f += italy_bougain(bx1T * 0.62, byT - 2 * S, 10 * S, rnd) + italy_bougain(bx1T * 0.08, byT + 2 * S, 8 * S, rnd);
  var fpX = bx1T * (ph ? 0.32 : 0.3), fpB = byT, fpT = byT - (ph ? 86 : 100) * S, fW = (ph ? 32 : 40) * S, fH = fW * 0.66;
  N.b += rect(fpX - 1.3 * S, fpT, 2.6 * S, fpB - fpT) + rect(fpX - 3 * S, fpB - 3 * S, 6 * S, 3 * S); N.g += italy_c(fpX, fpT - 2 * S, 2.6 * S);
  if (!ANIM) { var fy = function (u) { return Math.sin(u * 3.4 - 0.4) * fH * 0.06 * u + u * u * fH * 0.06; }, fpart = function (u0, u1) { var p = [], q; for (q = 0; q <= 8; q++) { var u = u0 + (u1 - u0) * q / 8; p.push([fpX + 1.3 * S + u * fW, fpT + 2 * S + fy(u)]); } for (q = 8; q >= 0; q--) { u = u0 + (u1 - u0) * q / 8; p.push([fpX + 1.3 * S + u * fW, fpT + 2 * S + fH + fy(u)]); } return italy_pg(p); };
    N.b += fpart(0, 1); N.c += fpart(0, 1 / 3); N.e += fpart(2 / 3, 1); G.f += italy_pg([[fpX + 3 * S, fpT + fH + 4 * S], [fpX + fW + 3 * S, fpT + fH * 1.08 + 4 * S], [fpX + fW + 3 * S, fpT + fH * 1.08 + 6 * S], [fpX + 3 * S, fpT + fH + 6 * S]]); }
  if (!ANIM) { lemons.forEach(function (l) { N.g += italy_e(l[0], l[1], l[2] * 1.15, l[2] * 0.85); }); shutA.forEach(function (s) { N.c += rect(s[0] - s[2] * 0.58, s[1], s[2] * 0.5, s[3]) + rect(s[0] + s[2] * 1.08, s[1], s[2] * 0.5, s[3]); }); }

  add(far, 'a', F.a, C.coast); add(far, 'b', F.b, C.head); add(far, 'c', F.c, C.headSh); add(far, 'd', F.d, C.sea); add(far, 'e', F.e, C.haze); add(far, 'f', F.f, C.deep); add(far, 'g', F.g, C.tower);
  add(bg, 'a', G.a, C.back); add(bg, 'b', G.b, C.cove); add(bg, 'c', G.c, C.shallow); add(bg, 'd', G.d, C.rock); add(bg, 'e', G.e, C.veg); add(bg, 'f', G.f, C.shade); add(bg, 'g', G.g, C.sand); add(bg, 'h', G.h, C.light);
  stk(bg, 's', gS, C.shine, 1.3); stk(bg, 't', gT, C.strata, 1.2);
  add(mid, 'a', M.a, C.white); add(mid, 'b', M.b, C.pink); add(mid, 'c', M.c, C.lemonW); add(mid, 'd', M.d, C.peach); add(mid, 'e', M.e, C.coral); add(mid, 'f', M.f, C.roof); add(mid, 'g', M.g, C.mshade); add(mid, 'h', M.h, C.haze2);
  stk(mid, 's', mRail, C.rail, 0.8); stk(mid, 't', mLine, C.line, 0.9);
  add(near, 'a', N.a, C.win); add(near, 'b', N.b, C.pure); add(near, 'c', N.c, C.green); add(near, 'd', N.d, C.leaf); add(near, 'e', N.e, C.red); add(near, 'f', N.f, C.bougain); add(near, 'g', N.g, C.lemon); add(near, 'h', N.h, C.blue);
  stk(near, 's', nWood, C.wood, 1.3 * S); stk(near, 't', nFoam, C.foam, 1.1 * S);
  if (ANIM) {
    var shore = []; for (x = xbL + W * 0.05; x <= W + 20; x += 12) shore.push([x, shoreY(x)]);
    var bs = ph ? [[0.12, 0.6], [0.2, 0.7], [0.06, 0.5], [0.6, 0.95]] : [[0.28, 0.95], [0.1, 0.64], [0.24, 0.73], [0.04, 0.53], [0.6, 0.955], [0.84, 0.95]], boats = [];
    bs.forEach(function (b) { var bx = W * b[0], by = H * b[1], s = (ph ? 0.7 : 1) * S * (0.7 + (by - hz) / (H - hz) * 0.6); if (isSea(bx - 30 * s, by) && isSea(bx + 30 * s, by) && isSea(bx, by + 6 * s) && !(bx < bx1T + 30 * s && by > byT - 20 * S) && !(Math.abs(bx - pX) < 50 * s && by < pY + pL + 20 * S)) boats.push([bx, by, s]); });
    ANIM.C = C; ANIM.S = S; ANIM.gz = hz; ANIM.yV = yV; ANIM.sun = sun; ANIM.shore = shore; ANIM.road = rp.filter(function (p) { return thetaAt(roadY0, p[0]) < 0.95; }); ANIM.bells = bells; ANIM.dome = domeA; ANIM.church = churchA;
    ANIM.wins = wins; ANIM.shut = shutA; ANIM.lemons = lemons; ANIM.fap = gap; ANIM.boats = boats; ANIM.isSea = isSea; ANIM.rocks = rocks; ANIM.flag = [fpX + 1.3 * S, fpT + 2 * S, fW, fH];
    var ld = ldry.filter(function (l) { return l[1] > H * (ph ? 0.4 : 0.45); }); ANIM.ldry = (ld.length ? ld : ldry)[0] || null;
  }
  return {sky: sky, far: far, refl: bg, mid: mid, near: near};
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
function italy_sprite(w, h, k, fn) { var cv = document.createElement('canvas'); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k); var o = cv.getContext('2d'); o.scale(k, k); o.translate(w / 2, h / 2); o.lineJoin = o.lineCap = 'round'; fn(o); cv.w = w; cv.h = h; return cv; }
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
function italy_lemonAt(c, x, y, r, rot, dk) { c.save(); c.translate(x, y); c.rotate(rot); var g = c.createRadialGradient(-r * 0.4, -r * 0.4, r * 0.1, 0, 0, r * 1.3); g.addColorStop(0, dk ? '#F6E08A' : '#FFF29A'); g.addColorStop(1, dk ? '#C8A030' : '#F2BC1A'); c.fillStyle = g;
  c.beginPath(); c.moveTo(-r * 1.45, 0); c.quadraticCurveTo(-r * 1.1, -r * 0.95, 0, -r * 0.95); c.quadraticCurveTo(r * 1.1, -r * 0.95, r * 1.45, 0); c.quadraticCurveTo(r * 1.1, r * 0.95, 0, r * 0.95); c.quadraticCurveTo(-r * 1.1, r * 0.95, -r * 1.45, 0); c.fill(); c.restore(); }
function italy_blossom(c, x, y, s, rot, a) { c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(rot); c.fillStyle = '#FFFFFF'; for (var q = 0; q < 5; q++) { c.rotate(Math.PI * 0.4); c.beginPath(); c.ellipse(s * 0.85, 0, s * 0.7, s * 0.5, 0, 0, 7); c.fill(); } c.fillStyle = '#F6D04A'; c.beginPath(); c.arc(0, 0, s * 0.38, 0, 7); c.fill(); c.restore(); }
ENGINES.italy = function (A, v, dk) {
  var W = v.bw, H = v.bh, ph = !v.desk, T0 = -99, C = A.C, S = A.S, i, hz = A.hz, yV = A.yV;
  var winG = italy_rg('rgba(255,200,110,0.55)', [0.3, 0.3]), domeG = italy_rg('rgba(150,240,200,0.4)', [0.4, 0.3]), warmG = italy_rg('rgba(255,210,140,0.5)', [0.3, 0.25]), lampG = italy_rg('rgba(255,236,170,0.8)', [0.25, 0.3]);
  var stripes = ['#2A6FB8', '#2C9A70', '#E8644A', '#2A6FB8'];
  var boats = [], BS = [];
  for (i = 0; i < 4; i++) BS.push(italy_sprite(60, 34, 2.5, function (o) { o.translate(0, 8); italy_gozzo(o, stripes[i], dk); }));
  A.boats.forEach(function (q, k) { boats.push({x: q[0], y: q[1], s: q[2], ph: hash(k + 3) * 6.28, spr: BS[k % 4], flip: k % 2}); });
  var SB = italy_sprite(60, 80, 5, function (o) { o.translate(0, 26); italy_sailboat(o, dk); }), SC = italy_sprite(34, 28, 3, function (o) { o.translate(0, 10); italy_scooter(o, dk); });
  var gulls = []; for (i = 0; i < (dk ? 1 : (ph ? 3 : 5)); i++) gulls.push({x: hash(i + 11) * W, y: H * (0.08 + hash(i + 12) * 0.3), v: (14 + hash(i + 13) * 12) * (hash(i + 14) < 0.5 ? 1 : -1), s: (ph ? 0.8 : 1) * (0.8 + hash(i + 15) * 0.5) * S, ph: hash(i + 16) * 6.28});
  var glints = []; for (i = 0; i < (ph ? 40 : 70); i++) { var gy = hz + 6 + hash(i + 70) * (H - hz - 10), gx = hash(i + 71) * W; if (A.isSea(gx - 8, gy) && A.isSea(gx + 8, gy)) glints.push({x: gx, y: gy, ph: hash(i + 72) * 6.28, s: 0.6 + (gy - hz) / (H - hz)}); }
  var lights = [], sh0 = A.shore; if (dk) for (i = 0; i < (ph ? 18 : 32); i++) { var lp = sh0[Math.floor(hash(i + 90) * sh0.length)], ly = lp[1] + (6 + hash(i + 91) * (H - lp[1])) ; if (A.isSea(lp[0], ly)) lights.push({x: lp[0], y: ly, w: (8 + hash(i + 92) * 18) * S, ph: hash(i + 93) * 6.28}); }
  var sbY = hz + (yV - hz) * (ph ? 0.22 : 0.2), sbX = -60; for (var q2 = 0; q2 < W; q2 += 6) { if (!A.isSea(q2 + 45 * S, sbY) || !A.isSea(q2 + 45 * S, sbY + 4)) break; sbX = q2; } sbX = Math.min(sbX, W * (ph ? 0.3 : 0.32));
  var FL = A.flag, flagCols = dk ? ['#245E4C', '#A6AAC4', '#8C3C48'] : ['#2E9A5E', '#FBF8F0', '#D8443F'], gustS = 1;
  var shut = A.shut.map(function (s, k) { return {s: s, o: hash(k + 50) < 0.5 ? 1 : 0, to: 1, t: 2 + hash(k + 51) * 8}; });
  var LD = A.ldry, clothes = []; for (i = 0; i < 5; i++) clothes.push({u: 0.12 + i * 0.19, kind: i % 4, col: ['#FFFFFF', '#E8644A', '#7FC8E8', '#F7CB34', '#FFFFFF'][i], ph: i * 1.3});
  var lemons = A.lemons.map(function (l, k) { return {x: l[0], y: l[1], r: l[2], ph: hash(k + 200) * 6.28}; });
  var blossoms = [], rings = [], lastRing = -99;
  var road = A.road;
  function roadY(x) { var j = Math.max(0, Math.min(road.length - 2, Math.floor((x - road[0][0]) / (road[1][0] - road[0][0])))), f = Math.max(0, Math.min(1, (x - road[j][0]) / (road[j + 1][0] - road[j][0]))); return road[j][1] * (1 - f) + road[j + 1][1] * f; }
  return {
    step: function (dt, t, f) {
      gulls.forEach(function (g) { g.x += g.v * dt * f.s; g.y += Math.sin(t * 0.4 + g.ph) * 3 * dt; if (g.x > W + 40) g.x = -40; if (g.x < -40) g.x = W + 40; });
      shut.forEach(function (s) { s.t -= dt * f.s; if (s.t < 0) { s.to = 1 - s.to; s.t = 5 + Math.random() * 9; } s.o += (s.to - s.o) * Math.min(1, dt * 1.4); });
      blossoms = blossoms.filter(function (b) { return t - b.t0 < b.life; });
      blossoms.forEach(function (b) { if (t < b.t0) return; b.vx += (-26 - b.vx) * dt * 0.4; b.vy += (3 - b.vy) * dt * 0.8; b.x += (b.vx + Math.sin(t * 1.4 + b.ph) * 10) * dt; b.y += b.vy * dt; b.rot += b.vr * dt; });
      rings = rings.filter(function (r) { return t - r.t0 < 1.8; });
      if (t - T0 > 0.3 && t - T0 < 6 && t - lastRing > 0.55) { lastRing = t; A.bells.forEach(function (b) { rings.push({x: b[0], y: b[1], t0: t}); }); }
    },
    draw: function (ca, cb, t, f) {
      var tt = t * f.s, T = t - T0;
      ca.save(); ca.globalCompositeOperation = dk ? 'lighter' : 'source-over';
      if (!dk) glints.forEach(function (g) { var a = Math.max(0, Math.sin(tt * 1.6 + g.ph)); if (a < 0.05) return; ca.fillStyle = 'rgba(255,255,255,' + (a * 0.85) + ')'; var L = 6 * g.s * a; ca.fillRect(g.x - L, g.y - 0.6, L * 2, 1.2); ca.fillRect(g.x - 0.6, g.y - L * 0.5, 1.2, L); });
      else { var M = A.sun; for (i = 0; i < (ph ? 12 : 16); i++) { var yy = hz + 6 + i * (H * 0.92 - hz) / (ph ? 12 : 16), w = M[2] * (0.5 + i * 0.06) * (0.7 + 0.3 * Math.sin(tt * 1.3 + i * 1.7)), xx = M[0] + Math.sin(tt * 0.8 + i) * 5; if (!A.isSea(xx + w / 2, yy) || !A.isSea(xx - w / 2, yy)) continue; ca.fillStyle = 'rgba(220,226,255,' + (0.2 - i * 0.008) + ')'; ca.fillRect(xx - w / 2, yy, w, 2); }
        lights.forEach(function (l) { var a = 0.35 + 0.35 * Math.sin(tt * 2 + l.ph); ca.fillStyle = 'rgba(255,200,110,' + a + ')'; var dx = Math.sin(tt * 1.1 + l.ph) * 3; ca.fillRect(l.x - l.w / 2 + dx, l.y, l.w, 1.6); ca.fillRect(l.x - l.w * 0.3 - dx, l.y + 4, l.w * 0.6, 1.2); }); }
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
      A.bells.forEach(function (b, k) { var a = Math.sin(T * 5.2 + k * 1.6) * 0.7 * sw, s = S * 1.05; ca.save(); ca.translate(b[0], b[1]); ca.rotate(a);
        var g = ca.createLinearGradient(-4 * s, 0, 4 * s, 0); g.addColorStop(0, '#9A6A22'); g.addColorStop(0.5, '#F2C86A'); g.addColorStop(1, '#8A5A1A'); ca.fillStyle = g;
        ca.beginPath(); ca.moveTo(-1.8 * s, 0); ca.quadraticCurveTo(-2.6 * s, 4.6 * s, -4.4 * s, 6.6 * s); ca.lineTo(4.4 * s, 6.6 * s); ca.quadraticCurveTo(2.6 * s, 4.6 * s, 1.8 * s, 0); ca.closePath(); ca.fill();
        ca.fillStyle = '#6A4A1A'; ca.beginPath(); ca.arc(Math.sin(a * 2) * 1.6 * s, 7.4 * s, 1.1 * s, 0, 7); ca.fill(); ca.restore(); });
      if (LD) { var lx = LD[0], ly = LD[1], L = LD[2], sag = 4 * S;
      ca.strokeStyle = dk ? 'rgba(220,220,240,0.6)' : 'rgba(70,60,60,0.75)'; ca.lineWidth = 0.8; ca.beginPath(); ca.moveTo(lx, ly); ca.quadraticCurveTo(lx + L / 2, ly + sag * 2, lx + L, ly + 1); ca.stroke();
      ca.fillStyle = dk ? '#3A3040' : '#6A5A50'; ca.fillRect(lx - 1.5 * S, ly - 1.5 * S, 3 * S, 3 * S); ca.fillRect(lx + L - 1.5 * S, ly - 0.5 * S, 3 * S, 3 * S);
      clothes.forEach(function (c) { var u = c.u, px = lx + L * u, py = ly + sag * 4 * u * (1 - u) + 1 * u, fl = Math.sin(tt * 2.6 + c.ph) * 0.18 * f.a + Math.sin(tt * 5.1 + c.ph) * 0.06 * f.a, s = S;
        ca.save(); ca.translate(px, py); ca.transform(1, 0, fl, 1, 0, 0); ca.fillStyle = dk ? 'rgba(160,160,190,1)' : c.col; if (dk && c.col !== '#FFFFFF') ca.fillStyle = c.col === '#E8644A' ? '#8A4A50' : c.col === '#7FC8E8' ? '#4A6A8A' : '#8A7A4A';
        if (c.kind === 0) { ca.beginPath(); ca.moveTo(-4 * s, 0); ca.lineTo(4 * s, 0); ca.lineTo(6.5 * s, 2.5 * s); ca.lineTo(5 * s, 4 * s); ca.lineTo(3.4 * s, 3 * s); ca.lineTo(3.4 * s, 9 * s); ca.lineTo(-3.4 * s, 9 * s); ca.lineTo(-3.4 * s, 3 * s); ca.lineTo(-5 * s, 4 * s); ca.lineTo(-6.5 * s, 2.5 * s); ca.closePath(); ca.fill(); }
        else if (c.kind === 1) { ca.fillRect(-4.5 * s, 0, 9 * s, 11 * s); ca.fillStyle = 'rgba(255,255,255,0.75)'; ca.fillRect(-4.5 * s, 3 * s, 9 * s, 1.4 * s); ca.fillRect(-4.5 * s, 6.4 * s, 9 * s, 1.4 * s); }
        else if (c.kind === 2) { ca.beginPath(); ca.moveTo(-4 * s, 0); ca.lineTo(4 * s, 0); ca.lineTo(4 * s, 7 * s); ca.lineTo(1 * s, 7 * s); ca.lineTo(0, 3 * s); ca.lineTo(-1 * s, 7 * s); ca.lineTo(-4 * s, 7 * s); ca.closePath(); ca.fill(); }
        else { ca.fillRect(-1.6 * s, 0, 3 * s, 6 * s); ca.fillRect(-1.6 * s, 4.4 * s, 4.4 * s, 2 * s); }
        ca.fillStyle = '#C8A070'; ca.fillRect(-0.6 * s, -1 * s, 1.2 * s, 2 * s); ca.restore(); }); }
      shut.forEach(function (o) { var s = o.s, wx = s[0], wy = s[1], ww = s[2], wh = s[3], th = Math.PI * italy_ease(o.o), cw = Math.cos(th) * ww * 0.55;
        [[wx - ww * 0.02, 1], [wx + ww * 1.02, -1]].forEach(function (hg) { var x0 = hg[0], x1 = hg[0] + hg[1] * cw; ca.fillStyle = Math.abs(Math.cos(th)) > 0.3 ? C.green : (dk ? '#164A3E' : '#1E7A58'); ca.fillRect(Math.min(x0, x1), wy - 0.3, Math.max(0.6, Math.abs(x1 - x0)), wh + 0.6);
          ca.fillStyle = 'rgba(0,0,0,0.18)'; for (var q = 1; q < 4; q++) ca.fillRect(Math.min(x0, x1), wy + wh * q / 4, Math.abs(x1 - x0), 0.6); }); });
      if (T > 0.5 && T < 8.5) { var su = italy_ease((T - 0.5) / 7.8) * 0.4 + (T - 0.5) / 7.8 * 0.6, x0 = road[0][0] + 6 * S, x1 = W + 40, scx = x0 + (x1 - x0) * su, scy = roadY(scx) + 3.5 * S, ang = Math.atan2(roadY(scx + 6) - roadY(scx - 6), 12), ks = 1.6 * S * (ph ? 0.85 : 1);
        if (dk) { ca.save(); ca.globalCompositeOperation = 'lighter'; ca.translate(scx, scy); ca.rotate(ang); var bm = ca.createLinearGradient(8 * ks, 0, 60 * ks, 0); bm.addColorStop(0, 'rgba(255,240,180,0.55)'); bm.addColorStop(1, 'rgba(255,240,180,0)'); ca.fillStyle = bm; ca.beginPath(); ca.moveTo(9 * ks, -13 * ks); ca.lineTo(60 * ks, -20 * ks); ca.lineTo(60 * ks, -2 * ks); ca.closePath(); ca.fill(); ca.restore(); }
        for (i = 1; i < 5; i++) { var px3 = scx - i * 9 * ks - 8 * ks, ag = 1 - i / 5; ca.fillStyle = dk ? 'rgba(200,200,220,' + ag * 0.25 + ')' : 'rgba(255,255,255,' + ag * 0.7 + ')'; ca.beginPath(); ca.arc(px3, roadY(px3) + (1 - i * 0.6) * S, (1.5 + i * 0.9) * ks, 0, 7); ca.fill(); }
        ca.save(); ca.globalAlpha = Math.min(1, (T - 0.5) * 3); ca.translate(scx, scy); ca.rotate(ang); ca.translate(0, Math.abs(Math.sin(T * 30)) * -0.5); ca.drawImage(SC, -17 * ks, -18 * ks, 34 * ks, 28 * ks); ca.restore(); }
      // canvas B: waves washing the beach, lemons, gulls, the bells' ringing and the blossoms
      var sh = A.shore, wash = (0.5 + 0.5 * Math.sin(tt * 0.9)) * 4.5 * S * f.a, wash2 = (0.5 + 0.5 * Math.sin(tt * 0.9 - 1.6));
      cb.save(); cb.beginPath(); sh.forEach(function (p, k) { var off = wash * (0.7 + 0.3 * Math.sin(k * 1.3 + tt)); if (k) cb.lineTo(p[0], p[1] - off); else cb.moveTo(p[0], p[1] - off); }); for (i = sh.length - 1; i >= 0; i--) cb.lineTo(sh[i][0], sh[i][1] + 2); cb.closePath();
      cb.fillStyle = dk ? 'rgba(160,190,230,0.22)' : 'rgba(210,245,245,0.6)'; cb.fill();
      cb.strokeStyle = dk ? 'rgba(220,235,255,0.5)' : 'rgba(255,255,255,0.95)'; cb.lineWidth = 1.6 * S; cb.beginPath(); sh.forEach(function (p, k) { var off = wash * (0.7 + 0.3 * Math.sin(k * 1.3 + tt)); if (k) cb.lineTo(p[0], p[1] - off); else cb.moveTo(p[0], p[1] - off); }); cb.stroke();
      cb.globalAlpha = Math.sin(wash2 * Math.PI) * 0.85; cb.lineWidth = 1.2 * S; cb.beginPath(); sh.forEach(function (p, k) { var off = 14 * S * (1 - wash2) + 3 * S; if (k) cb.lineTo(p[0], p[1] + off + Math.sin(k * 2 + tt * 2) * 0.8); else cb.moveTo(p[0], p[1] + off); }); cb.stroke(); cb.restore();
      var fx0 = FL[0], fy0 = FL[1], fw = FL[2], fh = FL[3], gT = 1 + 0.18 * Math.sin(tt * 0.31) + 0.35 * (T > 0 ? italy_env(T, 0, 1.5, 6, 9) : 0); gustS += (gT - gustS) * 0.05; var gs = gustS, NP = 28, ph0 = tt * 3.2;
      var wy = function (u) { return Math.sin(u * 5.6 - ph0) * fh * 0.075 * Math.pow(u, 1.1) * gs + u * u * fh * 0.07 / gs; }, wx = function (u) { return fx0 + u * fw * (1 - 0.035 * gs * (0.5 + 0.5 * Math.sin(ph0 * 0.5))) ; };
      var cloth = function (c, dx, dy, u0, u1) { c.beginPath(); var q, u; for (q = 0; q <= NP; q++) { u = u0 + (u1 - u0) * q / NP; c[q ? 'lineTo' : 'moveTo'](wx(u) + dx, fy0 + wy(u) + dy); } for (q = NP; q >= 0; q--) { u = u0 + (u1 - u0) * q / NP; c.lineTo(wx(u) + dx + Math.sin(u * 5.6 - ph0 + 0.6) * u * 0.6 * S, fy0 + fh + wy(u) + dy - u * fh * 0.02); } c.closePath(); };
      cb.save(); cloth(cb, 2.5 * S, 3.5 * S, 0, 1); cb.fillStyle = dk ? 'rgba(0,0,20,0.18)' : 'rgba(20,50,80,0.12)'; cb.fill();
      cloth(cb, 0, 0, 0, 1); cb.fillStyle = flagCols[1]; cb.fill(); cb.save(); cb.clip();
      cloth(cb, 0, 0, 0, 1 / 3 + 0.004); cb.fillStyle = flagCols[0]; cb.fill(); cloth(cb, 0, 0, 2 / 3 - 0.004, 1); cb.fillStyle = flagCols[2]; cb.fill();
      var fg = cb.createLinearGradient(fx0, 0, fx0 + fw, 0); for (i = 0; i <= 16; i++) { var uu = i / 16, sl = Math.cos(uu * 5.6 - ph0) * Math.pow(uu, 0.9) * gs; fg.addColorStop(uu, sl > 0 ? 'rgba(30,20,40,' + Math.min(0.2, sl * 0.2) + ')' : 'rgba(255,255,255,' + Math.min(0.2, -sl * 0.2) + ')'); }
      cb.fillStyle = fg; cb.fillRect(fx0 - 2, fy0 - fh * 0.3, fw + 4, fh * 1.6); cb.restore();
      cb.strokeStyle = dk ? 'rgba(0,0,20,0.25)' : 'rgba(60,50,60,0.18)'; cb.lineWidth = 0.6 * S; cloth(cb, 0, 0, 0, 1); cb.stroke(); cb.restore();
      lemons.forEach(function (l) { italy_lemonAt(cb, l.x, l.y, l.r, 0.2, dk); });
      gulls.forEach(function (g) { var fl = Math.sin(tt * 7 + g.ph) * (Math.sin(tt * 0.5 + g.ph) > 0.4 ? 1 : 0.15), s = g.s, d = g.v > 0 ? 1 : -1;
        cb.save(); cb.translate(g.x, g.y); cb.scale(d, 1); cb.strokeStyle = dk ? '#C9CDDE' : '#FFFFFF'; cb.lineWidth = 2.4 * s; cb.beginPath(); cb.moveTo(-9 * s, -2 * s - fl * 4 * s); cb.quadraticCurveTo(-4 * s, -5 * s - fl * 2 * s, 0, 0); cb.quadraticCurveTo(4 * s, -5 * s - fl * 2 * s, 9 * s, -2 * s - fl * 4 * s); cb.stroke();
        cb.strokeStyle = dk ? '#6A6E8A' : '#5A6670'; cb.lineWidth = 1 * s; cb.beginPath(); cb.moveTo(-9 * s, -2 * s - fl * 4 * s); cb.lineTo(-7 * s, -2.6 * s - fl * 3.4 * s); cb.moveTo(9 * s, -2 * s - fl * 4 * s); cb.lineTo(7 * s, -2.6 * s - fl * 3.4 * s); cb.stroke(); cb.fillStyle = '#F2B53A'; cb.fillRect(1 * s, -0.6 * s, 2 * s, 1 * s); cb.restore(); });
      rings.forEach(function (r) { var u = (t - r.t0) / 1.8; cb.strokeStyle = dk ? 'rgba(255,230,160,' + (1 - u) * 0.7 + ')' : 'rgba(200,140,40,' + (1 - u) * 0.75 + ')'; cb.lineWidth = 1.6 * S; [-1, 1].forEach(function (d) { cb.beginPath(); cb.arc(r.x, r.y + 3 * S, (6 + u * 26) * S, d > 0 ? -0.6 : Math.PI - 0.6, d > 0 ? 0.6 : Math.PI + 0.6); cb.stroke(); }); });
      blossoms.forEach(function (b) { if (t < b.t0) return; var u = (t - b.t0) / b.life; italy_blossom(cb, b.x, b.y, b.s, b.rot, Math.min(1, u * 8, (1 - u) * 4) * (dk ? 0.9 : 1)); });
    },
    finish: function (t) { T0 = t; rings = [];
      for (var k = 0; k < (ph ? 26 : 44); k++) { var l = lemons[Math.floor(Math.random() * lemons.length)] || {x: W * 0.4, y: H * 0.4}; blossoms.push({x: l.x, y: l.y, vx: -30 - Math.random() * 50, vy: -6 - Math.random() * 8, ph: Math.random() * 6.28, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 3, s: (2.6 + Math.random() * 1.8) * S * (ph ? 0.85 : 1), t0: t + 1.2 + Math.random() * 1.6, life: 7 + Math.random() * 4}); } }
  };
};
UIC.italy = {L: ['#2C7FA8', '#1E5778', 'rgba(255,255,255,0.86)', '#1E2C38', '#56656F', '#C4522F', '#C4522F', '#E39A2E', '#FFFFFF'], D: ['#22305A', '#101C3A', 'rgba(20,26,56,0.8)', '#F2F2FA', '#B6B8D2', '#F6C84A', '#F6C84A', '#FFE08A', '#1A2040']};
// end of engines_italy.js

// engines_greece.js
function setAnim(a) { ANIM = a; }
// buildScene at any size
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
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, UIC: UIC};
})(),
(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function circ(x, y, r) { return 'M' + PT(x - r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + n1(2 * r) + ' 0 a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + n1(-2 * r) + ' 0 '; }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(2 * rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(-2 * rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function rotp(pts, cx, cy, ang) { var a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(function (p) { return [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]; }); }
function leaf(x, y, len, w, ang) { var pts = [], i; for (i = 0; i <= 12; i++) { var t = i / 12; pts.push([t * len, w * Math.sin(Math.PI * t) * (1 - 0.35 * t)]); } for (i = 11; i > 0; i--) { var u = i / 12; pts.push([u * len, -w * 0.7 * Math.sin(Math.PI * u) * (1 - 0.35 * u)]); } return poly(rotp(pts, x, y, ang)); }
function rect(x, y, w, h) { return 'M' + PT(x, y) + ' h' + n1(w) + ' v' + n1(h) + ' h' + n1(-w) + ' Z '; }
function rrect(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); return 'M' + PT(x + r, y) + ' h' + n1(w - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(r) + ' v' + n1(h - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(r) + ' h' + n1(-(w - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(-r) + ' v' + n1(-(h - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(-r) + ' Z '; }
function spread(x0, y0, w, h, cw, ch, rnd, jit) { var nx = Math.max(1, Math.round(w / cw)), ny = Math.max(1, Math.round(h / ch)), gx = w / nx, gy = h / ny, out = []; for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var sh = (j % 2) ? gx * 0.25 : -gx * 0.25; out.push({x: x0 + (i + 0.5) * gx + sh * 0.6 + (rnd() - 0.5) * gx * jit, y: y0 + (j + 0.5) * gy + (rnd() - 0.5) * gy * jit, r: rnd(), q: rnd(), k: rnd(), i: i, j: j}); } return out; }
function E() { return {d: '', c: 'none'}; }
function S() { return {d: '', c: 'none', w: 1}; }
// Fills a..h, then the extra fills i..p (drawn after h, before the strokes), then strokes s and t
function Lay(blur) { return {blur: blur, a: E(), b: E(), c: E(), d: E(), e: E(), f: E(), g: E(), h: E(), i: E(), j: E(), k: E(), l: E(), m: E(), n: E(), o: E(), p: E(), s: S(), t: S()}; }
function add(L, k, d, c) { L[k].d += d; if (c) L[k].c = c; }
function stk(L, k, d, c, w) { L[k].d += d; if (c) L[k].c = c; if (w) L[k].w = w; }

var ANIM = null;
var SCENES = {};


// scenes_b1.js
function jelly(L, keyBell, keyIn, x, y, r, colB, colIn) { var dome = [], i; for (i = 0; i <= 20; i++) { var a = Math.PI + i / 20 * Math.PI; dome.push([x + r * Math.cos(a), y + r * 0.85 * Math.sin(a)]); } for (i = 0; i <= 16; i++) { var xx = x + r - i / 16 * 2 * r; dome.push([xx, y + r * 0.1 + Math.abs(Math.sin(i / 16 * Math.PI * 4)) * r * 0.12]); } add(L, keyBell, poly(dome), colB); add(L, keyIn, ell(x, y - r * 0.28, r * 0.55, r * 0.4), colIn); }
function m1_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function m1_hole(x, y, w, h, r) { return 'M' + PT(x + r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 0 ' + n1(-r) + ' ' + n1(r) + ' v' + n1(h - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 0 ' + n1(r) + ' ' + n1(r) + ' h' + n1(w - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 0 ' + n1(r) + ' ' + n1(-r) + ' v' + n1(-(h - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 0 ' + n1(-r) + ' ' + n1(-r) + ' Z '; }
function m1_heartPts(cx, cy, k, n) { var out = []; for (var i = 0; i <= n; i++) { var t = Math.PI - i / n * Math.PI * 2, s = Math.sin(t); out.push([cx + k * 16 * s * s * s, cy - k * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); } return out; }

// 1. Market District
function m1_ecg(x0, w, y0, amp, per, ph) { var pts = []; for (var x = 0; x <= w; x += 2) { var u = ((x + ph) % per) / per, y = 0; if (u > 0.30 && u < 0.38) y = -0.16 * Math.sin((u - 0.3) / 0.08 * Math.PI); else if (u > 0.44 && u < 0.47) y = 0.18 * (u - 0.44) / 0.03; else if (u >= 0.47 && u < 0.51) y = 0.18 - 1.18 * (u - 0.47) / 0.04; else if (u >= 0.51 && u < 0.56) y = -1 + 1.28 * (u - 0.51) / 0.05; else if (u >= 0.56 && u < 0.6) y = 0.28 * (1 - (u - 0.56) / 0.04); else if (u > 0.7 && u < 0.82) y = -0.22 * Math.sin((u - 0.7) / 0.12 * Math.PI); pts.push([x0 + x, y0 + y * amp]); } return pts; }
SCENES.nursing = function (W, H, dk, rnd) {
  var ph = H > W, far = Lay(3), mid = Lay(0.8), near = Lay(0);
  var ft = ph ? 9 : 12, wx0 = W * (ph ? 0.06 : 0.03), wx1 = W * (ph ? 0.6 : 0.27), wy0 = H * (ph ? 0.045 : 0.07), wy1 = H * (ph ? 0.29 : 0.5);
  var ctop = H * (ph ? 0.79 : 0.725), fy = H * 0.8, cx1 = ph ? W + 20 : W * 0.6;
  var hy = wy1 - (wy1 - wy0) * 0.34, pc = function (y) { return Math.round(y / H * 100); };
  var sky = dk ? 'linear-gradient(180deg,#0B1029 0%,#18204A ' + pc(hy * 0.6) + '%,#2C2E62 ' + pc(hy) + '%,#3A3468 ' + pc(wy1) + '%,#3A3468 100%)'
    : 'linear-gradient(180deg,#8EB2DE 0%,#C2C6E6 ' + pc(hy * 0.55) + '%,#F4CDBE ' + pc(hy * 0.88) + '%,#FAB08E ' + pc(hy * 1.02) + '%,#F7A487 100%)';
  var C = dk ? {wall: '#352752', frame: '#4A3A6E', floor: '#2C2E52', door: '#3E5A8A', dframe: '#5A4A7E', dwin: '#FFD58A', rail: '#B0786A', board: '#E8E2F0', counter: '#2F7A70', ctop: '#D8C8D8', sign: '#F4ECF6', wire: 'rgba(16,14,28,0.85)', bulb: '#FFD58A', city1: '#262B5A', city2: '#1A1E42', win: '#2A3062', lit: '#FFD38A', tree: '#151935'}
    : {wall: '#FCDDE3', frame: '#FFFFFF', floor: '#D8F0EC', door: '#9ED4EC', dframe: '#FFFFFF', dwin: '#EAF8FF', rail: '#F6B98A', board: '#FFFFFF', counter: '#7CCDBA', ctop: '#FFF6EC', sign: '#FFFFFF', wire: 'rgba(110,96,100,0.55)', bulb: '#FFE2A6', city1: '#B7B4D8', city2: '#9C9CC8', win: '#B2B6DA', lit: '#FFE6C0', tree: '#8E93BE'};
  var cxw = (wx0 + wx1) / 2, ww = wx1 - wx0, wh = wy1 - wy0;
  var mx = wx0 + ww * 0.72, my = wy0 + wh * 0.24, sunx = wx0 + ww * 0.3;
  if (dk) { if (ANIM) ANIM.moon = [mx, my]; else { add(far, 'a', circ(mx, my, 70), 'rgba(240,226,200,0.12)'); add(far, 'b', circ(mx, my, 44), 'rgba(240,226,200,0.16)'); }
    add(mid, 'b', circ(mx, my, ph ? 17 : 22), '#F6ECD6'); add(mid, 'c', circ(mx - 6, my - 5, 5) + circ(mx + 7, my + 6, 3.4) + circ(mx + 4, my - 9, 2.4), 'rgba(214,200,176,0.55)');
    var stars = []; spread(wx0, wy0, ww, hy - wy0 - 20, 42, 42, rnd, 1).forEach(function (c) { if (c.q < 0.55 && Math.hypot(c.x - mx, c.y - my) > 40) { stars.push([c.x, c.y, 0.6 + c.r * 1.1]); add(mid, 'a', circ(c.x, c.y, 0.6 + c.r * 1.1), 'rgba(255,246,226,0.85)'); } }); if (ANIM) ANIM.stars = stars;
    spread(wx0, wy0 + wh * 0.1, ww, wh * 0.4, ww * 0.6, 90, rnd, 0.8).forEach(function (c) { if (c.q < 0.5) add(far, 'c', ell(c.x, c.y, 90, 10) + ell(c.x + 30, c.y - 6, 40, 9), 'rgba(120,120,190,0.22)'); }); }
  else { add(far, 'a', circ(sunx, hy + 6, ww * 0.45), 'rgba(255,214,170,0.35)'); add(far, 'b', circ(sunx, hy + 6, ww * 0.26), 'rgba(255,226,186,0.5)'); add(mid, 'b', circ(sunx, hy + 8, ph ? 26 : 34), '#FFEBC8');
    spread(wx0, wy0 + wh * 0.08, ww, wh * 0.45, ww * 0.55, 70, rnd, 0.8).forEach(function (c) { if (c.q < 0.7) add(far, 'c', ell(c.x, c.y, 90 + c.r * 40, 9 + c.k * 4) + ell(c.x + 34, c.y - 7, 46, 9), c.y > wy0 + wh * 0.32 ? 'rgba(255,206,190,0.85)' : 'rgba(255,236,232,0.8)'); }); }
  var x = wx0 - 10, b1 = '', b2 = '', wins = '', lit = '', wl = [], trees = '';
  while (x < wx1 + 10) { var bw = 18 + rnd() * 34, bt = hy - wh * (0.04 + rnd() * (ph ? 0.16 : 0.2)); b1 += rect(x, bt, bw, wy1 - bt + 4); if (rnd() < 0.25) b1 += rect(x + bw * 0.5 - 1, bt - 14, 2.4, 14); x += bw + 2 + rnd() * 6; }
  add(far, 'd', b1, C.city1);
  x = wx0 - 6;
  while (x < wx1 + 10) { var bw2 = 30 + rnd() * 50, bt2 = hy + wh * (rnd() * 0.12 - 0.02); b2 += rect(x, bt2, bw2, wy1 - bt2 + 4); if (rnd() < 0.4) b2 += poly([[x, bt2 + 1], [x + bw2 / 2, bt2 - 10 - rnd() * 8], [x + bw2, bt2 + 1]]);
    for (var yy = bt2 + 8; yy < wy1 - 6; yy += 11) for (var xx = x + 5; xx < x + bw2 - 7; xx += 9) { var on = rnd() < (dk ? 0.3 : 0.1); if (on) lit += rect(xx, yy, 4, 5); else if (rnd() < 0.7) wins += rect(xx, yy, 4, 5); if (ANIM && rnd() < 0.5) wl.push([xx, yy, on ? 1 : 0]); }
    x += bw2 + 3; }
  for (x = wx0; x < wx1; x += 14 + rnd() * 18) { var tr = 8 + rnd() * 9; trees += circ(x, wy1 - tr * 0.5, tr); }
  add(mid, 'd', b2, C.city2); add(mid, 'e', wins, C.win); add(mid, 'f', lit, C.lit); add(mid, 'g', trees, C.tree);
  if (ANIM) { ANIM.wins = wl; ANIM.winC = [C.win, C.lit]; ANIM.win = [wx0, wy0, wx1, wy1]; ANIM.hy = hy; }
  add(near, 'a', rect(-20, -20, W + 40, wy0 - ft + 20) + rect(-20, wy0 - ft - 1, wx0 - ft + 21, wy1 - wy0 + 2 * ft + 2) + rect(wx1 + ft - 1, wy0 - ft - 1, W - wx1 - ft + 21, wy1 - wy0 + 2 * ft + 2) + rect(-20, wy1 + ft - 1, W + 40, H - wy1), C.wall);
  var fr = rect(wx0 - ft, wy0 - ft, wx1 - wx0 + 2 * ft, wy1 - wy0 + 2 * ft) + m1_hole(wx0, wy0, wx1 - wx0, wy1 - wy0, 3) + rect((wx0 + wx1) / 2 - 3, wy0, 6, wy1 - wy0) + rect(wx0, wy0 + (wy1 - wy0) * 0.32, wx1 - wx0, 6);
  add(near, 'b', fr, C.frame);
  var doors = [], dd = '', dfr = '', dwn = '', rail = '';
  if (ph) doors.push({x: W * 0.68, w: W * 0.26, top: H * 0.37, bot: ctop + 10, n: '104'});
  else { doors.push({x: W * 0.68, w: W * 0.11, top: H * 0.34, bot: fy, n: '101'}); doors.push({x: W * 0.865, w: W * 0.11, top: H * 0.34, bot: fy, n: '102'}); }
  doors.forEach(function (d) { dfr += rect(d.x - 6, d.top - 6, d.w + 12, d.bot - d.top + 6); dd += rect(d.x, d.top, d.w, d.bot - d.top); dwn += rrect(d.x + d.w * 0.3, d.top + (d.bot - d.top) * 0.12, d.w * 0.4, (d.bot - d.top) * 0.28, 4); });
  if (!ph) { add(near, 'c', rect(cx1 - 10, fy, W - cx1 + 30, H - fy + 10), C.floor); [[cx1, W * 0.674], [W * 0.791, W * 0.859], [W * 0.981, W + 10]].forEach(function (r) { rail += rect(r[0], H * 0.6, r[1] - r[0], 6); }); }
  add(near, 'd', dfr + rail, C.dframe); add(near, 'e', dd, C.door); add(near, 'f', dwn, C.dwin); add(near, 'h', rail, C.rail);
  var wb = ph ? [W * 0.06, H * 0.34, W * 0.54, H * 0.2] : [W * 0.31, H * 0.12, W * 0.22, H * 0.3], cp = ph ? [W * 0.66, H * 0.06, W * 0.28, H * 0.17] : [W * 0.548, H * 0.12, W * 0.09, H * 0.16];
  add(near, 'g', rrect(wb[0] - 6, wb[1] - 6, wb[2] + 12, wb[3] + 12, 6) + rrect(cp[0] - 4, cp[1] - 4, cp[2] + 8, cp[3] + 8, 8), dk ? '#8A7AAE' : '#C9B6E4');
  add(near, 'f', rrect(wb[0], wb[1], wb[2], wb[3], 3));
  var nA = 2, sag = ph ? 14 : 18, wire = '', bulbs = [], bst = '', ww2 = wx1 - wx0;
  for (var k = 0; k < nA; k++) { var ax0 = wx0 + ww2 * k / nA, ax1 = wx0 + ww2 * (k + 1) / nA, ay = wy0 + 1; wire += 'M' + PT(ax0, ay) + ' Q' + PT((ax0 + ax1) / 2, ay + sag * 2) + ' ' + PT(ax1, ay) + ' ';
    for (var tt = 0.12; tt < 0.95; tt += 0.17) { var bx = (1 - tt) * (1 - tt) * ax0 + 2 * (1 - tt) * tt * (ax0 + ax1) / 2 + tt * tt * ax1, byy = ay + 2 * (1 - tt) * tt * sag * 2 + 4; bulbs.push([bx, byy]); bst += 'M' + PT(bx, byy) + ' l0 0.1 '; } }
  stk(near, 's', wire, C.wire, 1.3); stk(near, 't', bst, C.bulb, ph ? 5 : 6);
  var mon = ph ? {x: W * 0.58 - 58, y: ctop - 100, w: 116, h: 82} : {x: W * 0.47 - 76, y: ctop - 128, w: 152, h: 106};
  var scr = {x: mon.x + 8, y: mon.y + 8, w: mon.w - 16, h: mon.h - 24};
  if (ANIM) { ANIM.bulbs = bulbs; ANIM.ph = ph; ANIM.ctop = ctop; ANIM.cx1 = cx1; ANIM.fy = fy; ANIM.doors = doors; ANIM.wb = wb; ANIM.cp = cp; ANIM.mon = mon; ANIM.screen = scr; ANIM.ft = ft;
    ANIM.mug = [W * (ph ? 0.18 : 0.09), ctop - (ph ? 34 : 44), ph ? 0.7 : 0.9]; ANIM.lamp = ph ? null : {x: W * 0.05, y: ctop - 128, pool: [W * 0.08, ctop]}; }
  else { add(near, 'g', rect(-20, ctop, cx1 + 20, H - ctop + 10) + rrect(mon.x, mon.y, mon.w, mon.h, 8)); add(near, 'h', rect(-20, ctop - 6, cx1 + 26, 8) + rrect(scr.x, scr.y, scr.w, scr.h, 4), C.ctop); add(near, 'g', '', C.counter); }
  return {sky: sky, far: far, mid: mid, near: near};
};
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
function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  // animation engines

var m1_gc = null;
function m1_ctx() { return m1_gc || (m1_gc = document.createElement('canvas').getContext('2d')); }
function m1_rad(col, r) { var g = m1_ctx().createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); return g; }
function m1_spark(c, x, y, s) { c.moveTo(x, y - s); c.lineTo(x + s * 0.24, y - s * 0.24); c.lineTo(x + s, y); c.lineTo(x + s * 0.24, y + s * 0.24); c.lineTo(x, y + s); c.lineTo(x - s * 0.24, y + s * 0.24); c.lineTo(x - s, y); c.lineTo(x - s * 0.24, y - s * 0.24); c.closePath(); }
function m1_glowAt(c, g, x, y, r, a) { if (a <= 0.003) return; c.save(); c.globalAlpha *= Math.min(1, a); c.translate(x, y); c.scale(r, r); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }
function m1_off(w, h, k) { var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w * k)); cv.height = Math.max(1, Math.ceil(h * k)); var o = cv.getContext('2d'); o.scale(k, k); return {cv: cv, o: o}; }
// Calm clock: the loop runs at a slower pace, the scene moment at full speed
function m1_face(c, x, y, s, o) { o = o || {}; var ink = o.ink || '#3B2A3E'; c.save(); c.fillStyle = ink; c.strokeStyle = ink; c.lineCap = 'round';
  if (o.happy) { c.lineWidth = Math.max(1, s * 0.09); c.beginPath(); c.arc(x - s * 0.36, y + s * 0.04, s * 0.13, Math.PI * 1.1, Math.PI * 1.9); c.moveTo(x + s * 0.36 + s * 0.13 * Math.cos(Math.PI * 1.1), y + s * 0.04 + s * 0.13 * Math.sin(Math.PI * 1.1)); c.arc(x + s * 0.36, y + s * 0.04, s * 0.13, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
  else if (o.sleep) { c.lineWidth = Math.max(1, s * 0.08); c.beginPath(); c.arc(x - s * 0.36, y - s * 0.02, s * 0.13, Math.PI * 0.1, Math.PI * 0.9); c.moveTo(x + s * 0.36 + s * 0.13 * Math.cos(0.1 * Math.PI), y - s * 0.02 + s * 0.13 * Math.sin(0.1 * Math.PI)); c.arc(x + s * 0.36, y - s * 0.02, s * 0.13, Math.PI * 0.1, Math.PI * 0.9); c.stroke(); }
  else { var b = o.blink === undefined ? 1 : Math.max(0.08, o.blink); c.beginPath(); c.ellipse(x - s * 0.36, y, s * 0.11, s * 0.13 * b, 0, 0, 7); c.ellipse(x + s * 0.36, y, s * 0.11, s * 0.13 * b, 0, 0, 7); c.fill(); if (b > 0.6) { c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(x - s * 0.33, y - s * 0.05, s * 0.04, 0, 7); c.arc(x + s * 0.39, y - s * 0.05, s * 0.04, 0, 7); c.fill(); } }
  if (!o.nomouth) { c.lineWidth = Math.max(0.8, s * 0.07); c.beginPath(); if (o.open) { c.fillStyle = '#E8607A'; c.ellipse(x, y + s * 0.24, s * 0.1, s * 0.09, 0, 0, 7); c.fill(); } else { c.arc(x, y + s * 0.12, s * 0.13, Math.PI * 0.2, Math.PI * 0.8); c.stroke(); } }
  if (o.blush !== false) { c.fillStyle = o.blushC || 'rgba(255,110,140,0.45)'; c.beginPath(); c.ellipse(x - s * 0.6, y + s * 0.16, s * 0.15, s * 0.09, 0, 0, 7); c.ellipse(x + s * 0.6, y + s * 0.16, s * 0.15, s * 0.09, 0, 0, 7); c.fill(); }
  c.restore(); }
function m1_blinkAt(t, seed) { var p = (t + seed * 3.7) % 4.3; return p < 0.14 ? Math.abs(p - 0.07) / 0.07 : 1; }
// a little person seen from the side, feet at (x, y); s = head radius
function m1_crayon(kind, w, h, dk) { var O = m1_off(w + 8, h + 8, 1.6), o = O.o; o.translate(4, 4); o.save(); o.shadowColor = 'rgba(60,30,60,0.18)'; o.shadowBlur = 4; o.shadowOffsetY = 2; o.fillStyle = kind === 4 ? '#FFF1C8' : '#FFFFFF'; o.fillRect(0, 0, w, h); o.restore();
  o.lineCap = o.lineJoin = 'round'; o.lineWidth = 2.4;
  function sc(col, f) { o.strokeStyle = col; o.fillStyle = col; o.beginPath(); f(); }
  if (kind === 0) { sc('#FFB830', function () { o.arc(w * 0.5, h * 0.5, h * 0.18, 0, 7); o.fill(); for (var k = 0; k < 8; k++) { var a = k / 8 * 6.28; o.moveTo(w * 0.5 + Math.cos(a) * h * 0.25, h * 0.5 + Math.sin(a) * h * 0.25); o.lineTo(w * 0.5 + Math.cos(a) * h * 0.38, h * 0.5 + Math.sin(a) * h * 0.38); } o.stroke(); }); m1_face(o, w * 0.5, h * 0.5, h * 0.16, {blush: true}); sc('#6CC08A', function () { o.moveTo(2, h - 6); o.lineTo(w - 2, h - 8); o.stroke(); }); }
  else if (kind === 1) { ['#FF6A7A', '#FFB030', '#FFE04A', '#5CC08A', '#5AA8F0', '#A07AE8'].forEach(function (c, k) { sc(c, function () { o.lineWidth = 3; o.arc(w * 0.5, h * 0.85, Math.max(1, w * 0.42 - k * w * 0.06), Math.PI, 0); o.stroke(); }); }); sc('#BFE6FF', function () { o.arc(w * 0.12, h * 0.85, 5, 0, 7); o.arc(w * 0.88, h * 0.85, 5, 0, 7); o.fill(); }); }
  else if (kind === 2) { o.fillStyle = '#FF6A8A'; o.fill(new Path2D(poly(m1_heartPts(w * 0.5, h * 0.44, h * 0.022, 30)))); o.strokeStyle = '#E04A6A'; o.lineWidth = 1.6; o.stroke(new Path2D(poly(m1_heartPts(w * 0.5, h * 0.44, h * 0.022, 30)))); m1_face(o, w * 0.5, h * 0.42, h * 0.14, {happy: true, ink: '#7A2A3A', blush: false}); }
  else if (kind === 3) { sc('#5CC08A', function () { o.moveTo(w * 0.5, h * 0.92); o.lineTo(w * 0.5, h * 0.45); o.stroke(); }); for (var k = 0; k < 6; k++) { var a = k / 6 * 6.28; sc('#FF8FC0', function () { o.arc(w * 0.5 + Math.cos(a) * h * 0.13, h * 0.36 + Math.sin(a) * h * 0.13, h * 0.09, 0, 7); o.fill(); }); } sc('#FFD34A', function () { o.arc(w * 0.5, h * 0.36, h * 0.08, 0, 7); o.fill(); }); sc('#2E2A40', function () { o.arc(w * 0.47, h * 0.35, 1, 0, 7); o.arc(w * 0.53, h * 0.35, 1, 0, 7); o.fill(); }); }
  else if (kind === 4) { o.fillStyle = '#FF8FA3'; o.fill(new Path2D(poly(m1_heartPts(w * 0.5, h * 0.3, h * 0.012, 30)))); o.fillStyle = '#C0507A'; o.font = 'italic 700 ' + Math.round(h * 0.17) + 'px "Comic Sans MS","Segoe Print",cursive'; o.textAlign = 'center'; o.fillText('Thank you!', w * 0.5, h * 0.7); o.strokeStyle = 'rgba(192,80,122,0.4)'; o.lineWidth = 1; o.beginPath(); o.moveTo(w * 0.2, h * 0.84); o.lineTo(w * 0.8, h * 0.84); o.stroke(); }
  return {cv: O.cv, w: w + 8, h: h + 8}; }
function m1_nurseLife(A, v, dk) {
  var W = v.bw, H = v.bh, ph = A.ph, wr = A.win, ft = A.ft, ct = A.ctop, fy = A.fy, cx1 = A.cx1, T0 = -99, i, K = Math.min(1.5, Math.max(1.15, (window.devicePixelRatio || 1) * 0.9));
  var P = dk ? {pat: 'rgba(255,190,220,0.1)', board: '#F2EEF8', ink1: '#3A7ACC', ink2: '#E0507A', ink3: '#2EA88A', panel: '#4A3E6E', off: '#6A5E8E', counter: '#2F7A70', counter2: '#286A62', ctop: '#D8C8D8', sign: '#F4ECF6', signInk: '#2F7A70', scrub: '#4FB8A8', cart: '#8A7AB0', cart2: '#A898CC', metal: '#B8B0C8', chair: '#5A6A9A', seat: '#E2768A', wood: '#8A5A48', plate: '#F4ECF6'}
    : {pat: 'rgba(255,150,175,0.26)', board: '#FFFFFF', ink1: '#3A7ACC', ink2: '#E0507A', ink3: '#2EA88A', panel: '#FFFFFF', off: '#E8DEF2', counter: '#7CCDBA', counter2: '#68BCA8', ctop: '#FFF6EC', sign: '#FFFFFF', signInk: '#2E9A84', scrub: '#5CC8B8', cart: '#B9A6E8', cart2: '#D4C6F4', metal: '#C8C4D4', chair: '#7FA6E0', seat: '#FF8FA3', wood: '#E8B07A', plate: '#FFFFFF'};
  var flagCols = ['#FF7A9A', '#FFC94A', '#7ED6C2', '#B49CFF', '#FF9A6A'];
  var dec = m1_off(W, H, K), o = dec.o; o.lineCap = o.lineJoin = 'round';
  function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  function txt(c, t, x, y, size, col, font) { c.fillStyle = col; c.font = (font || '800 ') + size + 'px "Nunito","Trebuchet MS","Segoe UI",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y); }
  var clip = new Path2D(rect(-20, -20, W + 40, H + 40) + rect(wr[0] - ft, wr[1] - ft, wr[2] - wr[0] + 2 * ft, wr[3] - wr[1] + 2 * ft) + A.doors.map(function (d) { return rect(d.x - 6, d.top - 6, d.w + 12, d.bot - d.top + 6); }).join('') + (ph ? '' : rect(cx1 - 10, fy, W - cx1 + 30, H - fy + 10)));
  o.save(); o.clip(clip, 'evenodd'); o.fillStyle = P.pat; for (var y = 14; y < H; y += 30) for (var x = ((y / 30) % 2) * 18 + 8; x < W; x += 36) o.fill(new Path2D(poly(m1_heartPts(x, y, 0.32, 14)))); o.restore();
  var wb = A.wb; o.fillStyle = P.board; rr(o, wb[0], wb[1], wb[2], wb[3], 3); o.fill();
  o.fillStyle = 'rgba(160,180,210,0.12)'; o.fillRect(wb[0] + wb[2] * 0.62, wb[1] + 4, wb[2] * 0.3, wb[3] * 0.25);
  var bx = wb[0] + 14, by = wb[1] + 18, lh = ph ? 14 : Math.min(22, wb[3] / 9), fs = ph ? 11 : 13;
  txt(o, "You've got this!", wb[0] + wb[2] * (ph ? 0.5 : 0.5), wb[1] + wb[3] * (ph ? 0.2 : 0.14), ph ? 15 : 17, P.ink2, 'italic 800 ');
  o.strokeStyle = P.ink2; o.lineWidth = 1.6; o.fill(new Path2D(poly(m1_heartPts(wb[0] + wb[2] * (ph ? 0.88 : 0.88), wb[1] + wb[3] * (ph ? 0.2 : 0.14), 0.42, 20))));
  var items = ph ? 3 : 5, ly0 = wb[1] + wb[3] * (ph ? 0.42 : 0.3);
  for (i = 0; i < items; i++) { var yy = ly0 + i * lh * (ph ? 1.2 : 1.25); o.strokeStyle = P.ink3; o.lineWidth = 2; o.beginPath(); o.moveTo(bx, yy); o.lineTo(bx + 4, yy + 4); o.lineTo(bx + 11, yy - 4); o.stroke(); o.strokeStyle = 'rgba(58,122,204,0.7)'; o.lineWidth = 2.2; o.beginPath(); o.moveTo(bx + 18, yy); o.lineTo(bx + 18 + (wb[2] * (ph ? 0.32 : 0.45)) * (0.6 + ((i * 37) % 10) / 25), yy); o.stroke(); }
  var sx = wb[0] + wb[2] * (ph ? 0.78 : 0.76), sy = wb[1] + wb[3] * (ph ? 0.62 : 0.55), sr = ph ? 13 : 17; o.strokeStyle = '#F2A23A'; o.lineWidth = 2; o.beginPath(); o.arc(sx, sy, sr, 0, 7); o.stroke(); for (i = 0; i < 8; i++) { var an = i / 8 * 6.28; o.beginPath(); o.moveTo(sx + Math.cos(an) * sr * 1.3, sy + Math.sin(an) * sr * 1.3); o.lineTo(sx + Math.cos(an) * sr * 1.6, sy + Math.sin(an) * sr * 1.6); o.stroke(); } m1_face(o, sx, sy, sr * 0.8, {ink: '#F2A23A', blush: false});
  if (!ph) { var ey = wb[1] + wb[3] * 0.88; o.strokeStyle = P.ink2; o.lineWidth = 2; o.beginPath(); m1_ecg(wb[0] + 16, wb[2] - 32, ey, 12, (wb[2] - 32) / 2.2, 6).forEach(function (q, j) { if (!j) o.moveTo(q[0], q[1]); else o.lineTo(q[0], q[1]); }); o.stroke(); }
  [[wb[0] + 8, wb[1] + 8, '#FF7A9A'], [wb[0] + wb[2] - 10, wb[1] + wb[3] - 10, '#7ED6C2']].forEach(function (m) { o.fillStyle = m[2]; o.beginPath(); o.arc(m[0], m[1], 5, 0, 7); o.fill(); });
  o.fillStyle = dk ? '#8A7AAE' : '#C9B6E4'; o.fillRect(wb[0] + wb[2] * 0.2, wb[1] + wb[3] + 2, wb[2] * 0.6, 6); ['#3A7ACC', '#E0507A', '#2EA88A'].forEach(function (c, j) { o.fillStyle = c; rr(o, wb[0] + wb[2] * 0.3 + j * 26, wb[1] + wb[3] - 1, 20, 5, 2); o.fill(); });
  var cp = A.cp, cols = 7, rows = 6, lights = []; o.fillStyle = P.panel; rr(o, cp[0], cp[1], cp[2], cp[3], 6); o.fill(); o.fillStyle = dk ? '#7ED6C2' : '#7CCDBA'; rr(o, cp[0], cp[1], cp[2], cp[3] * 0.16, 6); o.fill(); o.fillRect(cp[0], cp[1] + cp[3] * 0.1, cp[2], cp[3] * 0.06);
  o.fillStyle = '#FFFFFF'; o.beginPath(); var bcx = cp[0] + cp[2] / 2, bcy = cp[1] + cp[3] * 0.085, bs = cp[3] * 0.05; o.arc(bcx, bcy, bs, Math.PI, 0); o.lineTo(bcx + bs * 1.3, bcy + bs * 0.9); o.lineTo(bcx - bs * 1.3, bcy + bs * 0.9); o.fill();
  for (var r2 = 0; r2 < rows; r2++) for (var c2 = 0; c2 < cols; c2++) { var lx = cp[0] + cp[2] * (0.12 + 0.76 * c2 / (cols - 1)), lyy = cp[1] + cp[3] * (0.28 + 0.62 * r2 / (rows - 1)); lights.push({x: lx, y: lyy, on: 0, c: flagCols[(r2 * 3 + c2) % 5]}); o.fillStyle = P.off; o.beginPath(); o.arc(lx, lyy, Math.min(cp[2] / cols, cp[3] / rows) * 0.28, 0, 7); o.fill(); }
  var lr = Math.min(cp[2] / cols, cp[3] / rows) * 0.28, heartMask = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  A.doors.forEach(function (d, j) { var pw = Math.min(46, d.w * 0.5); o.fillStyle = P.plate; rr(o, d.x + d.w / 2 - pw / 2, d.top - 34, pw, 20, 6); o.fill(); txt(o, d.n, d.x + d.w / 2, d.top - 24, 12, dk ? '#4A3A6E' : '#6A5A9A');
    o.fillStyle = dk ? '#8A7AAE' : '#E2D4F0'; rr(o, d.x + d.w / 2 - 12, d.top - 52, 24, 12, 5); o.fill();
    o.fillStyle = dk ? '#C9C0DA' : '#E8DEF4'; o.beginPath(); o.arc(d.x + d.w * 0.82, d.top + (d.bot - d.top) * 0.52, 4, 0, 7); o.fill();
    o.fillStyle = '#FF8FA3'; o.fill(new Path2D(poly(m1_heartPts(d.x + d.w / 2, d.top + (d.bot - d.top) * 0.7, 0.45, 18)))); });
  var cw = ph ? 34 : 44, chh = ph ? 28 : 36, pics = ph ? [{k: 1, x: wr[2] + 14, y: wr[1] + 10, r: 0.06}] : [{k: 0, x: wr[0] + 4, y: wr[3] + 26, r: -0.06}, {k: 1, x: wr[0] + 62, y: wr[3] + 30, r: 0.05}, {k: 4, x: wr[0] + 122, y: wr[3] + 24, r: -0.03}, {k: 3, x: wr[2] + 10, y: wr[1] + 40, r: 0.05}];
  pics.forEach(function (p) { var sp = m1_crayon(p.k, cw, chh, dk); o.save(); o.translate(p.x + sp.w / 2, p.y + sp.h / 2); o.rotate(p.r); o.drawImage(sp.cv, -sp.w / 2, -sp.h / 2, sp.w, sp.h); o.fillStyle = 'rgba(255,214,120,0.75)'; o.fillRect(-8, -sp.h / 2 - 2, 16, 6); o.restore(); });
  if (!ph) { var hx0 = W * 0.546, hyk = H * 0.37, hbw = W * 0.115; o.fillStyle = P.wood; rr(o, hx0, hyk - 6, hbw, 9, 3); o.fill(); o.strokeStyle = P.metal; o.lineWidth = 2.6; [hx0 + 58, hx0 + hbw - 22].forEach(function (x, hi) { o.beginPath(); o.moveTo(x, hyk); if (hi) o.quadraticCurveTo(x, hyk + 8, x + 5, hyk + 6); else o.lineTo(x, hyk + 16); o.stroke(); });
    o.save(); o.translate(hx0 + 58, hyk); o.scale(2.2, 2.2); var tx = 0, tw = 46, th = 64; hyk = 0; o.fillStyle = P.scrub; o.beginPath(); o.moveTo(tx - 8, hyk + 6); o.lineTo(tx + 8, hyk + 6); o.lineTo(tx + tw * 0.62, hyk + 14); o.lineTo(tx + tw * 0.56, hyk + 26); o.lineTo(tx + tw * 0.44, hyk + 24); o.lineTo(tx + tw * 0.42, hyk + th); o.lineTo(tx - tw * 0.42, hyk + th); o.lineTo(tx - tw * 0.44, hyk + 24); o.lineTo(tx - tw * 0.56, hyk + 26); o.lineTo(tx - tw * 0.62, hyk + 14); o.closePath(); o.fill();
    o.fillStyle = dk ? '#3E9A8C' : '#48B0A2'; o.beginPath(); o.moveTo(tx - 8, hyk + 6); o.lineTo(tx, hyk + 20); o.lineTo(tx + 8, hyk + 6); o.fill(); o.fillRect(tx + 6, hyk + 30, 12, 10);
    o.strokeStyle = '#FF7A9A'; o.lineWidth = 1.2; o.beginPath(); o.moveTo(tx + 12, hyk + 30); o.lineTo(tx + 12, hyk + 44); o.stroke(); o.fillStyle = '#FF7A9A'; o.beginPath(); o.arc(tx + 12, hyk + 30, 3, 0, 7); o.fill(); o.fillStyle = '#FFFFFF'; rr(o, tx + 6, hyk + 44, 12, 15, 2); o.fill(); o.fillStyle = '#9ED4EC'; o.fillRect(tx + 8, hyk + 46, 8, 6); o.fill(new Path2D(poly(m1_heartPts(tx + 12, hyk + 55, 0.12, 10))));
    o.restore(); hyk = H * 0.37; o.save(); var capx = hx0 + hbw - 22; o.translate(capx, hyk); o.scale(1.35, 1.35); o.translate(-capx, -hyk); o.fillStyle = '#FFFFFF'; o.beginPath(); o.moveTo(capx - 18, hyk + 22); o.lineTo(capx - 14, hyk + 6); o.quadraticCurveTo(capx, hyk + 1, capx + 14, hyk + 6); o.lineTo(capx + 18, hyk + 22); o.quadraticCurveTo(capx, hyk + 16, capx - 18, hyk + 22); o.fill(); o.strokeStyle = 'rgba(180,170,200,0.6)'; o.lineWidth = 1; o.stroke(); o.fillStyle = '#FF7A9A'; o.fill(new Path2D(poly(m1_heartPts(capx, hyk + 13, 0.26, 16)))); o.restore(); }
  function ivPole(x, top, bottom) { o.strokeStyle = P.metal; o.lineWidth = 3; o.beginPath(); o.moveTo(x, top); o.lineTo(x, bottom - 6); o.moveTo(x - 14, top + 4); o.lineTo(x + 14, top + 4); o.stroke(); o.lineWidth = 2.4; o.beginPath(); o.moveTo(x - 18, bottom); o.lineTo(x, bottom - 8); o.lineTo(x + 18, bottom); o.stroke(); o.fillStyle = '#6A6A80'; [-18, 0, 18].forEach(function (q) { o.beginPath(); o.arc(x + q, bottom + 1, 3, 0, 7); o.fill(); });
    var bgx = x + 10, bgy = top + 6; o.strokeStyle = P.metal; o.lineWidth = 1.2; o.beginPath(); o.moveTo(x + 10, top + 4); o.lineTo(bgx, bgy); o.stroke(); o.fillStyle = dk ? 'rgba(200,230,255,0.55)' : 'rgba(220,240,255,0.9)'; rr(o, bgx - 11, bgy, 22, 34, 6); o.fill(); o.strokeStyle = dk ? 'rgba(220,240,255,0.8)' : 'rgba(150,190,220,0.9)'; o.stroke(); o.fillStyle = dk ? 'rgba(160,220,255,0.4)' : 'rgba(170,220,255,0.6)'; rr(o, bgx - 9, bgy + 12, 18, 20, 5); o.fill();
    o.fillStyle = '#FFFFFF'; rr(o, bgx - 6, bgy + 5, 12, 6, 2); o.fill(); o.fillStyle = '#FF8FA3'; o.fill(new Path2D(poly(m1_heartPts(bgx, bgy + 8, 0.12, 10))));
    o.fillStyle = dk ? 'rgba(200,230,255,0.6)' : 'rgba(210,235,255,0.95)'; rr(o, bgx - 3, bgy + 36, 6, 12, 2); o.fill(); o.strokeStyle = dk ? 'rgba(220,240,255,0.6)' : 'rgba(150,190,220,0.8)'; o.lineWidth = 1.4; o.beginPath(); o.moveTo(bgx, bgy + 48); o.quadraticCurveTo(bgx + 10, bgy + 90, x + 2, bgy + 110); o.stroke(); o.fillStyle = P.metal; o.fillRect(x - 3, bgy + 106, 6, 6);
    return [bgx, bgy + 40]; }
  var drip = null, bal = null, dog = null;
  if (!ph) {
    var mcx = W * 0.6, mcw = W * 0.062, mch = H * 0.16; o.fillStyle = P.cart; rr(o, mcx, fy - mch, mcw, mch - 6, 6); o.fill(); for (i = 0; i < 4; i++) { o.fillStyle = P.cart2; rr(o, mcx + 5, fy - mch + 8 + i * (mch - 20) / 4, mcw - 10, (mch - 20) / 4 - 4, 3); o.fill(); o.fillStyle = '#FFFFFF'; rr(o, mcx + mcw / 2 - 7, fy - mch + 8 + i * (mch - 20) / 4 + (mch - 20) / 8 - 3, 14, 4, 2); o.fill(); }
    o.fillStyle = '#6A6A80'; [mcx + 8, mcx + mcw - 8].forEach(function (q) { o.beginPath(); o.arc(q, fy - 3, 4, 0, 7); o.fill(); });
    var ppx = mcx + mcw / 2, ppy = fy - mch; o.fillStyle = '#FF9FB0'; o.beginPath(); o.moveTo(ppx - 12, ppy - 18); o.lineTo(ppx + 12, ppy - 18); o.lineTo(ppx + 9, ppy); o.lineTo(ppx - 9, ppy); o.fill(); o.fillStyle = '#5CC08A'; [[-120, 26], [-90, 32], [-60, 24], [-140, 18], [-40, 18]].forEach(function (L) { o.fill(new Path2D(leaf(ppx, ppy - 18, L[1], 6, L[0]))); });
    drip = ivPole(W * 0.828, H * 0.36, fy);
    var wcx = W * 0.925, wcy = fy + (H - fy) * 0.78, WS = 2.15; o.save(); o.translate(wcx, wcy); o.scale(WS, WS);
    o.strokeStyle = P.chair; o.lineWidth = 3.4; o.beginPath(); o.moveTo(14, -78); o.lineTo(14, -34); o.lineTo(-22, -34); o.lineTo(-28, -8); o.lineTo(-36, -8); o.moveTo(14, -78); o.lineTo(24, -80); o.moveTo(-18, -34); o.lineTo(-18, -12); o.stroke();
    o.fillStyle = P.seat; rr(o, -24, -40, 40, 9, 4); o.fill(); rr(o, 8, -76, 10, 40, 4); o.fill(); rr(o, -16, -52, 26, 5, 2); o.fill();
    o.strokeStyle = '#5A5A72'; o.lineWidth = 4; o.beginPath(); o.arc(0, -24, 22, 0, 7); o.stroke(); o.strokeStyle = P.metal; o.lineWidth = 1.2; for (i = 0; i < 8; i++) { var aw = i / 8 * 6.28; o.beginPath(); o.moveTo(0, -24); o.lineTo(Math.cos(aw) * 20, -24 + Math.sin(aw) * 20); o.stroke(); } o.strokeStyle = P.chair; o.lineWidth = 1.6; o.beginPath(); o.arc(0, -24, 16, 0, 7); o.stroke();
    o.fillStyle = '#5A5A72'; o.beginPath(); o.arc(-22, -4, 4.5, 0, 7); o.fill(); o.fillStyle = '#FFFFFF'; o.fill(new Path2D(poly(m1_heartPts(13, -60, 0.2, 12)))); o.restore();
    bal = {ax: wcx + 24 * WS, ay: wcy - 80 * WS, x: wcx - 30, y: fy - 260};
    o.strokeStyle = dk ? 'rgba(200,180,255,0.12)' : 'rgba(120,190,180,0.35)'; o.lineWidth = 1; for (var tx2 = cx1; tx2 < W + 40; tx2 += 44) { o.beginPath(); o.moveTo(tx2, fy); o.lineTo(tx2 + (tx2 - W * 0.8) * 0.5, H); o.stroke(); } [0.35, 0.7].forEach(function (q) { o.beginPath(); o.moveTo(cx1, fy + (H - fy) * q); o.lineTo(W, fy + (H - fy) * q); o.stroke(); });
    dog = {x: W * 0.735, y: fy + (H - fy) * 0.62};
    o.fillStyle = '#FF9FB0'; o.beginPath(); o.ellipse(dog.x, dog.y + 2, 56, 12, 0, 0, 7); o.fill(); o.fillStyle = '#FFC4D0'; o.beginPath(); o.ellipse(dog.x, dog.y - 1, 50, 9, 0, 0, 7); o.fill();
  } else { drip = ivPole(W * 0.06, H * 0.585, ct); bal = {ax: W * 0.06, ay: H * 0.585, x: W * 0.24, y: H * 0.6}; }
  o.fillStyle = P.counter; o.fillRect(-20, ct, cx1 + 20, H - ct + 10); o.fillStyle = P.counter2; o.fillRect(-20, ct + 10, cx1 + 20, 6); if (!ph) { o.fillStyle = P.counter2; o.fillRect(cx1 - 2, ct, 10, H - ct); }
  for (i = 0; i < (ph ? 4 : 6); i++) { o.fillStyle = 'rgba(255,255,255,0.18)'; o.fillRect(-20 + i * (cx1 + 20) / (ph ? 4 : 6) + 10, ct + 26, 4, H - ct); }
  o.fillStyle = P.ctop; o.fillRect(-20, ct - 8, cx1 + 26, 10);
  var sgw = ph ? 190 : 230, sgh = ph ? 36 : 44, sgx = (ph ? W / 2 : cx1 * 0.5) - sgw / 2, sgy = ct + (ph ? 26 : 34); o.fillStyle = P.sign; rr(o, sgx, sgy, sgw, sgh, sgh / 2); o.fill(); o.strokeStyle = '#FF9FB0'; o.lineWidth = 2; o.stroke();
  txt(o, "Nurses' Station", sgx + sgw / 2 + 10, sgy + sgh / 2 + 1, ph ? 17 : 21, P.signInk); o.fillStyle = '#FF7A9A'; o.fill(new Path2D(poly(m1_heartPts(sgx + (ph ? 18 : 22), sgy + sgh / 2 - 1, ph ? 0.5 : 0.6, 18))));
  [[sgx - (ph ? 50 : 70), sgy + 6, 2, -0.08], [sgx + sgw + (ph ? 12 : 20), sgy + 2, 0, 0.07]].forEach(function (q) { if (ph && q[0] < 0) return; var sp = m1_crayon(q[2], cw, chh, dk); o.save(); o.translate(q[0] + sp.w / 2, q[1] + sp.h / 2); o.rotate(q[3]); o.drawImage(sp.cv, -sp.w / 2, -sp.h / 2, sp.w, sp.h); o.fillStyle = 'rgba(255,214,120,0.75)'; o.fillRect(-8, -sp.h / 2 - 2, 16, 6); o.restore(); });
  var s = ph ? 0.72 : 0.9, base = ct - 3;
  function sanitizer(x) { o.fillStyle = dk ? 'rgba(170,220,255,0.6)' : 'rgba(190,230,255,0.95)'; rr(o, x - 12 * s, base - 46 * s, 24 * s, 46 * s, 6 * s); o.fill(); o.fillStyle = dk ? 'rgba(120,200,255,0.5)' : 'rgba(140,205,250,0.7)'; rr(o, x - 10 * s, base - 30 * s, 20 * s, 28 * s, 5 * s); o.fill(); o.fillStyle = '#FFFFFF'; o.fillRect(x - 4 * s, base - 54 * s, 8 * s, 8 * s); o.fillRect(x - 4 * s, base - 58 * s, 18 * s, 5 * s); o.fillStyle = '#FFFFFF'; rr(o, x - 8 * s, base - 26 * s, 16 * s, 10 * s, 2); o.fill(); o.fillStyle = '#5AA8F0'; o.beginPath(); o.arc(x, base - 21 * s, 3 * s, 0, 7); o.fill(); }
  function gloves(x) { o.fillStyle = '#FFFFFF'; rr(o, x - 26 * s, base - 30 * s, 52 * s, 30 * s, 4); o.fill(); o.fillStyle = '#8EC8FF'; o.fillRect(x - 26 * s, base - 12 * s, 52 * s, 5 * s); o.fillStyle = '#7FB6FF'; o.beginPath(); o.ellipse(x, base - 30 * s, 12 * s, 3 * s, 0, 0, 7); o.fill(); o.beginPath(); o.moveTo(x - 7 * s, base - 30 * s); o.quadraticCurveTo(x - 10 * s, base - 46 * s, x - 3 * s, base - 50 * s); o.quadraticCurveTo(x + 4 * s, base - 52 * s, x + 6 * s, base - 44 * s); o.quadraticCurveTo(x + 9 * s, base - 36 * s, x + 6 * s, base - 30 * s); o.fill(); }
  function firstAid(x) { o.fillStyle = '#FFFFFF'; rr(o, x - 28 * s, base - 36 * s, 56 * s, 36 * s, 6 * s); o.fill(); o.fillStyle = '#FF8FA3'; o.fillRect(x - 28 * s, base - 36 * s, 56 * s, 7 * s); o.strokeStyle = '#FF8FA3'; o.lineWidth = 3 * s; o.beginPath(); o.moveTo(x - 10 * s, base - 36 * s); o.quadraticCurveTo(x, base - 48 * s, x + 10 * s, base - 36 * s); o.stroke(); o.fillStyle = '#FF7A9A'; o.fill(new Path2D(poly(m1_heartPts(x, base - 19 * s, 0.5 * s, 18)))); }
  function thermo(x) { o.fillStyle = dk ? '#C8D8F0' : '#FFFFFF'; rr(o, x - 22 * s, base - 9 * s, 44 * s, 9 * s, 4 * s); o.fill(); o.strokeStyle = 'rgba(150,170,200,0.7)'; o.lineWidth = 1; o.stroke(); o.fillStyle = '#7ED6C2'; rr(o, x - 14 * s, base - 7 * s, 16 * s, 5 * s, 2); o.fill(); o.fillStyle = '#FFC94A'; o.beginPath(); o.arc(x + 14 * s, base - 4.5 * s, 2.4 * s, 0, 7); o.fill(); }
  function cuff(x) { o.fillStyle = dk ? '#4A6AA8' : '#6A9AE0'; o.beginPath(); o.ellipse(x, base - 10 * s, 26 * s, 10 * s, 0, 0, 7); o.fill(); o.fillStyle = dk ? '#5A7AB8' : '#8AB4F0'; o.beginPath(); o.ellipse(x, base - 13 * s, 20 * s, 6 * s, 0, 0, 7); o.fill(); o.strokeStyle = '#6A6A80'; o.lineWidth = 2; o.beginPath(); o.moveTo(x + 18 * s, base - 8 * s); o.quadraticCurveTo(x + 36 * s, base - 4 * s, x + 30 * s, base - 22 * s); o.stroke(); o.fillStyle = '#FFFFFF'; o.beginPath(); o.arc(x + 30 * s, base - 28 * s, 8 * s, 0, 7); o.fill(); o.strokeStyle = '#6A6A80'; o.lineWidth = 1.2; o.stroke(); o.beginPath(); o.moveTo(x + 30 * s, base - 28 * s); o.lineTo(x + 34 * s, base - 32 * s); o.stroke(); }
  function flowers(x) { var fc = ['#FF7AA8', '#FFC94A', '#B49CFF', '#FF9A6A']; for (var k = 0; k < 4; k++) { var a = -0.45 + k * 0.3, L = (46 + (k % 2) * 12) * s, tx2 = x + Math.sin(a) * L, ty2 = base - 30 * s - Math.cos(a) * L; o.strokeStyle = '#5CC08A'; o.lineWidth = 2; o.beginPath(); o.moveTo(x, base - 20 * s); o.quadraticCurveTo(x + Math.sin(a) * L * 0.4, base - 30 * s - L * 0.5, tx2, ty2); o.stroke(); o.fillStyle = fc[k]; for (var p = 0; p < 5; p++) { var pa = p / 5 * 6.28; o.beginPath(); o.arc(tx2 + Math.cos(pa) * 5 * s, ty2 + Math.sin(pa) * 5 * s, 4 * s, 0, 7); o.fill(); } o.fillStyle = '#FFF2B0'; o.beginPath(); o.arc(tx2, ty2, 3 * s, 0, 7); o.fill(); }
    o.fillStyle = dk ? 'rgba(160,210,255,0.5)' : 'rgba(170,220,255,0.75)'; o.beginPath(); o.moveTo(x - 10 * s, base - 34 * s); o.lineTo(x + 10 * s, base - 34 * s); o.quadraticCurveTo(x + 18 * s, base - 12 * s, x + 12 * s, base); o.lineTo(x - 12 * s, base); o.quadraticCurveTo(x - 18 * s, base - 12 * s, x - 10 * s, base - 34 * s); o.fill(); }
  function mug(x) { var mw = 44 * s, mh = 50 * s; o.fillStyle = '#FF8FA3'; rr(o, x - mw / 2, base - mh, mw, mh, 7 * s); o.fill(); o.strokeStyle = '#FF8FA3'; o.lineWidth = 6 * s; o.beginPath(); o.arc(x + mw / 2 + 2 * s, base - mh * 0.55, 10 * s, -1.4, 1.4); o.stroke(); o.fillStyle = '#FFFFFF'; o.fillRect(x - mw / 2 + 4 * s, base - mh + 1, mw - 8 * s, 4 * s); }
  function card(x) { o.fillStyle = '#FFF1C8'; o.beginPath(); o.moveTo(x - 20 * s, base); o.lineTo(x - 14 * s, base - 40 * s); o.lineTo(x + 16 * s, base - 40 * s); o.lineTo(x + 20 * s, base); o.fill(); o.fillStyle = '#FF8FA3'; o.fill(new Path2D(poly(m1_heartPts(x + 1, base - 26 * s, 0.38 * s, 16)))); o.fillStyle = '#C0507A'; o.font = 'italic 700 ' + Math.round(7 * s + 2) + 'px "Comic Sans MS",cursive'; o.textAlign = 'center'; o.fillText('Thanks!', x + 1, base - 8 * s); }
  function lamp(x) { var lb = base; o.fillStyle = '#2E5A66'; rr(o, x - 22, lb - 8, 44, 8, 4); o.fill(); o.strokeStyle = '#2E5A66'; o.lineWidth = 5; o.beginPath(); o.moveTo(x, lb - 6); o.lineTo(x + 10, lb - 90); o.lineTo(x + 40, lb - 112); o.stroke(); o.save(); o.translate(x + 40, lb - 112); o.rotate(-0.5); o.fillStyle = '#FF8FA3'; o.beginPath(); o.moveTo(-8, -2); o.lineTo(8, -2); o.lineTo(26, 32); o.lineTo(-26, 32); o.closePath(); o.fill(); o.fillStyle = '#FFFFFF'; o.fillRect(-26, 30, 52, 4); o.restore(); }
  function teddy(x) { o.save(); o.translate(x, base); var b = dk ? '#C8906A' : '#D9A57A', l = '#F4D8BC'; o.fillStyle = b; o.beginPath(); o.ellipse(-9, -4, 6, 5, 0, 0, 7); o.ellipse(9, -4, 6, 5, 0, 0, 7); o.fill(); o.beginPath(); o.ellipse(0, -14, 12, 13, 0, 0, 7); o.fill(); o.fillStyle = l; o.beginPath(); o.ellipse(0, -11, 7, 8, 0, 0, 7); o.fill(); o.fillStyle = b; o.beginPath(); o.arc(-9, -33, 5, 0, 7); o.arc(9, -33, 5, 0, 7); o.arc(0, -27, 11, 0, 7); o.fill(); o.fillStyle = l; o.beginPath(); o.ellipse(0, -24, 5, 4, 0, 0, 7); o.fill(); o.fillStyle = '#FF7A9A'; o.fill(new Path2D(poly(m1_heartPts(0, -12, 0.28, 16)))); m1_face(o, 0, -28, 7, {nomouth: true}); o.fillStyle = '#4A2E2E'; o.beginPath(); o.arc(0, -25, 1.4, 0, 7); o.fill(); o.restore(); }
  var M = A.mon;
  if (ph) { sanitizer(W * 0.06 + 22); mug(W * 0.18); firstAid(W * 0.33); teddy(W * 0.83); thermo(W * 0.9); }
  else { lamp(W * 0.03); mug(W * 0.09); sanitizer(W * 0.135); gloves(W * 0.19); flowers(W * 0.245); firstAid(W * 0.3); card(W * 0.35); thermo(W * 0.385); cuff(W * 0.545); }
  o.fillStyle = dk ? '#C8C0D8' : '#FFFFFF'; rr(o, M.x, M.y, M.w, M.h, 9 * s); o.fill(); o.fillStyle = dk ? '#13252B' : '#24434A'; rr(o, A.screen.x, A.screen.y, A.screen.w, A.screen.h, 5 * s); o.fill();
  o.fillStyle = dk ? '#8A7AAE' : '#B9A6E8'; o.fillRect(M.x + M.w / 2 - 6 * s, M.y + M.h, 12 * s, base - M.y - M.h); rr(o, M.x + M.w / 2 - 30 * s, base - 6, 60 * s, 6, 3); o.fill(); o.fillStyle = '#7ED6C2'; o.beginPath(); o.arc(M.x + M.w - 14 * s, M.y + M.h - 8 * s, 2.6 * s, 0, 7); o.arc(M.x + M.w - 24 * s, M.y + M.h - 8 * s, 2.6 * s, 0, 7); o.fill();
  o.strokeStyle = dk ? '#5A8ADA' : '#5A8AE0'; o.lineWidth = 4 * s; o.beginPath(); o.moveTo(M.x + M.w * 0.62, M.y - 1); o.quadraticCurveTo(M.x + M.w * 0.84, M.y - 10 * s, M.x + M.w + 2, M.y + 8 * s); o.quadraticCurveTo(M.x + M.w + 10 * s, M.y + M.h * 0.5, M.x + M.w + 6 * s, M.y + M.h * 0.8); o.stroke();
  o.beginPath(); o.moveTo(M.x + M.w * 0.62, M.y - 1); o.quadraticCurveTo(M.x + M.w * 0.48, M.y - 8 * s, M.x + M.w * 0.42, M.y - 1); o.stroke(); o.strokeStyle = dk ? '#C8C8D8' : '#B8B8C8'; o.lineWidth = 2.4 * s; o.beginPath(); o.moveTo(M.x + M.w * 0.42, M.y - 1); o.lineTo(M.x + M.w * 0.36, M.y + 4 * s); o.stroke();
  o.fillStyle = '#D8D8E4'; o.beginPath(); o.arc(M.x + M.w + 6 * s, M.y + M.h * 0.8 + 6 * s, 7 * s, 0, 7); o.fill(); o.fillStyle = '#A8A8B8'; o.beginPath(); o.arc(M.x + M.w + 6 * s, M.y + M.h * 0.8 + 6 * s, 4 * s, 0, 7); o.fill();
  // dynamic parts
  var hearts = [], birds = [], nextBird = 5, callOn = [], nextCall = 0.3, mug0 = A.mug;
  function zSprite(col) { var cv = document.createElement('canvas'), c; cv.width = cv.height = 32; c = cv.getContext('2d'); c.fillStyle = col; c.font = '700 26px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('z', 16, 17); return cv; }
  var zMoon = zSprite('rgb(255,246,226)'), zDog = zSprite(dk ? 'rgb(230,220,255)' : 'rgb(120,100,160)');
  function drawZ(c, sp, x, y, px, a) { if (a <= 0.01) return; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.globalAlpha = a; c.drawImage(sp, x - px * 0.6, y - px * 0.9, px * 1.2, px * 1.2); c.globalAlpha = 1; }
  var lightG = m1_rad('rgba(255,210,120,0.8)', 1), callG = m1_rad('rgba(255,190,110,0.7)', 1), dripY = 0;
  var dogC = dk ? ['#E2A866', '#F6D6A8', '#B8803E'] : ['#F2BC72', '#FFE4B8', '#D9964A'];
  function drawDog(c, t, big) { if (!dog) return; var br = 1 + 0.025 * Math.sin(t * 1.5), wag = Math.sin(t * (big ? 6 : 1.2)) * (big ? 0.5 : 0.2), lift = big ? 1 : 0; c.save(); c.translate(dog.x, dog.y); c.scale(1.1, 1.1);
    c.save(); c.translate(-34, -12); c.rotate(-0.6 + wag); c.strokeStyle = dogC[0]; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-14, -8, -22, -2); c.stroke(); c.restore();
    c.fillStyle = dogC[0]; c.beginPath(); c.ellipse(-4, -14 * br, 34, 15 * br, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(-22, -4, 12, 6, 0, 0, 7); c.ellipse(20, -3, 14, 5, 0, 0, 7); c.fill();
    c.fillStyle = '#7ED6C2'; c.beginPath(); c.ellipse(-6, -17 * br, 16, 13 * br, 0, 0, 7); c.fill(); c.fillStyle = '#FFFFFF'; c.fill(new Path2D(poly(m1_heartPts(-6, -18, 0.32, 14))));
    var hy = -22 - lift * 12 + Math.sin(t * 0.4) * 1.5, hx = 30; c.fillStyle = dogC[0]; c.beginPath(); c.ellipse(hx, hy, 15, 13, 0, 0, 7); c.fill(); c.fillStyle = dogC[1]; c.beginPath(); c.ellipse(hx + 9, hy + 5, 9, 6, 0, 0, 7); c.fill(); c.fillStyle = '#3B2A2E'; c.beginPath(); c.ellipse(hx + 16, hy + 2, 3.4, 2.6, 0, 0, 7); c.fill();
    c.fillStyle = dogC[2]; c.save(); c.translate(hx - 8, hy - 6); c.rotate(0.35 + Math.sin(t * 0.7) * 0.06); c.beginPath(); c.ellipse(0, 10, 6, 12, 0, 0, 7); c.fill(); c.restore();
    m1_face(c, hx + 2, hy - 2, 10, big ? {happy: true, open: true, nomouth: true} : {sleep: Math.sin(t * 0.15) > 0, blink: m1_blinkAt(t, 4), nomouth: true});
 c.save(); c.lineCap = 'round'; c.strokeStyle = '#3B2A3E'; c.lineWidth = 0.9; if (big) { c.fillStyle = '#E8607A'; c.beginPath(); c.ellipse(hx + 13, hy + 8.5, 2.6, 2.2, 0, 0, 7); c.fill(); } else { c.beginPath(); c.moveTo(hx + 16, hy + 4.5); c.lineTo(hx + 16, hy + 6.5); c.stroke(); c.beginPath(); c.arc(hx + 13, hy + 6.5, 3, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); } c.restore(); c.restore(); }
  function balloon(c, t, big) { if (!bal) return; var bx = bal.x + Math.sin(t * 0.9) * 6 * (1 + big * 2), byy = bal.y + Math.sin(t * 1.3) * 4 * (1 + big * 2) - big * 14, k = ph ? 1.0 : 1.35;
    c.strokeStyle = dk ? 'rgba(240,220,255,0.6)' : 'rgba(120,90,110,0.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(bal.ax, bal.ay); c.quadraticCurveTo(bx + 14, (byy + bal.ay) / 2, bx, byy + 17 * k + 2); c.stroke();
    c.fillStyle = dk ? '#FF6A90' : '#FF7A9A'; c.fill(new Path2D(poly(m1_heartPts(bx, byy, k, 32)))); c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(bx - 7 * k, byy - 6 * k, 3 * k, 2 * k, -0.6, 0, 7); c.fill(); }
  return {
    step: function (dt, t, f) {
      nextBird -= dt; if (nextBird <= 0 && false) { nextBird = 14 + Math.random() * 10; var y0 = wr[1] + (wr[3] - wr[1]) * (0.25 + Math.random() * 0.2); for (var k = 0; k < 3; k++) birds.push({x: wr[0] - 20 - k * 22, y: y0 + k * 9, v: 30 + k * 3, ph: k}); }
      birds.forEach(function (b) { b.x += b.v * dt * f.s; }); birds = birds.filter(function (b) { return b.x < wr[2] + 30; });
      nextCall -= dt; if (nextCall <= 0) { nextCall = 1.5 + Math.random() * 2.5; var L = lights[Math.floor(Math.random() * lights.length)]; L.t0 = t; L.d = 3 + Math.random() * 2.5; }
      dripY = (t * 0.7) % 1;
      var T = t - T0; if (T > 0 && T < 4.5 && Math.random() < dt * 10) { var src = [[mug0[0], mug0[1]], [A.mon.x + A.mon.w / 2, A.mon.y], dog ? [dog.x + 30, dog.y - 40] : [W * 0.83, ct - 40]][Math.floor(Math.random() * 3)]; hearts.push({x: src[0], y: src[1], t0: t, s: 0.45 + Math.random() * 0.35, dx: (Math.random() - 0.5) * 30, c: flagCols[Math.floor(Math.random() * 4)]}); }
      hearts = hearts.filter(function (h) { return t - h.t0 < 3; });
    },
    drawA: function (ca, t, f) {
      if (A.moon) { var mx = A.moon[0], my = A.moon[1], r = 20; m1_face(ca, mx, my + 1, r * 0.9, {sleep: true, ink: '#9A8A70', blushC: 'rgba(255,150,160,0.5)'}); }
      ca.strokeStyle = 'rgba(90,70,110,0.7)'; ca.lineWidth = 1.5; ca.lineCap = 'round'; birds.forEach(function (b) { var fl = Math.sin(t * 8 + b.ph) * 3; ca.beginPath(); ca.moveTo(b.x - 6, b.y - 2 - fl); ca.quadraticCurveTo(b.x - 3, b.y - 4, b.x, b.y); ca.quadraticCurveTo(b.x + 3, b.y - 4, b.x + 6, b.y - 2 - fl); ca.stroke(); });
    },
    drawB: function (cb, t, f) {
      var T = t - T0, big = T > 0 && T < 5 ? Math.sin(Math.min(1, T / 5) * Math.PI) : 0, heartOn = T > 0.6 && T < 4.8;
      if (!this.hosted) cb.drawImage(dec.cv, 0, 0, W, H);
      cb.save(); cb.globalCompositeOperation = dk ? 'lighter' : 'source-over';
      lights.forEach(function (L, j) { var a = 0, r = j / cols | 0, c = j % cols; if (heartOn) a = heartMask[r][c] === 'X' ? 0.75 + 0.25 * Math.sin(t * 8 + j) : 0; else if (L.t0 !== undefined && t - L.t0 < L.d) a = Math.sin((t - L.t0) / L.d * Math.PI);
        if (a > 0.02) { m1_glowAt(cb, callG, L.x, L.y, lr * 3, a * (dk ? 0.9 : 0.5)); cb.fillStyle = heartOn ? '#FF6A90' : L.c; cb.globalAlpha = a; cb.beginPath(); cb.arc(L.x, L.y, lr, 0, 7); cb.fill(); cb.globalAlpha = 1; } });
      A.doors.forEach(function (d, j) { var a = j === 0 || ph ? 0.55 + 0.45 * Math.sin(t * 2.2) : 0.15; if (big) a = 1; m1_glowAt(cb, callG, d.x + d.w / 2, d.top - 46, 30, a * (dk ? 1 : 0.6)); cb.fillStyle = j === 0 || ph ? 'rgba(255,190,90,' + (0.4 + a * 0.6) + ')' : (dk ? '#8A7AAE' : '#E2D4F0'); cb.beginPath(); if (cb.roundRect) cb.roundRect(d.x + d.w / 2 - 12, d.top - 52, 24, 12, 5); else cb.rect(d.x + d.w / 2 - 12, d.top - 52, 24, 12); cb.fill(); });
      if (dk) A.doors.forEach(function (d) { m1_glowAt(cb, lightG, d.x + d.w / 2, d.top + (d.bot - d.top) * 0.26, d.w * 0.5, 0.35); });
      cb.restore();
      if (drip) { cb.fillStyle = dk ? 'rgba(180,230,255,0.9)' : 'rgba(120,190,240,0.9)'; cb.globalAlpha = Math.min(1, dripY * 5) * (1 - dripY * dripY * dripY); cb.beginPath(); cb.arc(drip[0], drip[1] + dripY * dripY * 9, 1.4, 0, 7); cb.fill(); cb.globalAlpha = 1; }
      if (!ph) { var ckx = W * 0.828, cky = H * 0.17, ckr = 28; cb.fillStyle = '#FF9FB0'; cb.beginPath(); cb.arc(ckx, cky, ckr + 4, 0, 7); cb.fill(); cb.fillStyle = '#FFFFFF'; cb.beginPath(); cb.arc(ckx, cky, ckr, 0, 7); cb.fill(); cb.fillStyle = '#C9B6E4'; for (var q = 0; q < 12; q++) { var aq = q / 12 * 6.28; cb.beginPath(); cb.arc(ckx + Math.cos(aq) * ckr * 0.82, cky + Math.sin(aq) * ckr * 0.82, 1.6, 0, 7); cb.fill(); }
        cb.strokeStyle = '#4A3A6E'; cb.lineCap = 'round'; var hm = t * 0.02, mm = t * 0.25; cb.lineWidth = 3; cb.beginPath(); cb.moveTo(ckx, cky); cb.lineTo(ckx + Math.sin(hm) * ckr * 0.45, cky - Math.cos(hm) * ckr * 0.45); cb.stroke(); cb.lineWidth = 2; cb.beginPath(); cb.moveTo(ckx, cky); cb.lineTo(ckx + Math.sin(mm) * ckr * 0.7, cky - Math.cos(mm) * ckr * 0.7); cb.stroke(); }
      drawDog(cb, t, big > 0.1);
      balloon(cb, t, big);
    },
    drawTop: function (cb, t, f) {
      if (A.moon) { var zz = (t * 0.3) % 1; drawZ(cb, zMoon, A.moon[0] + 20 + zz * 10, A.moon[1] - 20 - zz * 16, 10 + zz * 6, Math.sin(zz * Math.PI) * 0.8); }
      hearts.forEach(function (h) { var u = (t - h.t0) / 3, x = h.x + h.dx * u + Math.sin(u * 7) * 6, y = h.y - u * 120; cb.globalAlpha = Math.sin(u * Math.PI); cb.fillStyle = h.c; cb.fill(new Path2D(poly(m1_heartPts(x, y, h.s * (1 + u * 0.4), 20)))); }); cb.globalAlpha = 1;
      if (dog && !(t - T0 > 0 && t - T0 < 5) && Math.sin(t * 0.15) > 0) { var z = (t * 0.4) % 1; drawZ(cb, zDog, dog.x + 50 + z * 12, dog.y - 46 - z * 22, 10 + z * 5, Math.sin(z * Math.PI)); }
    },
    finish: function (t) { T0 = t; },
    big: function (t) { var T = t - T0; return T > 0 && T < 5 ? Math.sin(T / 5 * Math.PI) : 0; },
    stat: dec.cv, hosted: false
  };
}
// Night Shift: the monitor traces a calm heartbeat, steam curls from the mug
ENGINES.nursing = function (A, v, dk) {
  var W = v.bw, H = v.bh, ph = !v.desk, S = A.screen, M = A.mug, Lp = A.lamp, wr = A.win, wins = A.wins, fades = [], nextW = 0.4, T0 = -99, sparks = [];
  var ww = wr[2] - wr[0], wh = wr[3] - wr[1], life = m1_nurseLife(A, v, dk);
  var lampG = m1_rad(dk ? 'rgba(255,196,120,0.5)' : 'rgba(255,214,150,0.22)', 1), bulbG = m1_rad('rgba(255,206,120,0.85)', 1), moonG = m1_rad('rgba(240,226,200,0.3)', 1), starG = m1_rad('rgba(255,246,226,0.9)', 1), scrG = m1_rad('rgba(110,255,190,0.35)', 1), heartG = m1_rad(dk ? 'rgba(255,120,160,0.6)' : 'rgba(255,120,150,0.45)', 1);
  var ecg = m1_ecg(0, S.w - 12, 0, S.h * 0.36, S.w / 2.2, 10), spd = S.w / 2.6, ecgP = null;
  var lineC = dk ? '120,255,190' : '40,170,120';
  var hb = ph ? [W * 0.04, H * 0.3, W * 0.96, H * 0.72] : [W * 0.03, H * 0.06, W * 0.97, H * 0.66], hbw = hb[2] - hb[0], hbh = hb[3] - hb[1];
  var k = Math.min(hbh * 0.42 / 34, hbw * (ph ? 0.66 : 0.3) / 32), hcx = (hb[0] + hb[2]) / 2 + (ph ? 0 : hbw * 0.04), yb = hb[1] + hbh * 0.78, hp = [], Ls = [0], hs, he;
  (function () { var x; for (x = hb[0] + 6; x < hcx - k * 22; x += 6) hp.push([x, yb]); var bl = m1_ecg(hcx - k * 22, k * 20, yb, k * 5, k * 20, k * 20 * 0.1); bl.forEach(function (p, i) { if (i % 2 === 0) hp.push(p); }); hs = hp.length; m1_heartPts(hcx, yb - 17 * k, k, 90).forEach(function (p) { hp.push(p); }); he = hp.length; for (x = hcx + 6; x <= hb[2] - 6; x += 6) hp.push([x, yb]);
    for (var i = 1; i < hp.length; i++) Ls.push(Ls[i - 1] + Math.hypot(hp[i][0] - hp[i - 1][0], hp[i][1] - hp[i - 1][1])); })();
  var heartP = new Path2D(poly(m1_heartPts(hcx, yb - 17 * k, k, 60)));
  var clouds = dk ? [] : [0, 1, 2].map(function (i) { return {x: wr[0] + ww * (0.15 + i * 0.33), y: wr[1] + wh * (0.12 + 0.1 * (i % 2)), s: 0.8 + i * 0.15, v: 3 + i}; });
  var skyNow = false;
  function cloud(c, x, y, s) { c.beginPath(); c.ellipse(x, y, 70 * s, 14 * s, 0, 0, 7); c.ellipse(x + 26 * s, y - 9 * s, 34 * s, 15 * s, 0, 0, 7); c.ellipse(x - 22 * s, y - 5 * s, 26 * s, 11 * s, 0, 0, 7); c.fill(); }
  function strokePart(c, a, b, w, col) { c.beginPath(); c.moveTo(hp[a][0], hp[a][1]); for (var i = a + 1; i <= b; i++) c.lineTo(hp[i][0], hp[i][1]); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
  return {
    stat: life.stat, set hosted(v) { life.hosted = v; }, maxDpr: 1,
    get uses() { return skyNow ? "ab" : "b"; },
    step: function (dt, t, f) {
      skyNow = !skyNow;
      life.step(dt, t, f);
      if (dk) { nextW -= dt * f.s; if (nextW <= 0 && wins.length) { nextW = 0.6 + Math.random() * 0.9; var i = Math.floor(Math.random() * wins.length); if (!fades.some(function (q) { return q.i === i; })) fades.push({i: i, t0: t, to: wins[i][2] ? 0 : 1}); } }
      fades = fades.filter(function (q) { if (t - q.t0 > 1.4) { wins[q.i][2] = q.to; return false; } return true; });
      clouds.forEach(function (c) { c.x += c.v * f.s * dt; if (c.x > wr[2] + 120) c.x = wr[0] - 120; });
      var T = t - T0; if (T > 2.2 && T < 4.6 && Math.random() < dt * 18) { var a = Math.random() * 6.28, r = k * (12 + Math.random() * 14); sparks.push({x: hcx + Math.cos(a) * r * 1.2, y: yb - 17 * k + 6 * k + Math.sin(a) * r, t0: t, s: 4 + Math.random() * 6}); }
      sparks = sparks.filter(function (p) { return t - p.t0 < 1.4; });
    },
    draw: function (ca, cb, t, f) {
      var i;
      if (skyNow) {
      if (A.moon) { m1_glowAt(ca, moonG, A.moon[0], A.moon[1], 100, 1); }
      if (A.stars) for (i = 0; i < A.stars.length; i += 3) { var s = A.stars[i], tw = Math.pow(0.5 + 0.5 * Math.sin(t * 1.1 * f.s + i * 1.7), 3); if (tw > 0.05) m1_glowAt(ca, starG, s[0], s[1], 2 + s[2] * 3, tw * 0.8); }
      ca.fillStyle = 'rgba(255,236,230,0.6)'; clouds.forEach(function (c) { cloud(ca, c.x, c.y, c.s); });
      life.drawA(ca, t, f);
      fades.forEach(function (q) { var w = wins[q.i], kk = m1_ease((t - q.t0) / 1.4); ca.globalAlpha = kk; ca.fillStyle = A.winC[q.to]; ca.fillRect(w[0], w[1], 4, 5); }); ca.globalAlpha = 1;
      }
      life.drawB(cb, t, f);
      var head = (t * spd * f.s) % (S.w - 12), gap = 16, x0 = S.x + 6, y0 = S.y + S.h * 0.6, n = ecg.length, hi = Math.min(n - 1, Math.round(head / 2)), gi = Math.min(n - 1, Math.round((head + gap) / 2)), lowA = 1 - 0.8 * head / (S.w - 12);
      cb.save(); cb.beginPath(); cb.rect(S.x, S.y, S.w, S.h); cb.clip();
      m1_glowAt(cb, scrG, S.x + S.w / 2, S.y + S.h / 2, S.w * 0.7, dk ? 0.5 : 0.35);
      cb.lineJoin = cb.lineCap = 'round';
      [[5, 0.25], [2, 1]].forEach(function (L) {
        var g1 = cb.createLinearGradient(x0 + head, 0, x0, 0); g1.addColorStop(0, 'rgba(' + lineC.replace('40,170,120', '130,255,200') + ',' + L[1] + ')'); g1.addColorStop(1, 'rgba(130,255,200,' + L[1] * lowA + ')');
        cb.strokeStyle = g1; cb.lineWidth = L[0]; cb.beginPath(); cb.moveTo(x0 + ecg[0][0], y0 + ecg[0][1]); for (var j = 1; j <= hi; j++) cb.lineTo(x0 + ecg[j][0], y0 + ecg[j][1]); cb.stroke();
        if (gi < n - 2) { var g2 = cb.createLinearGradient(x0 + S.w - 12, 0, x0 + head + gap, 0); g2.addColorStop(0, 'rgba(130,255,200,' + L[1] * lowA + ')'); g2.addColorStop(1, 'rgba(130,255,200,' + L[1] * 0.2 + ')'); cb.strokeStyle = g2; cb.beginPath(); cb.moveTo(x0 + ecg[gi][0], y0 + ecg[gi][1]); for (j = gi + 1; j < n; j++) cb.lineTo(x0 + ecg[j][0], y0 + ecg[j][1]); cb.stroke(); }
      });
      cb.fillStyle = '#EFFFF6'; cb.beginPath(); cb.arc(x0 + ecg[hi][0], y0 + ecg[hi][1], 2.2, 0, 7); cb.fill();
      var beat = Math.max(0, Math.sin(((head + 10) % (S.w / 2.2)) / (S.w / 2.2) * Math.PI * 2 - 2.6)); cb.fillStyle = 'rgba(255,130,160,' + (0.55 + 0.45 * beat) + ')'; cb.fill(new Path2D(poly(m1_heartPts(S.x + S.w - 13, S.y + 12, 0.32 + 0.04 * beat, 24))));
      cb.restore();
      cb.lineCap = 'round';
      for (i = 0; i < 3; i++) { var sx = M[0] + (i - 1) * 9 * M[2], hgt = 64 * M[2], gS = cb.createLinearGradient(0, M[1] - 4, 0, M[1] - hgt); gS.addColorStop(0, 'rgba(255,255,255,0)'); gS.addColorStop(0.3, 'rgba(255,255,255,' + (dk ? 0.32 : 0.6) + ')'); gS.addColorStop(1, 'rgba(255,255,255,0)'); cb.strokeStyle = gS; cb.lineWidth = 3.2 * M[2]; cb.beginPath();
        for (var h = 0; h <= hgt; h += 3) { var xx = sx + Math.sin(h * 0.09 - t * 1.5 * f.s + i * 2.1) * 5 * M[2] * (0.3 + h / hgt); if (h === 0) cb.moveTo(xx, M[1] - 4 - h); else cb.lineTo(xx, M[1] - 4 - h); } cb.stroke(); }
      cb.save(); cb.globalCompositeOperation = 'lighter';
      if (Lp) { var R = 200; m1_glowAt(cb, lampG, Lp.x, Lp.y, R, 1); cb.save(); cb.translate(Lp.pool[0], Lp.pool[1]); cb.scale(1, 0.22); m1_glowAt(cb, lampG, 0, 0, R * 0.7, dk ? 1 : 0.6); cb.restore(); }
      A.bulbs.forEach(function (b, j) { var tw = 0.6 + 0.4 * Math.sin(t * 1.3 * f.s + j * 1.9), bg = life.big(t); if (bg > 0) tw = 0.7 + 0.3 * Math.sin(t * 9 + j); m1_glowAt(cb, bulbG, b[0], b[1], (ph ? 11 : 14) * (1 + bg * 0.6), (dk ? 0.9 : 0.5) * tw * (1 + bg)); });
      cb.restore();
      life.drawTop(cb, t, f);
      var gB = cb.createLinearGradient(0, H * 0.82, 0, H); gB.addColorStop(0, 'rgba(0,0,0,0)'); gB.addColorStop(1, dk ? 'rgba(8,6,20,0.35)' : 'rgba(90,60,40,0.14)'); cb.fillStyle = gB; cb.fillRect(0, H * 0.82, W, H * 0.18);
      var T = t - T0;
      if (T >= 0 && T < 6) {
        var al = T < 4.6 ? 1 : 1 - m1_ease((T - 4.6) / 1.2), Lend = Ls[Ls.length - 1] * m1_ease(Math.min(1, T / 2.6)), last = 0; while (last < Ls.length - 1 && Ls[last + 1] <= Lend) last++;
        var beatK = T > 2.4 ? Math.max(Math.exp(-Math.pow((T - 2.9) * 7, 2)), Math.exp(-Math.pow((T - 3.5) * 7, 2))) : 0, fillA = T > 2.0 ? Math.min(1, (T - 2.0) / 0.6) * al : 0;
        cb.save(); if (dk) cb.globalCompositeOperation = 'lighter';
        if (fillA > 0) { cb.globalAlpha = fillA * (0.55 + 0.45 * beatK); cb.save(); cb.translate(hcx, yb - 9 * k); cb.scale(1 + 0.06 * beatK, 1 + 0.06 * beatK); cb.translate(-hcx, -(yb - 9 * k)); cb.fillStyle = dk ? 'rgba(255,110,150,0.32)' : 'rgba(255,150,175,0.4)'; cb.fill(heartP); cb.restore(); m1_glowAt(cb, heartG, hcx, yb - 9 * k, k * 26, fillA * (0.4 + 0.6 * beatK)); }
        cb.globalAlpha = al; cb.lineJoin = cb.lineCap = 'round';
        var st = dk ? 0 : Math.max(0, last - 400);
        strokePart(cb, st, last, 14, 'rgba(' + lineC + ',0.18)'); strokePart(cb, st, last, 6, 'rgba(' + lineC + ',0.45)'); strokePart(cb, st, last, 2.4, dk ? 'rgba(220,255,236,0.95)' : 'rgba(255,255,255,0.95)');
        if (T < 2.7) { var hd = hp[last]; m1_glowAt(cb, scrG, hd[0], hd[1], 26, 1); cb.fillStyle = '#FFFFFF'; cb.beginPath(); cb.arc(hd[0], hd[1], 3, 0, 7); cb.fill(); }
        cb.restore();
      }
      sparks.forEach(function (p) { var a = Math.sin(Math.PI * (t - p.t0) / 1.4); cb.fillStyle = dk ? 'rgba(255,230,240,' + a + ')' : 'rgba(255,190,90,' + a + ')'; cb.beginPath(); m1_spark(cb, p.x, p.y - (t - p.t0) * 10, p.s); cb.fill(); });
    },
    finish: function (t) { T0 = t; life.finish(t); }
  };
};

UIC.nursing = {L: ['#3B7A72', '#24524C', 'rgba(255,255,255,0.84)', '#163130', '#55706C', '#2E8C78', '#2E8C78', '#3FA08A', '#FFFFFF'], D: ['#1E2546', '#0E1226', 'rgba(18,22,44,0.78)', '#EEF2F8', '#A9B2C8', '#7DE0BE', '#7DE0BE', '#A6EED4', '#0E1E1C']};


// Mind Garden life
function setAnim(a) { ANIM = a; }
// buildScene at any size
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
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, UIC: UIC};
})(),
(function(){
var k;

// lib_head.js
function SR(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function PT(x, y) { return n1(x) + ' ' + n1(y); }
function circ(x, y, r) { return 'M' + PT(x - r, y) + ' a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + n1(2 * r) + ' 0 a' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + n1(-2 * r) + ' 0 '; }
function ell(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(2 * rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 0 ' + n1(-2 * rx) + ' 0 '; }
function poly(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' Z '; }
function pline(pts) { return 'M' + pts.map(function (p) { return PT(p[0], p[1]); }).join(' L') + ' '; }
function rect(x, y, w, h) { return 'M' + PT(x, y) + ' h' + n1(w) + ' v' + n1(h) + ' h' + n1(-w) + ' Z '; }
function rrect(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); return 'M' + PT(x + r, y) + ' h' + n1(w - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(r) + ' v' + n1(h - 2 * r) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(r) + ' h' + n1(-(w - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(-r) + ' ' + n1(-r) + ' v' + n1(-(h - 2 * r)) + ' a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(r) + ' ' + n1(-r) + ' Z '; }
function seg(x1, y1, x2, y2) { return 'M' + PT(x1, y1) + ' L' + PT(x2, y2) + ' '; }
function spread(x0, y0, w, h, cw, ch, rnd, jit) { var nx = Math.max(1, Math.round(w / cw)), ny = Math.max(1, Math.round(h / ch)), gx = w / nx, gy = h / ny, out = []; for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var sh = (j % 2) ? gx * 0.25 : -gx * 0.25; out.push({x: x0 + (i + 0.5) * gx + sh * 0.6 + (rnd() - 0.5) * gx * jit, y: y0 + (j + 0.5) * gy + (rnd() - 0.5) * gy * jit, r: rnd(), q: rnd(), k: rnd(), i: i, j: j}); } return out; }
function E() { return {d: '', c: 'none'}; }
function S() { return {d: '', c: 'none', w: 1}; }
// Fills a..h, then the extra fills i..p (drawn after h, before the strokes), then strokes s and t
function Lay(blur) { return {blur: blur, a: E(), b: E(), c: E(), d: E(), e: E(), f: E(), g: E(), h: E(), i: E(), j: E(), k: E(), l: E(), m: E(), n: E(), o: E(), p: E(), s: S(), t: S()}; }
function add(L, k, d, c) { L[k].d += d; if (c) L[k].c = c; }
function stk(L, k, d, c, w) { L[k].d += d; if (c) L[k].c = c; if (w) L[k].w = w; }

var ANIM = null;
var SCENES = {};


// scenes_b1.js
function pad(x, y, r, a0) { var pts = [[x, y]]; for (var i = 0; i <= 26; i++) { var a = a0 + 0.3 + i / 26 * (Math.PI * 2 - 0.6); pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } return poly(pts); }
function jelly(L, keyBell, keyIn, x, y, r, colB, colIn) { var dome = [], i; for (i = 0; i <= 20; i++) { var a = Math.PI + i / 20 * Math.PI; dome.push([x + r * Math.cos(a), y + r * 0.85 * Math.sin(a)]); } for (i = 0; i <= 16; i++) { var xx = x + r - i / 16 * 2 * r; dome.push([xx, y + r * 0.1 + Math.abs(Math.sin(i / 16 * Math.PI * 4)) * r * 0.12]); } add(L, keyBell, poly(dome), colB); add(L, keyIn, ell(x, y - r * 0.28, r * 0.55, r * 0.4), colIn); }
function m2_offset(pts, d) {
  var out = [], n = pts.length;
  function nrm(a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; }
  for (var i = 0; i < n; i++) {
    var n0 = i > 0 ? nrm(pts[i - 1], pts[i]) : null, n1 = i < n - 1 ? nrm(pts[i], pts[i + 1]) : null;
    if (!n0) n0 = n1; if (!n1) n1 = n0;
    var mx = n0[0] + n1[0], my = n0[1] + n1[1], ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
    var k = d / Math.max(0.3, mx * n0[0] + my * n0[1]);
    out.push([pts[i][0] + mx * k, pts[i][1] + my * k]);
  }
  return out;
}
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
function m2_faceD(x, y, s, happy) { var e = s * 0.3, er = s * 0.075, o = {eyes: '', blush: ell(x - s * 0.5, y + s * 0.16, s * 0.15, s * 0.09) + ell(x + s * 0.5, y + s * 0.16, s * 0.15, s * 0.09), smile: 'M' + PT(x - s * 0.14, y + s * 0.12) + ' Q' + PT(x, y + s * 0.3) + ' ' + PT(x + s * 0.14, y + s * 0.12) + ' '};
  if (happy) o.eyes = 'M' + PT(x - e - er * 1.6, y) + ' Q' + PT(x - e, y - er * 2.4) + ' ' + PT(x - e + er * 1.6, y) + ' M' + PT(x + e - er * 1.6, y) + ' Q' + PT(x + e, y - er * 2.4) + ' ' + PT(x + e + er * 1.6, y) + ' ';
  else o.eyes = circ(x - e, y, er) + circ(x + e, y, er); return o; }

// 1. Code Night
SCENES.compsci = function (W, H, dk, rnd) {
  var ph = H > W, far = Lay(16), refl = Lay(0.9), mid = Lay(0.5), near = Lay(0), Z = ph ? 1 : Math.min(1, W / 1100);
  var sky = dk ? 'radial-gradient(60% 50% at 0% 100%,rgba(255,80,170,0.22) 0%,rgba(255,80,170,0) 100%),radial-gradient(60% 50% at 100% 0%,rgba(60,220,230,0.18) 0%,rgba(60,220,230,0) 100%),radial-gradient(120% 95% at 50% 55%,#231B52 0%,#1A1442 55%,#120E30 100%)'
    : 'radial-gradient(60% 50% at 0% 100%,rgba(255,170,210,0.45) 0%,rgba(255,170,210,0) 100%),radial-gradient(60% 50% at 100% 0%,rgba(190,170,255,0.35) 0%,rgba(190,170,255,0) 100%),radial-gradient(120% 95% at 50% 55%,#EEFBF5 0%,#D8F4E9 60%,#C4EDDF 100%)';
  var C = dk ? {pour: 'rgba(150,90,230,0.2)', dot: 'rgba(170,150,255,0.16)', trace: '#3F3C96', silk: 'rgba(190,170,255,0.3)', shadow: 'rgba(4,0,16,0.5)', pad: '#E0B04E', via: '#E0B04E', water: '#2F8FB8',
      side: '#150F30', top: '#2E2660', metal: '#5A5390', sleeve: '#9A3F86', accent: '#FF6FA8', led: '#3A3460', die: '#FFC77A', hi: 'rgba(200,170,255,0.3)', glyph: 'rgba(130,250,235,0.9)', gsh: 'rgba(0,0,0,0.35)', mark: 'rgba(14,8,30,0.85)', duck: '#F2C94C'}
    : {pour: 'rgba(255,175,210,0.26)', dot: 'rgba(120,90,200,0.13)', trace: '#8ED7C0', silk: 'rgba(255,255,255,0.9)', shadow: 'rgba(90,70,150,0.18)', pad: '#E8B85A', via: '#E2B055', water: '#8FDDF2',
      side: '#5B4E9E', top: '#8576D0', metal: '#EEF0FA', sleeve: '#F7A8C8', accent: '#FF7FA6', led: '#FFFFFF', die: '#FFD86B', hi: 'rgba(255,255,255,0.45)', glyph: 'rgba(255,255,255,0.96)', gsh: 'rgba(90,70,150,0.2)', mark: 'rgba(50,40,90,0.8)', duck: '#FFD84A'};
  function sc(y) { return (0.84 + 0.3 * Math.max(0, Math.min(1, y / H))) * Z; }
  if (dk) { add(far, 'a', ell(W * 0.5, -60, W * 0.8, H * 0.14), 'rgba(90,170,200,0.10)'); }
  else { add(far, 'a', ell(W * 0.5, -60, W * 0.8, H * 0.14), 'rgba(255,255,255,0.55)'); add(far, 'b', circ(W * 0.86, H * 0.78, 200) + circ(W * 0.14, H * 0.82, 180), 'rgba(255,255,255,0.3)'); }
  var L = ph ? [
      {t: 'cpu', x: 0.6, y: 0.84, w: 108, h: 108, n: 4},
      {t: 'ram', x: 0.2, y: 0.62, w: 44, h: 96, n: 3},
      {t: 'chip', x: 0.8, y: 0.16, w: 64, h: 44, n: 4, sides: 'ws'},
      {t: 'chip', x: 0.22, y: 0.36, w: 40, h: 54, n: 3, sides: 'es'},
      {t: 'caps', x: 0.14, y: 0.1}, {t: 'xtal', x: 0.86, y: 0.32}, {t: 'coin', x: 0.84, y: 0.56, r: 34},
      {t: 'chip', x: 0.68, y: 0.44, w: 34, h: 26, n: 2, sides: 'ew'}, {t: 'hdr', x: 0.2, y: 0.93, n: 5}, {t: 'caps', x: 0.92, y: 0.7}, {t: 'pool', x: 0.25, y: 0.795, w: 104, h: 54}, {t: 'btn', x: 0.42, y: 0.66}, {t: 'chip', x: 0.5, y: 0.2, w: 30, h: 24, n: 2, sides: 'ns'}
    ] : [
      {t: 'cpu', x: 0.84, y: 0.68, w: 150, h: 150, n: 5},
      {t: 'ram', x: 0.17, y: 0.74, w: 50, h: 120, n: 3},
      {t: 'chip', x: 0.84, y: 0.17, w: 96, h: 60, n: 5, sides: 'wse'},
      {t: 'chip', x: 0.3, y: 0.26, w: 64, h: 46, n: 4, sides: 'esw'},
      {t: 'chip', x: 0.52, y: 0.84, w: 70, h: 48, n: 4, sides: 'new'},
      {t: 'chip', x: 0.62, y: 0.36, w: 40, h: 30, n: 2, sides: 'ew'},
      {t: 'caps', x: 0.1, y: 0.14}, {t: 'xtal', x: 0.66, y: 0.12}, {t: 'coin', x: 0.1, y: 0.42, r: 40},
      {t: 'hdr', x: 0.34, y: 0.95, n: 8}, {t: 'btn', x: 0.66, y: 0.66}, {t: 'chip', x: 0.44, y: 0.56, w: 34, h: 26, n: 2, sides: 'ns'}, {t: 'btn', x: 0.96, y: 0.4},
      {t: 'caps', x: 0.9, y: 0.9}, {t: 'pool', x: 0.665, y: 0.9, w: 132, h: 64}, {t: 'chip', x: 0.08, y: 0.94, w: 60, h: 40, n: 3, sides: 'ne'}, {t: 'chip', x: 0.24, y: 0.06, w: 52, h: 34, n: 3, sides: 'se'}, {t: 'xtal', x: 0.36, y: 0.68}
    ];
  var G = 4, gw = Math.ceil((W + 80) / G), gh = Math.ceil((H + 80) / G), occ = new Int32Array(gw * gh);
  function cell(x, y) { var i = Math.floor((x + 40) / G), j = Math.floor((y + 40) / G); return i < 0 || j < 0 || i >= gw || j >= gh ? -1 : j * gw + i; }
  function mark(x0, y0, x1, y1, id) { for (var y = y0; y <= y1; y += G) for (var x = x0; x <= x1; x += G) { var c = cell(x, y); if (c >= 0) occ[c] = id; } }
  var parts = [], lanes = [], traceD = '', viaD = '', viaR = '', shadow = '', sideD = '', topD = '', metalD = '', sleeveD = '', accD = '', ledD = '', dieD = '', hiD = '', silk = '', marks = '', leds = [], pins = '', rimD = '', faceE = '', waterD = '', ripD = '', duckD = '';
  L.forEach(function (o, i) { o.cx = W * o.x; o.cy = H * o.y; o.s = sc(o.cy); o.id = 1000 + i; if (o.w) { o.W = o.w * o.s; o.H = o.h * o.s; mark(o.cx - o.W / 2 - 8, o.cy - o.H / 2 - 8, o.cx + o.W / 2 + 8, o.cy + o.H / 2 + 14, o.id); } else { var r = (o.r || 30) * o.s; mark(o.cx - r - 6, o.cy - r - 6, o.cx + r + 6, o.cy + r + 10, o.id); } });
  var bunN = 1;
  function route(o, side, n, sp) {
    var bun = bunN++;
    var d0 = side === 'n' ? [0, -1] : side === 's' ? [0, 1] : side === 'e' ? [1, 0] : [-1, 0], bx = -d0[1], by = d0[0];
    var bend = rnd() < 0.5 ? 1 : -1, ex = side === 'e' || side === 'w' ? o.W / 2 : o.H / 2, P0 = [o.cx + d0[0] * ex, o.cy + d0[1] * ex];
    var L0 = 12 + rnd() * 16, D = 16 + rnd() * 40, L1 = 30 + rnd() * 120, D2 = 20 + rnd() * 50, cap = 140 + rnd() * (ph ? 300 : 520);
    var c = [P0, [P0[0] + d0[0] * L0, P0[1] + d0[1] * L0]]; var p = c[1];
    p = [p[0] + (d0[0] + bx * bend) * D * 0.7071, p[1] + (d0[1] + by * bend) * D * 0.7071]; c.push(p);
    p = [p[0] + d0[0] * L1, p[1] + d0[1] * L1]; c.push(p);
    var b2 = rnd() < 0.6 ? -bend : bend; p = [p[0] + (d0[0] + bx * b2) * D2 * 0.7071, p[1] + (d0[1] + by * b2) * D2 * 0.7071]; c.push(p);
    p = [p[0] + d0[0] * 1400, p[1] + d0[1] * 1400]; c.push(p);
    for (var k = 0; k < n; k++) {
      var off = (k - (n - 1) / 2) * sp, ln = m2_offset(c, off), id = bun * 16 + k, Ls = m2_len(ln), out = [ln[0]], blocked = false, total = Math.min(Ls[Ls.length - 1], cap * (0.8 + rnd() * 0.4)), seg = 1;
      for (var s = 2; s <= total; s += 2) {
        while (seg < ln.length - 1 && Ls[seg] < s) { out.push(ln[seg]); seg++; }
        var f = (s - Ls[seg - 1]) / Math.max(1e-6, Ls[seg] - Ls[seg - 1]), x = ln[seg - 1][0] + (ln[seg][0] - ln[seg - 1][0]) * f, y = ln[seg - 1][1] + (ln[seg][1] - ln[seg - 1][1]) * f;
        if (x < -30 || y < -30 || x > W + 30 || y > H + 30) { out.push([x, y]); break; }
        var hit = false; if (s > 10) for (var dy = -1; dy <= 1 && !hit; dy++) for (var dx = -1; dx <= 1; dx++) { var cc = cell(x + dx * G, y + dy * G); if (cc >= 0 && occ[cc] && occ[cc] !== o.id && Math.floor(occ[cc] / 16) !== bun) { hit = true; break; } }
        if (hit) { blocked = true; break; }
        var me = cell(x, y); if (me >= 0 && occ[me] !== o.id) occ[me] = id; out.push([x, y]); if (s + 2 > total) { blocked = true; }
      }
      var simp = [out[0]]; for (var q = 1; q < out.length - 1; q++) { var a = simp[simp.length - 1], b = out[q], cN = out[q + 1], cr = (b[0] - a[0]) * (cN[1] - b[1]) - (b[1] - a[1]) * (cN[0] - b[0]); if (Math.abs(cr) > 0.5) simp.push(b); } simp.push(out[out.length - 1]);
      var Lt = m2_len(simp), tl = Lt[Lt.length - 1];
      if (tl < 26) continue;
      if (blocked) { var e = simp[simp.length - 1], pr = simp[simp.length - 2], ux = (e[0] - pr[0]), uy = (e[1] - pr[1]), ul = Math.hypot(ux, uy) || 1, cut = Math.min(8, ul * 0.5); e = [e[0] - ux / ul * cut, e[1] - uy / ul * cut]; simp[simp.length - 1] = e; viaD += circ(e[0], e[1], 3.6); viaR += circ(e[0], e[1], 1.5); }
      traceD += pline(simp); lanes.push({p: simp, L: m2_len(simp), from: o.t, k: rnd()});
    }
  }
  L.slice().sort(function (a, b) { return a.cy - b.cy; }).forEach(function (o) {
    var s = o.s, x = o.cx, y = o.cy, dep = 7 * s;
    if (o.t === 'cpu' || o.t === 'chip' || o.t === 'ram') {
      var n = o.n, sp = 8.5 * s;
      var sides = o.sides || (o.t === 'cpu' ? 'nesw' : o.t === 'ram' ? 'ew' : 'ew');
      var chips = o.t === 'ram' ? [0] : [0];
      shadow += rrect(x - o.W / 2 + 5, y - o.H / 2 + 9, o.W + 6, o.H + 8, 6 * s);
      sides.split('').forEach(function (sd) { var cnt = o.t === 'ram' ? Math.round(o.H / sp * 0.75) : n * 2, span = (sd === 'e' || sd === 'w' ? o.H : o.W) * 0.8; for (var k = 0; k < cnt; k++) { var u = -span / 2 + span * (k + 0.5) / cnt; if (sd === 'e') pins += rect(x + o.W / 2 - 1, y + u - 1.2 * s, 6 * s, 2.4 * s); if (sd === 'w') pins += rect(x - o.W / 2 - 6 * s + 1, y + u - 1.2 * s, 6 * s, 2.4 * s); if (sd === 'n') pins += rect(x + u - 1.2 * s, y - o.H / 2 - 6 * s + 1, 2.4 * s, 6 * s); if (sd === 's') pins += rect(x + u - 1.2 * s, y + o.H / 2 + dep - 1, 2.4 * s, 6 * s); } });
      sideD += rrect(x - o.W / 2, y - o.H / 2 + dep * 0.4, o.W, o.H + dep * 0.6, 4 * s);
      topD += rrect(x - o.W / 2, y - o.H / 2, o.W, o.H - dep * 0.1, 4 * s);
      hiD += rrect(x - o.W / 2 + 2, y - o.H / 2 + 1, o.W - 4, 2.2, 1);
      marks += circ(x - o.W / 2 + 7 * s, y - o.H / 2 + 7 * s, 2.4 * s);
      silk += rrect(x - o.W / 2 - 12 * s, y - o.H / 2 - 12 * s, o.W + 24 * s, o.H + 24 * s + dep, 4);
      if (o.t === 'cpu') { var hs = o.W * 0.62; metalD += rrect(x - hs / 2, y - hs / 2 - 2, hs, hs, 10 * s); o.die = {x: x, y: y - 2, r: hs * 0.5}; if (!ANIM) { var fc = m2_faceD(x, y - 2, hs * 0.42, false); faceE += fc.eyes; accD += fc.blush; marks += fc.smile; } }
      else if (o.t === 'ram') { for (var ri = 0; ri < 3; ri++) dieD += rrect(x - o.W * 0.3, y - o.H * 0.4 + ri * o.H * 0.28, o.W * 0.6, o.H * 0.2, 3); }
      else if (o.W > 50) { for (var wi = 0; wi < 3; wi++) dieD += rrect(x - o.W * 0.3 + wi * o.W * 0.22, y - o.H * 0.12, o.W * 0.14, o.H * 0.24, 2); }
      sides.split('').forEach(function (sd) { var cnt = o.t === 'cpu' ? n : o.t === 'ram' ? 3 : n; route(o, sd, cnt, sp); });
      if (o.t !== 'ram' && o.W > 50) { var lx = x + o.W / 2 + 20 * s, ly = y + o.H / 2 + 16 * s; if (lx > W - 20) lx = x - o.W / 2 - 22 * s; leds.push({x: lx, y: ly, s: s, c: leds.length % 3}); }
    } else if (o.t === 'caps') {
      [[0, 0, 26], [58, 14, 20], [10, 62, 18], [-44, 40, 15]].forEach(function (c) { var cx = x + c[0] * s, cy = y + c[1] * s, r = c[2] * s, hgt = r * 0.9; shadow += ell(cx + 6, cy + hgt + 6, r * 1.05, r * 0.6); sleeveD += rect(cx - r, cy, r * 2, hgt) + ell(cx, cy + hgt, r, r * 0.55); metalD += ell(cx, cy, r, r * 0.55); marks += seg(cx - r * 0.55, cy, cx + r * 0.55, cy) + seg(cx, cy - r * 0.32, cx, cy + r * 0.32); silk += circ(cx, cy + hgt * 0.5, r + 7); hiD += rect(cx - r * 0.7, cy + 3, r * 0.22, hgt - 4); });
      mark(x - 60 * s, y - 40 * s, x + 90 * s, y + 100 * s, o.id);
    } else if (o.t === 'xtal') {
      var w = 46 * s, h = 18 * s; shadow += rrect(x - w / 2 + 5, y - h / 2 + 8, w, h + 4, h / 2); sideD += rrect(x - w / 2, y - h / 2 + 4, w, h + 3, h / 2); metalD += rrect(x - w / 2, y - h / 2, w, h, h / 2); hiD += rrect(x - w / 2 + h * 0.4, y - h / 2 + 2, w - h * 0.8, 2.4, 1);
      pins += rect(x - w / 2 - 7, y - 1.3, 8, 2.6) + rect(x + w / 2 - 1, y - 1.3, 8, 2.6); mark(x - w / 2 - 14, y - h, x + w / 2 + 14, y + h + 6, o.id);
      [[-1], [1]].forEach(function (q) { var e = q[0], st = [x + e * (w / 2 + 7), y], pts = [st, [st[0] + e * 16, st[1]], [st[0] + e * 30, st[1] + 14], [st[0] + e * 30, st[1] + 60 + rnd() * 40]]; traceD += pline(pts); viaD += circ(pts[3][0], pts[3][1], 3.6); viaR += circ(pts[3][0], pts[3][1], 1.5); lanes.push({p: pts, L: m2_len(pts), from: 'xtal', k: rnd()}); pts.forEach(function (pp) { var cc = cell(pp[0], pp[1]); if (cc >= 0) occ[cc] = 9; }); for (var u = 0; u < 1; u += 0.05) { var a = pts[2], b = pts[3]; var cc2 = cell(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); if (cc2 >= 0) occ[cc2] = 9; } });
    } else if (o.t === 'coin') {
      var r = o.r * s; shadow += ell(x + 7, y + 12, r * 1.04, r * 0.98); sideD += circ(x, y + 5, r); metalD += circ(x, y, r); marks += circ(x, y, r * 0.78); hiD += 'M' + PT(x - r * 0.62, y - r * 0.38) + ' A' + n1(r * 0.72) + ' ' + n1(r * 0.72) + ' 0 0 1 ' + PT(x - r * 0.05, y - r * 0.72) + ' L' + PT(x - r * 0.05, y - r * 0.6) + ' A' + n1(r * 0.6) + ' ' + n1(r * 0.6) + ' 0 0 0 ' + PT(x - r * 0.52, y - r * 0.3) + ' Z ';
      marks += seg(x - r * 0.18, y, x + r * 0.18, y) + seg(x, y - r * 0.18, x, y + r * 0.18); silk += circ(x, y + 2, r + 9);
    } else if (o.t === 'hdr') {
      var pw = 18 * s, hw = o.n * pw; shadow += rrect(x - hw / 2 + 5, y - pw / 2 + 8, hw, pw + 6, 3); sideD += rrect(x - hw / 2, y - pw / 2 + 3, hw, pw + 4, 3); topD += rrect(x - hw / 2, y - pw / 2, hw, pw, 3);
      for (var hk = 0; hk < o.n; hk++) { var px = x - hw / 2 + pw * (hk + 0.5); metalD += rect(px - 3 * s, y - 3 * s, 6 * s, 6 * s); var st2 = [px, y - pw / 2 - 2], pts2 = [st2, [st2[0], st2[1] - 20 - (hk % 2) * 10]]; } mark(x - hw / 2 - 6, y - pw, x + hw / 2 + 6, y + pw, o.id);
      var hd = {cx: x, cy: y - pw / 2 + 2, W: hw - pw * 0.6, H: 0, s: s, id: o.id, t: 'hdr'}; hd.H = 0; route({cx: x, cy: y, W: hw, H: pw, s: s, id: o.id, t: 'hdr'}, 'n', Math.min(o.n, 6), pw);
      silk += rrect(x - hw / 2 - 6, y - pw / 2 - 6, hw + 12, pw + 14, 3);
    } else if (o.t === 'pool') {
      var pw = o.W, ph2 = o.H; shadow += rrect(x - pw / 2 + 5, y - ph2 / 2 + 8, pw + 4, ph2 + 6, 14); rimD += rrect(x - pw / 2 - 7, y - ph2 / 2 - 7, pw + 14, ph2 + 18, 15);
      var nf = Math.round(pw / 10); for (var fi = 0; fi < nf; fi++) metalD += rect(x - pw / 2 - 4 + fi * (pw + 8) / nf, y - ph2 / 2 - 14 * s, 4 * s, 10 * s); metalD += rrect(x - pw / 2 - 6, y - ph2 / 2 - 6, pw + 12, 6, 3);
      waterD += rrect(x - pw / 2, y - ph2 / 2, pw, ph2, 10); ripD += ell(x - pw * 0.25, y + ph2 * 0.1, pw * 0.12, ph2 * 0.08) + ell(x + pw * 0.28, y - ph2 * 0.15, pw * 0.08, ph2 * 0.06);
      o.pool = {x: x, y: y, w: pw, h: ph2};
      if (!ANIM) { var ds = 15 * s; duckD += ell(x, y + 2, ds * 1.1, ds * 0.7) + circ(x + ds * 0.55, y - ds * 0.5, ds * 0.48); accD += poly([[x + ds * 0.95, y - ds * 0.55], [x + ds * 1.35, y - ds * 0.45], [x + ds * 0.95, y - ds * 0.32]]); faceE += circ(x + ds * 0.65, y - ds * 0.6, ds * 0.08); }
    } else if (o.t === 'btn') {
      var bw = 34 * s; shadow += rrect(x - bw / 2 + 5, y - bw / 2 + 8, bw, bw + 4, 4); sideD += rrect(x - bw / 2, y - bw / 2 + 4, bw, bw + 2, 4); metalD += rrect(x - bw / 2, y - bw / 2, bw, bw, 4); accD += circ(x, y - 1, bw * 0.3); hiD += ell(x - bw * 0.08, y - bw * 0.12, bw * 0.12, bw * 0.06);
      pins += rect(x - bw / 2 - 5, y - bw * 0.3, 6, 3) + rect(x + bw / 2 - 1, y - bw * 0.3, 6, 3) + rect(x - bw / 2 - 5, y + bw * 0.25, 6, 3) + rect(x + bw / 2 - 1, y + bw * 0.25, 6, 3);
      silk += rrect(x - bw / 2 - 9, y - bw / 2 - 9, bw + 18, bw + 20, 3);
    }
  });
  var smd = '', smdEnd = '';
  spread(20, 20, W - 40, H - 40, ph ? 90 : 120, ph ? 100 : 110, rnd, 0.9).forEach(function (c) {
    if (c.q > 0.6) return; var s = sc(c.y), hor = c.k < 0.6, w = (hor ? 16 : 8) * s, h = (hor ? 8 : 16) * s, ok = true;
    for (var yy = c.y - h; yy <= c.y + h + 4 && ok; yy += G) for (var xx = c.x - w; xx <= c.x + w; xx += G) { var cc = cell(xx, yy); if (cc >= 0 && occ[cc]) { ok = false; break; } }
    if (!ok) return; mark(c.x - w, c.y - h, c.x + w, c.y + h, 7);
    if (c.r < 0.3 && leds.length < (ph ? 7 : 11)) { leds.push({x: c.x, y: c.y, s: s, c: Math.floor(c.k * 3)}); return; }
    shadow += rect(c.x - w / 2 + 3, c.y - h / 2 + 5, w, h + 2); smd += rect(c.x - w / 2, c.y - h / 2, w, h);
    smdEnd += hor ? rect(c.x - w / 2, c.y - h / 2, w * 0.24, h) + rect(c.x + w / 2 - w * 0.24, c.y - h / 2, w * 0.24, h) : rect(c.x - w / 2, c.y - h / 2, w, h * 0.24) + rect(c.x - w / 2, c.y + h / 2 - h * 0.24, w, h * 0.24);
    silk += rrect(c.x - w / 2 - 4, c.y - h / 2 - 4, w + 8, h + 8, 2);
  });
  leds.forEach(function (l) { var w = 12 * l.s, h = 8 * l.s; shadow += rrect(l.x - w / 2 + 3, l.y - h / 2 + 5, w, h + 2, 2); ledD += rrect(l.x - w / 2, l.y - h / 2, w, h, 2.5); silk += rrect(l.x - w / 2 - 4, l.y - h / 2 - 4, w + 8, h + 8, 2); l.w = w; l.h = h; });
  spread(0, 0, W, H, ph ? 200 : 300, ph ? 220 : 260, rnd, 0.6).forEach(function (c) { if (c.q < 0.5) add(refl, 'a', rrect(c.x - 70 - c.r * 50, c.y - 40 - c.k * 40, 140 + c.r * 100, 80 + c.k * 80, 44), C.pour); });
  var dots = ''; for (var gy = 14; gy < H; gy += 26) for (var gx = 14 + (Math.round(gy / 26) % 2) * 13; gx < W; gx += 26) dots += rect(gx - 0.8, gy - 0.8, 1.6, 1.6); add(refl, 'b', dots, C.dot);
  stk(refl, 's', traceD, C.trace, 3.2); stk(refl, 't', silk, C.silk, 1.3); add(mid, 'g', rimD, C.side); add(mid, 'h', waterD, C.water); stk(mid, 's', ripD, 'rgba(255,255,255,0.75)', 1.4);
  add(mid, 'a', shadow, C.shadow); add(mid, 'b', viaD, C.via); add(mid, 'c', viaR, dk ? '#0A1A22' : '#F6FBF8');
  add(mid, 'd', pins, C.metal); add(mid, 'e', smd, dk ? '#2F3E46' : '#5E6E76'); add(mid, 'f', smdEnd, C.metal);
  add(near, 'a', sideD, C.side); add(near, 'b', topD, C.top); add(near, 'c', metalD, C.metal); add(near, 'd', sleeveD, C.sleeve); add(near, 'e', accD, C.accent); add(near, 'f', dieD + duckD, C.die); add(near, 'g', ledD, C.led); add(near, 'h', hiD, C.hi);
  stk(near, 't', marks + faceE, C.mark, 1.8);
  var gl = ph ? [['{}', 0.2, 0.22, 44], ['</>', 0.5, 0.53, 40], ['/', 0.86, 0.06, 26], ['>', 0.1, 0.48, 30]] : [['{}', 0.14, 0.58, 58], ['</>', 0.6, 0.16, 50], ['<', 0.95, 0.88, 40], ['/', 0.36, 0.86, 34], ['{}', 0.94, 0.42, 38], ['>', 0.42, 0.08, 30]];
  var G1 = '', G2 = '';
  gl.forEach(function (g, i) { var x = W * g[1], y = H * g[2], s = g[3] * Z; if (ANIM) { (ANIM.glyphs = ANIM.glyphs || []).push({ch: g[0], x: x, y: y, s: s, cur: i === 1}); return; } G1 += m2_glyph(g[0], x, y, s); G2 += m2_glyph(g[0], x + 10, y + 16, s); if (i === 1) G1 += rect(x + s * 0.72, y - s * 0.32, s * 0.12, s * 0.64); });
  if (!ANIM) { stk(mid, 't', G2, C.gsh, 5); stk(near, 's', G1, C.glyph, 4.5); }
  else {
    var pl0 = L.filter(function (o) { return o.t === 'pool'; })[0]; ANIM.pool = pl0 && pl0.pool; ANIM.lanes = lanes; ANIM.leds = leds; ANIM.col = C; var cpu = L.filter(function (o) { return o.t === 'cpu'; })[0]; ANIM.cpu = cpu ? {x: cpu.cx, y: cpu.cy, die: cpu.die} : {x: W / 2, y: H / 2};
    ANIM.big = {x: W * (ph ? 0.5 : 0.56), y: H * (ph ? 0.5 : 0.42), s: ph ? 110 : 170 * Z};
  }
  if (!ANIM && dk) leds.forEach(function (l, i) { add(far, 'c', circ(l.x, l.y, 18), ['rgba(255,190,110,0.55)', 'rgba(110,240,220,0.5)', 'rgba(255,130,150,0.5)'][l.c]); });
  return {sky: sky, far: far, refl: refl, mid: mid, near: near};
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
function hash(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  // animation engines

function m2_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function m2_env(T, a, b, c, d) { if (T < a || T > d) return 0; if (T < b) return m2_ease((T - a) / (b - a)); if (T <= c) return 1; return 1 - m2_ease((T - c) / (d - c)); }
// A soft round glow sprite (drawn once), stamped with drawImage
function m2_spr(col, r) { var c = document.createElement('canvas'), S = Math.ceil(r * 2 * 1.5); c.width = c.height = S; var g = c.getContext('2d'), gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); gr.addColorStop(0, col); gr.addColorStop(0.35, col.replace(/[\d.]+\)$/, function (m) { return (parseFloat(m) * 0.45) + ')'; })); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = gr; g.fillRect(0, 0, S, S); c._r = r; return c; }
function m2_stamp(c, sp, x, y, r) { c.drawImage(sp, x - r, y - r, r * 2, r * 2); }
function m2_at(P, s) { var L = P.L, p = P.p; s = Math.max(0, Math.min(L[L.length - 1], s)); var i = 1; while (i < L.length - 1 && L[i] < s) i++; var f = (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f]; }

// Code Night: data pulses run along the traces, LEDs blink, code glyphs hover
var m2_E_compsci = function (A, v, dk) {
  var W = v.bw, H = v.bh, lanes = A.lanes.filter(function (l) { return l.L[l.L.length - 1] > 40; }), C = A.col, pulses = [], nextP = 0, wave = null, big = 0, bigT = -1;
  var allP = new Path2D(); lanes.forEach(function (l) { allP.addPath(new Path2D(pline(l.p))); });
  var pc = dk ? ['rgba(130,250,230,0.95)', 'rgba(255,200,120,0.95)'] : ['rgba(255,255,255,0.95)', 'rgba(255,236,170,0.95)'];
  var halo = dk ? [m2_spr('rgba(90,240,220,0.7)', 14), m2_spr('rgba(255,180,90,0.7)', 14)] : [m2_spr('rgba(30,160,130,0.6)', 13), m2_spr('rgba(230,150,50,0.6)', 13)];
  var core = [m2_spr(pc[0], 4), m2_spr(pc[1], 4)];
  var ledC = dk ? ['rgba(255,190,100,', 'rgba(110,245,220,', 'rgba(255,130,160,'] : ['rgba(250,170,70,', 'rgba(60,200,150,', 'rgba(240,110,140,'];
  var ledS = ledC.map(function (c) { return m2_spr(c + (dk ? '0.75)' : '0.55)'), 22); });
  var leds = A.leds.map(function (l, i) { return {x: l.x, y: l.y, w: l.w, h: l.h, c: l.c, ph: hash(i + 1) * 20, per: 3 + hash(i + 7) * 5}; });
  var glyphs = (A.glyphs || []).map(function (g, i) { return {g: g, p: new Path2D(m2_glyph(g.ch, 0, 0, g.s)), ph: hash(i + 3) * 6.28, cur: g.cur}; });
  var bigP = new Path2D(m2_glyph('</>', 0, 0, A.big.s)), cpuG = m2_spr(dk ? 'rgba(255,180,90,0.5)' : 'rgba(255,255,255,0.6)', 120);
  var gcol = dk ? 'rgba(150,240,230,0.85)' : 'rgba(255,255,255,0.92)', gsh = dk ? 'rgba(0,0,0,0.3)' : 'rgba(40,110,90,0.18)';
  function spawn(fast) { var l = lanes[Math.floor(Math.random() * lanes.length)]; if (!l) return; var len = l.L[l.L.length - 1]; pulses.push({l: l, s: 0, len: len, v: (fast ? 170 : 55 + Math.random() * 40), c: Math.random() < (dk ? 0.3 : 0.25) ? 1 : 0}); }
  return {
    step: function (dt, t, f) {
      nextP -= dt * f.s; if (nextP <= 0 && pulses.length < (v.desk ? 6 : 4)) { nextP = 0.9 + Math.random() * 1.2; spawn(false); }
      pulses.forEach(function (p) { p.s += p.v * dt * f.s; }); pulses = pulses.filter(function (p) { return p.s < p.len + 20; });
      if (wave && t - wave.t0 > 4.6) wave = null;
    },
    draw: function (ca, cb, t, f) {
      var cp = A.cpu; ca.globalAlpha = (dk ? 0.55 : 0.5) + 0.25 * Math.sin(t * 0.8 * f.s); m2_stamp(ca, cpuG, cp.x, cp.y, 120); ca.globalAlpha = 1;
      if (wave) {
        var T = t - wave.t0, R = T * Math.hypot(W, H) * 0.26, a = Math.max(0, 1 - T / 4.6);
        ca.save(); ca.lineCap = 'round'; ca.lineJoin = 'round';
        ca.beginPath(); ca.arc(wave.x, wave.y, R + 2, 0, 7); ca.clip();
        ca.strokeStyle = dk ? 'rgba(90,240,220,' + (0.28 * a) + ')' : 'rgba(40,170,140,' + (0.32 * a) + ')'; ca.lineWidth = 3.4; ca.stroke(allP);
        ca.beginPath(); ca.arc(wave.x, wave.y, R + 2, 0, 7); if (R > 160) ca.arc(wave.x, wave.y, R - 160, 0, 7, true); ca.clip('evenodd');
        ca.strokeStyle = dk ? 'rgba(90,240,220,' + (0.35 * a) + ')' : 'rgba(255,255,255,' + (0.7 * a) + ')'; ca.lineWidth = 9; ca.stroke(allP);
        ca.strokeStyle = dk ? 'rgba(200,255,248,' + (0.9 * a) + ')' : 'rgba(30,160,130,' + (0.85 * a) + ')'; ca.lineWidth = 3.2; ca.stroke(allP);
        ca.restore();
        if (R < Math.hypot(W, H)) { ca.lineWidth = 2; ca.strokeStyle = dk ? 'rgba(150,250,235,' + (0.22 * a) + ')' : 'rgba(255,255,255,' + (0.55 * a) + ')'; ca.beginPath(); ca.arc(wave.x, wave.y, R, 0, 7); ca.stroke(); }
      }
      pulses.forEach(function (p) {
        var fade = Math.min(1, p.s / 20, (p.len + 20 - p.s) / 30);
        for (var k = 5; k >= 0; k--) { var q = m2_at(p.l, p.s - k * 5); ca.globalAlpha = fade * (1 - k / 6) * 0.9; if (k === 0) m2_stamp(ca, halo[p.c], q[0], q[1], 13); m2_stamp(ca, core[p.c], q[0], q[1], 4 - k * 0.4); }
      });
      ca.globalAlpha = 1;
      var flash = wave ? m2_env(t - wave.t0, 0.2, 0.6, 3.4, 4.6) : 0;
      leds.forEach(function (l) {
        var u = ((t * f.s + l.ph) % l.per) / l.per, on = Math.max(flash, m2_env(u, 0.05, 0.18, 0.55, 0.7));
        if (on < 0.02) return; cb.globalAlpha = on; m2_stamp(cb, ledS[l.c], l.x, l.y, dk ? 24 : 18);
        cb.fillStyle = ledC[l.c] + '0.95)'; cb.beginPath(); cb.ellipse(l.x, l.y, l.w * 0.32, l.h * 0.32, 0, 0, 7); cb.fill();
        cb.fillStyle = 'rgba(255,255,255,0.85)'; cb.beginPath(); cb.arc(l.x - l.w * 0.1, l.y - l.h * 0.1, 1.2, 0, 7); cb.fill();
      });
      cb.globalAlpha = 1;
      cb.lineCap = 'round'; cb.lineJoin = 'round';
      glyphs.forEach(function (G) {
        var b = Math.sin(t * 0.5 * f.s + G.ph) * 3 * f.a, dx = Math.sin(t * 0.21 * f.s + G.ph * 2) * 3 * f.a, x = G.g.x + dx, y = G.g.y + b;
        cb.save(); cb.translate(x + 10 - b * 0.4, G.g.y + 16 - b * 0.3); cb.strokeStyle = gsh; cb.lineWidth = 6; cb.stroke(G.p); cb.restore();
        cb.save(); cb.translate(x, y); if (dk) { cb.strokeStyle = 'rgba(90,240,220,0.18)'; cb.lineWidth = 11; cb.stroke(G.p); } cb.strokeStyle = gcol; cb.lineWidth = 4.5; cb.stroke(G.p);
        if (G.cur && Math.sin(t * Math.PI * 1.1) > -0.2) { cb.fillStyle = gcol; cb.fillRect(G.g.s * 0.74, -G.g.s * 0.3, G.g.s * 0.11, G.g.s * 0.6); }
        cb.restore();
      });
      if (bigT >= 0) { var e = m2_env(t - bigT, 0.9, 1.6, 3.8, 5.2); if (e > 0) { var B = A.big; cb.save(); cb.translate(B.x, B.y - 6 * e); cb.scale(0.9 + 0.1 * e, 0.9 + 0.1 * e); cb.lineCap = 'round'; cb.lineJoin = 'round';
        cb.globalAlpha = e; cb.strokeStyle = dk ? 'rgba(90,240,220,0.22)' : 'rgba(40,170,140,0.18)'; cb.lineWidth = 30; cb.stroke(bigP); cb.strokeStyle = dk ? 'rgba(90,240,220,0.35)' : 'rgba(255,255,255,0.7)'; cb.lineWidth = 18; cb.stroke(bigP);
        cb.strokeStyle = dk ? '#D8FFF8' : '#2FA88A'; cb.lineWidth = 9; cb.stroke(bigP); cb.restore(); } }
    },
    finish: function (t) { wave = {t0: t, x: A.cpu.x, y: A.cpu.y}; for (var i = 0; i < 10; i++) spawn(true); }
  };
};

UIC.compsci = {L: ['#2F8A72', '#1D5E4D', 'rgba(255,255,255,0.84)', '#12302A', '#4D6B63', '#1B7F66', '#1B7F66', '#25967A', '#FFFFFF'], D: ['#123544', '#081B24', 'rgba(10,30,40,0.78)', '#E3F6F3', '#9CC2BC', '#5FE6D2', '#5FE6D2', '#9AF0E2', '#062027']};

// Gear Works: gears turn slowly and mesh, a little steam engine ticks over
function m2_calm(e) { var vt = 0, rt = 0, rate = 0.5, until = -1; return {step: function (dt, t, f) { rt += dt; var tg = rt < until ? 1 : 0.5; rate += (tg - rate) * Math.min(1, dt * 1.5); var d = dt * rate; vt += d; e.step(d, vt, f); }, draw: function (ca, cb, t, f) { e.draw(ca, cb, vt, f); }, finish: function (t) { until = rt + 6.5; rate = 1; e.finish(vt); }}; }
function m2_both(a, b) { return {step: function (dt, t, f) { a.step(dt, t, f); b.step(dt, t, f); }, draw: function (ca, cb, t, f) { a.draw(ca, cb, t, f); b.draw(ca, cb, t, f); }, finish: function (t) { a.finish(t); b.finish(t); }}; }
function m2_rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function m2_dot(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function m2_oval(c, x, y, rx, ry, a) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a || 0, 0, 7); c.fill(); }
// kawaii face: s = face half-width; blink 0..1 (1 = closed); happy -> arcs
function m2_face(c, x, y, s, ink, blink, happy, blushCol) {
  var e = s * 0.3, er = s * 0.085;
  c.fillStyle = blushCol || 'rgba(255,120,150,0.45)'; m2_oval(c, x - s * 0.52, y + s * 0.16, s * 0.15, s * 0.09); m2_oval(c, x + s * 0.52, y + s * 0.16, s * 0.15, s * 0.09);
  c.fillStyle = ink; c.strokeStyle = ink; c.lineCap = 'round'; c.lineWidth = Math.max(1, s * 0.07);
  if (happy) { c.beginPath(); c.moveTo(x - e - er * 1.6, y); c.quadraticCurveTo(x - e, y - er * 2.6, x - e + er * 1.6, y); c.moveTo(x + e - er * 1.6, y); c.quadraticCurveTo(x + e, y - er * 2.6, x + e + er * 1.6, y); c.stroke(); }
  else if (blink > 0.5) { c.beginPath(); c.moveTo(x - e - er, y); c.lineTo(x - e + er, y); c.moveTo(x + e - er, y); c.lineTo(x + e + er, y); c.stroke(); }
  else { m2_dot(c, x - e, y, er); m2_dot(c, x + e, y, er); c.fillStyle = 'rgba(255,255,255,0.9)'; m2_dot(c, x - e - er * 0.3, y - er * 0.35, er * 0.35); m2_dot(c, x + e - er * 0.3, y - er * 0.35, er * 0.35); }
  c.beginPath(); c.moveTo(x - s * 0.13, y + s * 0.12); c.quadraticCurveTo(x, y + s * (happy ? 0.38 : 0.28), x + s * 0.13, y + s * 0.12); c.stroke();
}
function m2_blinkAt(t, ph) { var u = (t + ph) % 4.3; return u < 0.13 ? 1 : 0; }
// confetti: burst from points, flutters down
var m2_PIX = {heart: ['01010', '11111', '11111', '01110', '00100'], star: ['00100', '01110', '11111', '01110', '01010'], spark: ['00100', '00100', '11011', '00100', '00100']};
function m2_pix(c, x, y, k, sz, col) { var g = m2_PIX[k]; c.fillStyle = col; for (var j = 0; j < 5; j++) for (var i = 0; i < 5; i++) if (g[j][i] === '1') c.fillRect(x + (i - 2.5) * sz, y + (j - 2.5) * sz, sz, sz); }

// - Code Night life
function m2_robot(c, x, y, s, col, t, ph, hop, happy) {
  c.fillStyle = 'rgba(40,20,80,0.18)'; m2_oval(c, x, y + 1, s * 0.62, s * 0.16); y -= hop;
  c.fillStyle = '#3A3160'; m2_dot(c, x - s * 0.34, y - s * 0.12, s * 0.15); m2_dot(c, x + s * 0.34, y - s * 0.12, s * 0.15);
  c.strokeStyle = '#3A3160'; c.lineWidth = s * 0.06; c.beginPath(); c.moveTo(x, y - s * 1.02); c.lineTo(x + Math.sin(t * 3 + ph) * s * 0.08, y - s * 1.32); c.stroke();
  c.fillStyle = Math.sin(t * 4 + ph) > 0 ? '#FFD84A' : '#FF6FA8'; m2_dot(c, x + Math.sin(t * 3 + ph) * s * 0.08, y - s * 1.34, s * 0.09);
  c.fillStyle = col; m2_rr(c, x - s * 0.55, y - s * 1.04, s * 1.1, s * 0.9, s * 0.26); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.35)'; m2_rr(c, x - s * 0.46, y - s * 0.98, s * 0.3, s * 0.1, s * 0.05); c.fill();
  c.fillStyle = '#2A2450'; m2_rr(c, x - s * 0.4, y - s * 0.92, s * 0.8, s * 0.46, s * 0.14); c.fill();
  m2_face(c, x, y - s * 0.72, s * 0.5, '#7FF5E6', m2_blinkAt(t, ph), happy, 'rgba(255,110,170,0.6)');
}
function m2_car(c, x, y, s, col, dir, t) {
  c.save(); c.translate(x, y); c.scale(dir, 1);
  c.fillStyle = 'rgba(40,20,80,0.18)'; m2_oval(c, 0, 1, s * 0.95, s * 0.16);
  c.fillStyle = col; m2_rr(c, -s * 0.9, -s * 0.64, s * 1.8, s * 0.5, s * 0.22); c.fill(); m2_rr(c, -s * 0.55, -s * 1.0, s * 0.95, s * 0.48, s * 0.22); c.fill();
  c.fillStyle = '#E6F8FF'; m2_rr(c, -s * 0.45, -s * 0.92, s * 0.78, s * 0.3, s * 0.12); c.fill();
  c.fillStyle = '#2A2450'; m2_dot(c, s * 0.02, -s * 0.78, s * 0.06); m2_dot(c, s * 0.2, -s * 0.78, s * 0.06);
  c.fillStyle = '#FFF2A8'; m2_dot(c, s * 0.82, -s * 0.42, s * 0.09); c.fillStyle = 'rgba(255,120,160,0.6)'; m2_oval(c, s * 0.62, -s * 0.32, s * 0.08, s * 0.05);
  var wr = t * 6; [-0.5, 0.5].forEach(function (k) { c.fillStyle = '#3A3160'; m2_dot(c, k * s, -s * 0.14, s * 0.19); c.fillStyle = '#C9C2E8'; m2_dot(c, k * s + Math.cos(wr) * s * 0.06, -s * 0.14 + Math.sin(wr) * s * 0.06, s * 0.06); });
  c.restore();
}
function m2_bug(c, x, y, s, t, dir) {
  c.save(); c.translate(x, y); c.scale(dir, 1);
  c.strokeStyle = '#2E2440'; c.lineWidth = s * 0.07; c.lineCap = 'round'; c.beginPath(); for (var k = 0; k < 3; k++) { var lx = -s * 0.3 + k * s * 0.3, sw = Math.sin(t * 22 + k * 2) * s * 0.12; c.moveTo(lx, -s * 0.15); c.lineTo(lx + sw, s * 0.02); } c.stroke();
  c.fillStyle = '#2E2440'; m2_dot(c, s * 0.55, -s * 0.36, s * 0.27);
  c.beginPath(); c.moveTo(s * 0.62, -s * 0.58); c.quadraticCurveTo(s * 0.7, -s * 0.9, s * 0.9, -s * 0.88); c.moveTo(s * 0.5, -s * 0.6); c.quadraticCurveTo(s * 0.5, -s * 0.92, s * 0.66, -s * 0.98); c.stroke();
  c.fillStyle = '#FF5E86'; m2_oval(c, -s * 0.05, -s * 0.42, s * 0.58, s * 0.42); c.fillStyle = '#2E2440'; m2_dot(c, -s * 0.25, -s * 0.5, s * 0.09); m2_dot(c, s * 0.12, -s * 0.6, s * 0.08); m2_dot(c, -s * 0.05, -s * 0.28, s * 0.09);
  c.fillStyle = '#FFFFFF'; m2_dot(c, s * 0.62, -s * 0.42, s * 0.09); c.fillStyle = '#2E2440'; m2_dot(c, s * 0.66, -s * 0.42, s * 0.05);
  c.restore();
}
var m2_CURSOR = new Path2D('M0 0 L0 22 L5.5 16.5 L9.5 25 L13 23.4 L9 15 L16 15 Z');
function m2_L_compsci(A, v, dk) {
  var W = v.bw, H = v.bh, ph = !v.desk, riders = [], pops = [], chase = null, nextChase = 18, nextPop = 1, mom = -99, burst = [];
  function sc(y) { return (0.84 + 0.3 * Math.max(0, Math.min(1, y / H))) * (ph ? 1 : Math.min(1, W / 1100)); }
  var cand = A.lanes.filter(function (l) { var len = l.L[l.L.length - 1], m = l.p[Math.floor(l.p.length / 2)]; return len > (ph ? 90 : 150) && !(Math.abs(m[0] - W * 0.5) < W * 0.2 && Math.abs(m[1] - H * 0.45) < H * 0.2); }).sort(function (a, b) { return b.L[b.L.length - 1] - a.L[a.L.length - 1]; });
  var cols = dk ? ['#5FE6D2', '#FF7FB8', '#FFD86B', '#B89CFF', '#7FC8FF'] : ['#5FD4C0', '#FF8FB8', '#FFC94A', '#A78BFA', '#6EC1FF'];
  var picked = []; cand.forEach(function (l) { var m = l.p[Math.floor(l.p.length / 2)]; if (picked.length < (ph ? 2 : 3) && picked.every(function (o) { var n = o.p[Math.floor(o.p.length / 2)]; return Math.hypot(n[0] - m[0], n[1] - m[1]) > (ph ? 140 : 240); })) picked.push(l); }); cand = picked;
  for (var i = 0; i < cand.length; i++) { var l = cand[i], len = l.L[l.L.length - 1]; riders.push({l: l, s: 20 + hash(i + 3) * (len - 40), dir: hash(i) < 0.5 ? 1 : -1, sp: i % 2 ? 46 : 24, car: i % 2 === 1, col: cols[i % cols.length], ph: hash(i + 9) * 9, wait: 0}); }
  var P = A.pool, D = A.cpu.die, B = A.big, lvl = null;
  if (B) { var ls = ph ? 34 : 60 * Math.min(1, W / 1100), lw = m2_textW('LEVEL UP', ls, 3); lvl = new Path2D(m2_text('LEVEL UP', B.x - lw / 2, B.y - ls / 2, ls, 0, null, 3).d); }
  return {
    step: function (dt, t, f) {
      var M = t - mom, boost = m2_env(M, 0, 0.3, 3.5, 5);
      riders.forEach(function (r) { var len = r.l.L[r.l.L.length - 1]; if (r.wait > 0) { r.wait -= dt; return; } r.s += r.dir * r.sp * (1 + boost * 1.5) * dt * f.s; if (r.s > len - 14) { r.s = len - 14; r.dir = -1; r.wait = 0.8 + Math.random(); } if (r.s < 16) { r.s = 16; r.dir = 1; r.wait = 0.8 + Math.random(); } });
      nextPop -= dt * f.s * (1 + boost * 6); if (nextPop <= 0 && A.leds.length) { nextPop = 4 + Math.random() * 4; var L = A.leds[Math.floor(Math.random() * A.leds.length)]; pops.push({x: L.x, y: L.y - 6, t0: t, k: Math.random() < 0.6 ? 'heart' : 'star', c: Math.random() < 0.5 ? '#FF6FA8' : '#FFC94A'}); }
      pops = pops.filter(function (p) { return t - p.t0 < 1.8; });
      nextChase -= dt * f.s; if (nextChase <= 0 && !chase) { var y0 = H * (0.25 + Math.random() * 0.6), d = Math.random() < 0.5 ? 1 : -1; chase = {t0: t, y: y0, d: d, amp: 20 + Math.random() * 30}; nextChase = 22 + Math.random() * 22; }
      if (chase && t - chase.t0 > (W + 300) / 110) chase = null;
      burst.forEach(function (b) { if (t < b.t0) return; b.vy += 300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }); burst = burst.filter(function (b) { return t - b.t0 < 2.4; });
    },
    draw: function (ca, cb, t, f) {
      var M = t - mom, hopE = m2_env(M, 0, 0.2, 3.6, 4.6), happy = M >= 0 && M < 5;
      if (P) { var dx = P.x + Math.sin(t * 0.35 * f.s) * P.w * 0.24, dir = Math.cos(t * 0.35 * f.s) >= 0 ? 1 : -1, dy = P.y + 4 + Math.sin(t * 2.2) * 1.4 - hopE * Math.abs(Math.sin(M * 7)) * 8, ds = (ph ? 13 : 17) * sc(P.y);
        cb.strokeStyle = 'rgba(255,255,255,0.7)'; cb.lineWidth = 1.2; for (var r = 0; r < 2; r++) { var k = ((t * 0.6 + r * 0.5) % 1); cb.globalAlpha = 1 - k; cb.beginPath(); cb.ellipse(dx, P.y + 6, ds * (0.9 + k * 1.4), ds * (0.3 + k * 0.4), 0, 0, 7); cb.stroke(); } cb.globalAlpha = 1;
        cb.save(); cb.translate(dx, dy); cb.scale(Math.max(-1, Math.min(1, Math.cos(t * 0.35 * f.s) * 4)) || dir, 1); cb.fillStyle = A.col.duck; m2_oval(cb, 0, 0, ds * 1.1, ds * 0.68); m2_dot(cb, ds * 0.55, -ds * 0.55, ds * 0.48); cb.beginPath(); cb.moveTo(-ds * 1.0, -ds * 0.1); cb.lineTo(-ds * 1.35, -ds * 0.45); cb.lineTo(-ds * 0.75, -ds * 0.3); cb.fill();
        cb.fillStyle = '#FF9A3C'; cb.beginPath(); cb.moveTo(ds * 0.95, -ds * 0.6); cb.quadraticCurveTo(ds * 1.45, -ds * 0.5, ds * 0.95, -ds * 0.34); cb.fill(); cb.fillStyle = '#3A2A20'; m2_dot(cb, ds * 0.68, -ds * 0.66, ds * 0.08); cb.fillStyle = 'rgba(255,130,150,0.55)'; m2_oval(cb, ds * 0.72, -ds * 0.4, ds * 0.12, ds * 0.07); cb.fillStyle = 'rgba(255,255,255,0.35)'; m2_oval(cb, -ds * 0.2, -ds * 0.05, ds * 0.45, ds * 0.22); cb.restore(); }
      riders.slice().sort(function (a, b) { return m2_at(a.l, a.s)[1] - m2_at(b.l, b.s)[1]; }).forEach(function (r, i) { var q = m2_at(r.l, r.s), q2 = m2_at(r.l, r.s + 4 * r.dir), s = (r.car ? 26 : 30) * sc(q[1]) * (ph ? 0.8 : 1), dxx = q2[0] - q[0], hop = hopE * Math.abs(Math.sin(M * 5 + i)) * 8;
        if (r.car) m2_car(cb, q[0], q[1] - hop, s, r.col, dxx < -0.3 ? -1 : 1, t); else m2_robot(cb, q[0], q[1], s, r.col, t, r.ph, hop, happy); });
      if (chase) { var T = t - chase.t0, bx = chase.d > 0 ? -60 + T * 110 : W + 60 - T * 110, _c = 0, by = chase.y + Math.sin(T * 3) * chase.amp, cx = bx - chase.d * (70 + Math.sin(T * 2) * 10), cy = chase.y + Math.sin((T - 0.6) * 3) * chase.amp - 6;
        m2_bug(cb, bx, by, ph ? 20 : 28, t, chase.d); cb.save(); cb.translate(cx, cy); cb.scale(1.3, 1.3); cb.rotate(chase.d > 0 ? -0.15 : 0.15); cb.scale(chase.d > 0 ? 1 : -1, 1); cb.fillStyle = 'rgba(40,20,80,0.2)'; cb.translate(3, 4); cb.fill(m2_CURSOR); cb.translate(-3, -4); cb.fillStyle = '#FFFFFF'; cb.fill(m2_CURSOR); cb.strokeStyle = '#2A2450'; cb.lineWidth = 1.6; cb.lineJoin = 'round'; cb.stroke(m2_CURSOR); cb.restore(); }
      pops.forEach(function (p) { var k = (t - p.t0) / 1.8; cb.globalAlpha = Math.min(1, (1 - k) * 2); m2_pix(cb, p.x + Math.sin(k * 6) * 4, p.y - k * 46, p.k, ph ? 2.2 : 2.8, p.c); }); cb.globalAlpha = 1;
      if (D) { m2_face(cb, D.x, D.y + D.r * 0.05, D.r * 0.85, dk ? '#2A2450' : '#4A3E8C', m2_blinkAt(t, 1.3), happy, 'rgba(255,120,170,0.55)'); }
      if (lvl && M >= 0 && M < 5.4) { var e = m2_env(M, 0.5, 1.0, 3.8, 5.2), sc2 = 0.7 + 0.3 * m2_ease((M - 0.5) / 0.5) + Math.sin(M * 6) * 0.02; cb.save(); cb.globalAlpha = e; cb.translate(B.x, B.y); cb.scale(sc2, sc2); cb.translate(-B.x, -B.y); cb.lineCap = 'round'; cb.lineJoin = 'round';
        cb.strokeStyle = dk ? 'rgba(255,90,170,0.35)' : 'rgba(255,120,180,0.35)'; cb.lineWidth = ph ? 16 : 26; cb.stroke(lvl); cb.strokeStyle = '#FF5FA2'; cb.lineWidth = ph ? 9 : 15; cb.stroke(lvl); cb.strokeStyle = '#FFF6C8'; cb.lineWidth = ph ? 4 : 6; cb.stroke(lvl); cb.restore(); }
      burst.forEach(function (b) { if (t < b.t0) return; cb.globalAlpha = Math.min(1, (2.4 - (t - b.t0)) / 0.6); m2_pix(cb, b.x, b.y, b.k, b.sz, b.c); }); cb.globalAlpha = 1;
    },
    finish: function (t) { mom = t; nextChase = Math.min(nextChase, 1.5); if (B) for (var i = 0; i < (ph ? 22 : 40); i++) { var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.8, sp = 180 + Math.random() * 260; burst.push({x: B.x + (Math.random() - 0.5) * 120, y: B.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t0: t + 0.6, k: ['star', 'heart', 'spark'][i % 3], c: ['#FFD84A', '#FF6FA8', '#5FE6D2', '#B89CFF'][i % 4], sz: (ph ? 2.4 : 3.2)}); } }
  };
}
ENGINES.compsci = function (A, v, dk) { return m2_calm(m2_both(m2_E_compsci(A, v, dk), m2_L_compsci(A, v, dk))); };

// - Gear Works life
function setAnim(a) { ANIM = a; }
// buildScene at any size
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
return {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, UIC: UIC};
})()];
var SCENES = {}, ENGINES = {}, UIC = {}, owner = {};
libs.forEach(function (l, i) { var id = ["ocean","sunset","galaxy","forest","sakura","japan","italy","nursing","compsci"][i]; SCENES[id] = l.SCENES[id]; if (l.ENGINES[id]) ENGINES[id] = l.ENGINES[id]; if (l.UIC[id]) UIC[id] = l.UIC[id]; owner[id] = l; });
return {SCENES: SCENES, ENGINES: ENGINES, UIC: UIC, setAnim: function (a) { libs.forEach(function (l) { l.setAnim(a); }); },
  buildScene: function (t) { return owner[t].buildScene.apply(null, arguments); }, buildSceneAt: function (t) { return owner[t].buildSceneAt.apply(null, arguments); }};
})();
