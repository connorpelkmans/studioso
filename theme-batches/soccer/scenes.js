// -- batch soccer
// ---------- a pen that draws the same shapes into the still picture (SVG) or onto the engine's canvas ----------
// a shape is a flat list of numbers: 0 x y = move, 1 x y = line, 2 x1 y1 x2 y2 x y = curve, 3 = close
function soccer_G(p) { var s = 0, i, q = p, o = []; for (i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } if (s < 0) q = p.slice().reverse();
  for (i = 0; i < q.length; i++) o.push(i ? 1 : 0, q[i][0], q[i][1]); if (p.length) o.push(3); return o; }
function soccer_R(x, y, w, h) { return [0, x, y, 1, x + w, y, 1, x + w, y + h, 1, x, y + h, 3]; }
function soccer_E(x, y, rx, ry, rot) { ry = ry == null ? rx : ry; var c = Math.cos(rot || 0), s = Math.sin(rot || 0), k = 0.5523, o = [], q = [[1, 0], [1, k], [k, 1], [0, 1], [-k, 1], [-1, k], [-1, 0], [-1, -k], [-k, -1], [0, -1], [k, -1], [1, -k], [1, 0]];
  q = q.map(function (p) { var a = p[0] * rx, b = p[1] * ry; return [x + a * c - b * s, y + a * s + b * c]; });
  o.push(0, q[0][0], q[0][1]); for (var i = 1; i < 13; i += 3) o.push(2, q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], q[i + 2][0], q[i + 2][1]); o.push(3); return o; }
// a smooth curve through points; a point [x, y, 1] is a sharp corner
function soccer_curve(p, closed, T) { var n = p.length, o = [0, p[0][0], p[0][1]], i, a, b, c, d; T = T || 0.17;
  for (i = 0; i < (closed ? n : n - 1); i++) { b = p[i]; c = p[(i + 1) % n]; a = closed ? p[(i + n - 1) % n] : p[Math.max(0, i - 1)]; d = closed ? p[(i + 2) % n] : p[Math.min(n - 1, i + 2)];
    var h1 = b[2] ? 0 : T, h2 = c[2] ? 0 : T; o.push(2, b[0] + (c[0] - a[0]) * h1, b[1] + (c[1] - a[1]) * h1, c[0] - (d[0] - b[0]) * h2, c[1] - (d[1] - b[1]) * h2, c[0], c[1]); }
  if (closed) o.push(3); return o; }
function soccer_M(p, T) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return soccer_curve(s < 0 ? p.slice().reverse() : p, true, T); }
function soccer_W(p, T) { return soccer_curve(p, false, T); }
function soccer_L(p) { var o = []; for (var i = 0; i < p.length; i++) o.push(i ? 1 : 0, p[i][0], p[i][1]); return o; }
function soccer_pen(ctx) {
  var M = [1, 0, 0, 1, 0, 0], K = [], F = null, P = {out: [], mono: null};
  P.save = function () { K.push([M, F]); }; P.back = function () { var q = K.pop(); M = q[0]; F = q[1]; };
  P.mul = function (a, b, c, d, e, f) { M = [M[0] * a + M[2] * b, M[1] * a + M[3] * b, M[0] * c + M[2] * d, M[1] * c + M[3] * d, M[0] * e + M[2] * f + M[4], M[1] * e + M[3] * f + M[5]]; };
  P.at = function (x, y, sx, sy, r) { var c = Math.cos(r || 0), s = Math.sin(r || 0); sy = sy == null ? sx : sy; P.mul(c * sx, s * sx, -s * sy, c * sy, x, y); };
  // what's drawn next lies on a plane in the world: fn(x, y) says where on the screen
  P.map = function (fn) { F = fn; };
  P.pt = function (x, y) { var a = M[0] * x + M[2] * y + M[4], b = M[1] * x + M[3] * y + M[5]; return F ? F(a, b) : [a, b]; };
  function walk(o, col, w) { var i = 0, n = o.length, t, d = '', q;
    if (w) { w *= Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2])); if (F) { q = P.pt(o[1], o[2]); t = [M[0] * o[1] + M[2] * o[2] + M[4], M[1] * o[1] + M[3] * o[2] + M[5]]; t = F(t[0], t[1] - 1); w *= Math.abs(q[1] - t[1]); } }
    if (ctx) { ctx.beginPath(); while (i < n) { t = o[i++]; if (t === 3) { ctx.closePath(); continue; }
        if (t === 2) { if (F) { var a1 = P.pt(o[i], o[i + 1]), a2 = P.pt(o[i + 2], o[i + 3]), a3 = P.pt(o[i + 4], o[i + 5]); ctx.bezierCurveTo(a1[0], a1[1], a2[0], a2[1], a3[0], a3[1]); }
          else ctx.bezierCurveTo(M[0] * o[i] + M[2] * o[i + 1] + M[4], M[1] * o[i] + M[3] * o[i + 1] + M[5], M[0] * o[i + 2] + M[2] * o[i + 3] + M[4], M[1] * o[i + 2] + M[3] * o[i + 3] + M[5], M[0] * o[i + 4] + M[2] * o[i + 5] + M[4], M[1] * o[i + 4] + M[3] * o[i + 5] + M[5]); i += 6; continue; }
        q = P.pt(o[i], o[i + 1]); i += 2; if (t) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
      if (w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(); } else { ctx.fillStyle = col; ctx.fill(); } return; }
    // (written as steps from the last point, which is much shorter)
    var px = 0, py = 0, sx = 0, sy = 0, last = -1, r1 = function (v) { return Math.round(v * 10) / 10; }, num = function (v) { v = r1(v); return (v < 0 ? '' : ' ') + (v === 0 ? 0 : String(v).replace(/^(-?)0\./, '$1.')); };
    while (i < n) { t = o[i++]; if (t === 3) { d += 'z'; px = sx; py = sy; last = 3; continue; }
      if (t === 2) { q = [P.pt(o[i], o[i + 1]), P.pt(o[i + 2], o[i + 3]), P.pt(o[i + 4], o[i + 5])]; i += 6; d += (last === 2 ? '' : 'c') + q.map(function (z) { return num(z[0] - px) + num(z[1] - py); }).join(''); px = r1(px + r1(q[2][0] - px)); py = r1(py + r1(q[2][1] - py)); last = 2; continue; }
      q = P.pt(o[i], o[i + 1]); i += 2; if (t) { d += (last === 1 ? '' : 'l') + num(q[0] - px) + num(q[1] - py); px = r1(px + r1(q[0] - px)); py = r1(py + r1(q[1] - py)); last = 1; } else { px = sx = r1(q[0]); py = sy = r1(q[1]); d += 'M' + px + ' ' + py; last = 0; } }
    w = w ? Math.max(0.1, Math.round(w * 100) / 100) : 0; var l = P.out[P.out.length - 1]; if (l && l.c === col && l.w === w) l.d += d; else P.out.push({d: d, c: col, w: w}); }
  // fill, and stroke w wide
  P.f = function (o, col) { if (col && o.length) walk(o, P.mono || col, 0); }; P.s = function (o, col, w) { if (col && o.length) walk(o, P.mono || col, w); };
  P.raw = function (s) { P.out.push({raw: s}); };
  P.svg = function () { return P.out.map(function (l) { if (l.raw) return l.raw; return l.w ? '<path d="' + l.d + '" fill="none" stroke="' + l.c + '" stroke-width="' + l.w + '" stroke-linecap="round" stroke-linejoin="round"/>' : '<path d="' + l.d + '" fill="' + l.c + '"/>'; }).join(''); };
  return P;
}
function soccer_layer(p) { var L = Lay(0); L.raw = p.svg(); return L; }
function soccer_rnd(seed) { return SR(seed * 7919 + 17); }

// ---------- the inks: bottle green, cream paper, tomato red, dusty blue, ink and mustard (mud is red over green) ----------
var soccer_C = {
  L: {string: '#5A4636', shade: 'rgba(26,56,52,0.36)', sky0: '#8DB8BC', sky1: '#BFD3C4', sky2: '#EFE3C2', cloud: '#F6ECD4', cloudSh: '#D6DCCA', hill: '#93B5A2', hill2: '#6A9A80', wood: '#3C6E55', tree: '#4C8257', treeLit: '#7FA765', treeSh: '#2F5E47', trunk: '#5A4636',
    wall: ['#F0DDB8', '#C9694B', '#E4C695', '#D7D3BC', '#B9573F'], wallSh: 'rgba(32,48,60,0.2)', roof: ['#7A4A40', '#46616B', '#A8472F', '#566E74'], win: '#33505C', winLit: '#33505C', chim: '#9C4B36',
    steel: '#55707A', steelSh: '#3C5560', lamp: '#F3E7CB', lampOff: '#8A9A9A',
    turf: '#7BA958', turf2: '#639850', rough: '#558A54', rough2: '#457A4C', bank: '#2F6146', bankLt: '#477C50', deep: '#234E3A', line: '#F6EED8', mud: '#93704E', mudDk: '#73533B', mudLt: '#B08D64', shadow: '#47794A', shadowMud: '#64492F', water: '#C9D8C6',
    red: '#C9472F', redDk: '#9C3525', redLt: '#DC6A48', cream: '#F3E7CB', creamSh: '#D3C3A0', ink: '#20303C', blue: '#5B8FA8', blueDk: '#40708A', mustard: '#DDA23A', mustardDk: '#B27B26', brick: '#A9553F', brickSh: '#7E3E31', inside: '#2F4B57', inside2: '#3E5E69', wood1: '#8A6546',
    net: '#FBF5E4', netBack: 'rgba(251,245,228,0.6)', post: '#FBF6E8', postSh: '#C5C4B0', postLn: '#8FA09A', twine: '#D9772E', pole: '#33505C',
    ball: '#FAF4E2', ballSeam: '#CDC4A8', ballSh: 'rgba(32,48,60,0.18)', ballInk: '#22313C', ballInkLt: '#44565F', ballMud: '#9A7550', glint: '#FFFDF5', hoard: ['#C9472F', '#F3E7CB', '#5B8FA8', '#DDA23A', '#2C5A41']},
  D: {beam: 'rgba(214,232,206,0.07)', string: '#8C8A78', shade: 'rgba(5,24,28,0.45)', sky0: '#0C1824', sky1: '#122534', sky2: '#1C3A48', cloud: '#1B3340', cloudSh: '#142834', hill: '#132B36', hill2: '#0F2530', wood: '#0D2229', tree: '#15392F', treeLit: '#2C6048', treeSh: '#0D2824', trunk: '#17211F',
    wall: ['#22363F', '#2B2D33', '#26393F', '#1E333C', '#2D2A2E'], wallSh: 'rgba(4,10,16,0.4)', roof: ['#141F29', '#182A35', '#1A2029', '#13242E'], win: '#0E1A24', winLit: '#E3A93F', chim: '#1B242C',
    steel: '#2F4753', steelSh: '#1D323D', lamp: '#FBF3D8', lampOff: '#33454C',
    turf: '#3E9163', turf2: '#2C7A53', rough: '#17493A', rough2: '#113B32', bank: '#0C2A26', bankLt: '#1E5343', deep: '#071B1B', line: '#F3EFDB', mud: '#5C4A39', mudDk: '#40352B', mudLt: '#7C6850', shadow: '#175640', shadowMud: '#30281F', water: '#B9CFC0',
    red: '#C2452F', redDk: '#7E2A22', redLt: '#DB6D4C', cream: '#EFE4C6', creamSh: '#A9A48C', ink: '#0B1620', blue: '#4F86A0', blueDk: '#2F5A70', mustard: '#E3A93F', mustardDk: '#A8742A', brick: '#4E2E2B', brickSh: '#2A2123', inside: '#4A3A2A', inside2: '#5E4A32', wood1: '#4A3A2E',
    net: '#F1ECD8', netBack: 'rgba(241,236,216,0.42)', post: '#F8F3E2', postSh: '#8FA39C', postLn: '#4E6A68', twine: '#D9772E', pole: '#0F2029',
    ball: '#F3EDD8', ballSeam: '#A9AE9C', ballSh: 'rgba(8,24,32,0.4)', ballInk: '#101C26', ballInkLt: '#33464E', ballMud: '#6F573E', glint: '#FFFDF2', hoard: ['#A83E2C', '#CFC6A8', '#3E6E84', '#B98A33', '#1E4A3A']}
};
// under the lamps a colour keeps its hue; in the dark it sinks to ink
function soccer_n(c, dk, f) { return dk ? mix(c, '#12242E', f == null ? 0.3 : f) : c; }

// ---------- the ground, in metres ----------
// X across the pitch (the goal is centred on 0), Z up the pitch from our goal line, Y up. Everything is the size it is in the
// laws of the game: the goal 7.32 by 2.44, boxes 5.5 and 16.5 from the line, the spot at 11, circle and arc of 9.15, a corner arc of 1.
// We stand on the grass bank behind the line, a few steps past the near post, looking across at the old stand.
var soccer_F = {gw: 3.66, gh: 2.44, hw: 23, len: 92, st: -26.4, sz0: 13.4, u: 0.04};
function soccer_geo(W, H) {
  var ph = H > W * 1.1, G = {ph: ph, W: W, H: H}, s, th;
  if (ph) { s = Math.min(W / 390, H / 720); G.S = s; G.cx = 9.4; G.cz = -7.2; G.h = 2.35; th = 54; G.f = 590 * s; G.vx = W * 0.5 - 38 * s; G.hz = H * 0.485; G.ball = [W * 0.5 + 84 * s, H - 74 * s, 64 * s]; }
  else { s = Math.min(H / 800, W / 1180); G.S = s; var over = Math.max(0, W - 1200 * s); G.cx = 10; G.cz = -9.5; G.h = 2.3; th = 47; G.f = 1210 * s; G.vx = 610 * s + over * 0.3; G.hz = H * 0.44; G.ball = [G.vx + 440 * s, H - 34 * s, 84 * s]; }
  // two timber lamp poles: X, Z, height (a tall frame gets tall ones)
  G.poles = ph ? [[-31, 10.5, 18.8], [-31, 47.5, 16]] : [[-31, 10.5, 12.4], [-31, 47.5, 12.4]];
  G.c = Math.cos(-th * Math.PI / 180); G.s = Math.sin(-th * Math.PI / 180);
  // to the camera's own axes: x right, z ahead
  G.V = function (X, Z) { var dx = X - G.cx, dz = Z - G.cz; return [dx * G.c - dz * G.s, dx * G.s + dz * G.c]; };
  G.P = function (X, Y, Z) { var v = G.V(X, Z), k = G.f / v[1]; return [G.vx + v[0] * k, G.hz + (G.h - Y) * k]; };
  G.k = function (X, Z) { return G.f / G.V(X, Z)[1]; };
  // a flat shape on the ground, cut off where it runs behind us
  G.ground = function (pts) { var v = pts.map(function (q) { return G.V(q[0], q[1]); }), o = [], n = v.length, zn = 2.2; for (var i = 0; i < n; i++) { var a = v[i], b = v[(i + 1) % n], ia = a[1] >= zn, ib = b[1] >= zn; if (ia) o.push(a); if (ia !== ib) { var t = (zn - a[1]) / (b[1] - a[1]); o.push([a[0] + (b[0] - a[0]) * t, zn]); } }
    return o.map(function (q) { var k = G.f / q[1]; return [G.vx + q[0] * k, G.hz + G.h * k]; }); };
  // planes: along the side of the pitch (x to the right is up the pitch), and across it
  G.side = function (X, Z0, u) { return function (x, y) { return G.P(X, -y * u, Z0 + x * u); }; };
  G.end = function (X0, Z, u) { return function (x, y) { return G.P(X0 + x * u, -y * u, Z); }; };
  G.sun = [-1.15, -0.62];   // the shadow of something a metre tall runs this far (light over our right shoulder)
  G.bank = function (x) { var f = x / W; return H - (ph ? 74 : 62) * s - (ph ? 10 : 22) * s * Math.sin(f * 3.1 + 0.5) - (ph ? 5 : 9) * s * Math.sin(f * 8 + 1); };
  return G;
}
// a painted line on the grass through world points, w metres wide and a little uneven
function soccer_line(G, p, w, r) { var a = [], b = [], i, n = p.length; for (i = 0; i < n; i++) { var q = p[Math.max(0, i - 1)], z = p[Math.min(n - 1, i + 1)], dx = z[0] - q[0], dz = z[1] - q[1], l = Math.sqrt(dx * dx + dz * dz) || 1, k = G.V(p[i][0], p[i][1])[1], ww = Math.max(w, 1.3 * k / G.f) * (0.42 + (r ? r() * 0.2 : 0.08)); a.push([p[i][0] - dz / l * ww, p[i][1] + dx / l * ww]); b.unshift([p[i][0] + dz / l * ww, p[i][1] - dx / l * ww]); }
  return soccer_G(G.ground(a.concat(b))); }
function soccer_steps(x0, z0, x1, z1, n) { var o = []; for (var i = 0; i <= n; i++) o.push([lerp(x0, x1, i / n), lerp(z0, z1, i / n)]); return o; }
function soccer_ring(x, z, rad, a0, a1, n) { var o = []; for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; o.push([x + Math.cos(a) * rad, z + Math.sin(a) * rad]); } return o; }

// ---------- the sky, the hills, the trees and the street ----------
// each cloud is cut out as one shape, with a shadow cut into it
var soccer_CLOUD = [
  {a: [[-128, 14, 1], [-104, 5], [-92, -13, 1], [-70, -20], [-55, -39], [-22, -46], [4, -34, 1], [22, -37], [44, -25], [52, -10, 1], [83, -12], [101, 2], [146, 13, 1], [96, 17], [20, 13], [-60, 19]], b: [[-128, 14, 1], [-80, 7], [-34, 9], [-10, -4, 1], [16, 3], [62, 1], [98, 8], [146, 13, 1], [96, 17], [20, 13], [-60, 19]]},
  {a: [[-76, 9, 1], [-52, 3], [-40, -11, 1], [-14, -16], [6, -31], [36, -27], [50, -9, 1], [70, -7], [112, 8, 1], [60, 11], [10, 8], [-34, 13]], b: [[-76, 9, 1], [-30, 3], [2, 1], [22, -9, 1], [40, 1], [74, 1], [112, 8, 1], [60, 11], [10, 8], [-34, 13]]},
  {a: [[-60, 5, 1], [-20, -3], [-4, -14, 1], [24, -13], [34, -3, 1], [82, 5, 1], [30, 7], [-14, 5]], b: [[-60, 5, 1], [-6, 0], [30, 1], [82, 5, 1], [30, 7], [-14, 5]]}];
function soccer_cloud(p, k, x, y, s, C) { var c = soccer_CLOUD[k]; p.save(); p.at(x, y, s); p.f(soccer_M(c.a), C.cloud); p.f(soccer_M(c.b), C.cloudSh); p.back(); }
function soccer_clouds(G) { var W = G.W, H = G.H, s = G.S; return G.ph ? [[0, W * 0.62, H * 0.09, 0.95 * s, 3], [1, W * 0.1, H * 0.17, 0.7 * s, 2]] : [[0, W * 0.6, H * 0.085, 1.3 * s, 3.2], [1, W * 0.88, H * 0.145, 1.05 * s, 2.4], [2, W * 0.25, H * 0.06, 1.1 * s, 1.8]]; }
// a leafy tree: one ragged outline, shade cut into one side and light into the other. k picks the outline
var soccer_TREE = [
  [[-7, 0, 1], [-20, -9], [-37, -10], [-41, -26, 1], [-50, -38], [-41, -56], [-32, -60, 1], [-33, -78], [-14, -94], [3, -90, 1], [20, -95], [33, -76], [32, -64, 1], [48, -55], [47, -34], [36, -26, 1], [35, -11], [17, -7], [7, 0, 1]],
  [[-6, 0, 1], [-24, -5], [-32, -20, 1], [-44, -26], [-42, -47], [-29, -56, 1], [-33, -70], [-20, -92], [-6, -99, 1], [1, -116], [15, -111], [19, -95, 1], [33, -84], [31, -66, 1], [44, -52], [38, -30], [26, -23, 1], [23, -6], [7, 0, 1]],
  [[-7, 0, 1], [-30, -4], [-52, -16], [-50, -34, 1], [-60, -46], [-44, -66], [-25, -65, 1], [-15, -80], [13, -82], [23, -69, 1], [45, -72], [58, -52], [50, -39, 1], [58, -22], [40, -6], [18, -8, 1], [8, 0, 1]]];
function soccer_tree(p, k, x, y, s, C, flip) { var T = soccer_TREE[k % 3], n; if (flip) T = T.map(function (q) { return [-q[0], q[1], q[2]]; }).reverse(); n = T.length; p.save(); p.at(x, y, s); p.f(soccer_G([[-4, 14], [-3, -30], [3, -30], [5, 14]]), C.trunk); p.f(soccer_M(T), C.tree);
  // the shade keeps to the side away from the sun, with a bitten edge; the light catches three clumps on the other
  p.f(soccer_M(T.slice(0, Math.round(n * 0.46)).concat([[-12, -78, 1], [-20, -66], [-15, -57], [-7, -55, 1], [-19, -46], [-24, -36, 1], [-12, -30], [-15, -20], [-3, -17, 1], [-4, -8]])), C.treeSh);
  p.f(soccer_M([[8, -84, 1], [18, -86], [27, -77], [30, -68, 1], [22, -70], [18, -76, 1], [12, -76]]).concat(soccer_M([[19, -58, 1], [31, -59], [41, -50], [42, -39, 1], [35, -44], [30, -49, 1], [25, -48]]), soccer_M([[10, -36, 1], [20, -37], [28, -30], [29, -22, 1], [22, -26], [15, -27]])), C.treeLit);
  p.s(soccer_W([[2, -62], [7, -65], [12, -63]]).concat(soccer_W([[-6, -88], [-1, -91], [4, -89]]), soccer_W([[2, -22], [7, -25], [13, -21]]), soccer_W([[14, -66], [18, -67], [22, -64]])), C.treeSh, 1.3); p.back(); }
function soccer_hills(p, G, C) { var W = G.W, y = G.hz + 20 * G.S, s = G.S * (G.ph ? 0.8 : 1), X = function (f) { return -50 + (W + 100) * f; };
  p.f(soccer_curve([[X(0), y - 172 * s], [X(0.16), y - 196 * s], [X(0.34), y - 184 * s], [X(0.5), y - 214 * s], [X(0.64), y - 232 * s], [X(0.78), y - 206 * s], [X(0.9), y - 190 * s], [X(1), y - 204 * s]], false).concat([1, X(1), y + 40, 1, X(0), y + 40, 3]), C.hill);
  p.f(soccer_curve([[X(0), y - 98 * s], [X(0.12), y - 112 * s], [X(0.26), y - 146 * s], [X(0.45), y - 128 * s], [X(0.66), y - 142 * s], [X(0.82), y - 166 * s], [X(0.93), y - 158 * s], [X(1), y - 132 * s]], false).concat([1, X(1), y + 40, 1, X(0), y + 40, 3]), C.hill2);
  // hedges and a wood on the hill, a few strokes each
  var h = function (f0, y0, f1, y1) { p.s(soccer_W([[X(f0), y - y0 * s], [X((f0 + f1) / 2) + 6 * s, y - (y0 + y1) / 2 * s - 3 * s], [X(f1), y - y1 * s]]), C.wood, 2.2 * s); };
  h(0.8, 160, 0.84, 96); h(0.9, 158, 0.885, 120); h(0.885, 120, 0.98, 110); h(0.2, 134, 0.23, 90);
  p.f(soccer_M([[X(0.862), y - 160 * s, 1], [X(0.872), y - 176 * s], [X(0.888), y - 171 * s, 1], [X(0.9), y - 183 * s], [X(0.922), y - 178 * s, 1], [X(0.94), y - 175 * s], [X(0.955), y - 152 * s, 1], [X(0.92), y - 144 * s], [X(0.885), y - 151 * s]]), C.wood); }
// one house of the street, in tenths of a metre: x along the road, w wide, h up to the eaves
function soccer_house(p, x, w, h, o, C) { var rh = w * (o.rf || 0.42), ov = w * 0.05, wl = C.wall[o.c], rf = C.roof[o.r], wx;
  p.f(soccer_G([[x, 0], [x, -h], [x + w, -h + (o.t || 0)], [x + w, 0]]), wl);
  if (o.gab) { p.f(soccer_G([[x - ov, -h + 2], [x + w * 0.52, -h - rh], [x + w + ov, -h + 2]]), rf); p.f(soccer_G([[x + w * 0.09, -h + 2], [x + w * 0.52, -h - rh * 0.78], [x + w * 0.93, -h + 2]]), wl); } else p.f(soccer_G([[x - ov, -h + 2], [x + w * 0.08, -h - rh * 0.72], [x + w * 0.94, -h - rh * 0.7], [x + w + ov, -h + 2]]), rf);
  p.f(soccer_R(x, -h, w * 0.2, h), C.wallSh);
  var cx = x + w * (o.ch || 0.76), cy = -h - rh * (o.gab ? 0.3 : 0.66); p.f(soccer_G([[cx, cy + 6], [cx, cy - w * 0.22], [cx + w * 0.17, cy - w * 0.22], [cx + w * 0.17, cy + 6]]), C.chim); p.f(soccer_R(cx + w * 0.02, cy - w * 0.3, w * 0.045, w * 0.09).concat(soccer_R(cx + w * 0.1, cy - w * 0.27, w * 0.045, w * 0.06)), C.trunk);
  (o.w || []).forEach(function (q) { wx = x + w * q[0]; var wy = -h + q[1]; p.f(soccer_R(wx, wy, w * 0.2, 14), q[2] ? C.winLit : C.win); p.s(soccer_L([[wx + w * 0.1, wy], [wx + w * 0.1, wy + 14]]), wl, 1); }); }
function soccer_street(p, G, C) {
  // [x, width, height, look]: no two alike. They stand on the road behind the ground, a little above it
  p.save(); p.map(G.side(-47, -12, 0.1));
  [[-20, 52, 78, {c: 1, r: 1, w: [[0.24, 6], [0.6, 6]]}], [34, 50, 84, {c: 0, r: 0, w: [[0.24, 7], [0.6, 7, 1]]}], [86, 46, 90, {c: 1, r: 1, gab: 1, rf: 0.55, w: [[0.4, 2]]}], [132, 62, 78, {c: 2, r: 0, t: 1, ch: 0.12, w: [[0.2, 7], [0.62, 7]]}], [195, 42, 86, {c: 4, r: 3, w: [[0.4, 7, 1]]}], [240, 60, 77, {c: 3, r: 2, gab: 1, rf: 0.48, ch: 0.7, w: [[0.24, 8], [0.56, 8, 1]]}], [304, 52, 88, {c: 1, r: 1, t: -2, w: [[0.22, 6], [0.62, 6]]}], [357, 48, 80, {c: 0, r: 0, ch: 0.1, w: [[0.4, 6]]}],
    [640, 58, 96, {c: 3, r: 1, w: [[0.2, 6], [0.6, 6, 1]]}], [700, 66, 88, {c: 0, r: 2, gab: 1, rf: 0.5, w: [[0.4, 5, 1]]}], [770, 60, 100, {c: 4, r: 0, w: [[0.24, 6], [0.62, 6]]}], [850, 60, 90, {c: 2, r: 3, ch: 0.2, w: [[0.24, 6, 1], [0.62, 6]]}], [920, 70, 96, {c: 1, r: 1, w: [[0.24, 6], [0.62, 6, 1]]}], [1000, 70, 90, {c: 0, r: 0, gab: 1, w: [[0.4, 6]]}], [1090, 76, 96, {c: 3, r: 2, w: [[0.24, 6], [0.62, 6]]}]].forEach(function (h) { soccer_house(p, h[0], h[1], h[2], h[3], C); });
  p.back(); }

function soccer_hedge(p, G, C) { var r = soccer_rnd(23), t = [], b = [], lo = [], z, q; for (z = -13; z < 150; z += 1.3 + r() * (z > 40 ? 3.4 : 1.6)) { var gap = z > 33 && z < 34.6, h = 2.95 + r() * 0.6 + (r() < 0.15 ? 0.5 : 0); q = G.P(-31.6, gap ? 2.1 : h, z); t.push([q[0], q[1], r() < 0.3 ? 1 : 0]); lo.push([q[0], q[1] + G.k(-31.6, z) * (0.5 + r() * 0.5)]); q = G.P(-31.6, -0.2, z); b.unshift([q[0], q[1], 1]); }
  p.f(soccer_M(t.concat(b), 0.14), C.treeSh); p.f(soccer_curve(t, false, 0.14).concat(soccer_curve(lo.reverse(), false, 0.14).map(function (v, i) { return i ? v : 1; }), [3]), C.tree); }

// ---------- the old stand: its own measure is 0.04 m, x from its near end, up is negative ----------
var soccer_ST = {w: 760, wall: -31, eave: -152, ridge: -214, back: 128, deep: 178, gx: 262, gw: 78, gy: -250, rise: 23, cols: [4, 128, 330, 452, 566, 672, 756]};
function soccer_roofMap(G) { var F = soccer_F, T = soccer_ST; return function (x, y) { var t = (y - T.eave) / (T.ridge - T.eave); return G.P(F.st + 0.7 - t * (T.back * F.u + 0.7), -y * F.u, F.sz0 + x * F.u); }; }
function soccer_standBack(p, G, C, dk) { var T = soccer_ST, F = soccer_F, i, y; p.save();
  // the dark inside and the steps of the terrace, each further back and higher
  p.map(function (x, y) { return G.P(F.st - T.deep * F.u + 0.6, -y * F.u, F.sz0 + x * F.u); }); p.f(soccer_R(-10, T.eave - 40, T.w + 20, 40 - T.eave), C.inside);
  p.map(G.side(F.st, F.sz0, F.u)); p.f(soccer_R(0, T.eave - 4, T.w, 60), C.inside);
  for (i = 3; i >= 0; i--) { y = T.wall - 4 - i * T.rise; p.map(G.side(F.st - 1.2 - i * 1.05, F.sz0, F.u)); p.f(soccer_R(0, y, T.w, Math.min(T.rise + 30, -y)), C.inside); p.f(soccer_R(0, y, T.w, 5), C.inside2); }
  p.back(); }
function soccer_standEnd(p, G, C) { var T = soccer_ST, F = soccer_F, o; p.save();
  // the near end: brick, in shade, with a door and a flight of steps, the roof's end above it
  p.map(G.end(F.st, F.sz0, F.u)); p.f(soccer_G([[0, 0], [0, T.eave - 4], [-T.back, T.ridge], [-T.deep, T.eave - 30], [-T.deep, 0]]), C.brickSh); p.f(soccer_R(-120, -56, 26, 56), C.ink); p.f(soccer_R(-74, -132, 22, 26), C.winLit); p.s(soccer_L([[-63, -132], [-63, -106]]), C.brickSh, 2);
  o = []; [[-150, -88], [-40, -70], [-28, -118], [-160, -30], [-46, -24], [-104, -148], [-132, -120], [-18, -40]].forEach(function (q) { o.push(0, q[0], q[1], 1, q[0] + 13, q[1], 0, q[0] + 7, q[1] + 6, 1, q[0] + 20, q[1] + 6); }); p.s(o, C.brick, 2.2);
  p.s(soccer_L([[6, T.eave - 2], [-T.back, T.ridge - 4], [-T.deep - 6, T.eave - 30]]), C.redDk, 7); p.back(); }
function soccer_standFront(p, G, C, dk) { var T = soccer_ST, F = soccer_F, r = soccer_rnd(11), i, x, y, o, face = G.side(F.st, F.sz0, F.u); p.save();
  p.map(face);
  // iron columns: a lit edge on the right, a capital and two brackets each
  T.cols.forEach(function (cx, i) { p.f(soccer_R(cx - 4, T.eave, 8, -T.eave), C.creamSh); p.f(soccer_R(cx + 0.6, T.eave, 3.4, -T.eave), C.cream); p.f(soccer_R(cx - 6, T.eave + 17, 12, 4), C.creamSh);
    [-1, 1].forEach(function (d) { if ((!i && d < 0) || (i === T.cols.length - 1 && d > 0)) return; p.s(soccer_W([[cx + d * 3, T.eave + 21], [cx + d * 7, T.eave + 9], [cx + d * 22, T.eave + 3]], 0.3), C.creamSh, 2.8); }); });
  // the roof: a ridge that has sagged, shingles cut round at the bottom, some lost, a patch of newer ones
  p.map(soccer_roofMap(G)); p.f(soccer_M([[-14, T.eave, 1], [-6, T.ridge, 1], [250, T.ridge + 4], [500, T.ridge + 6], [T.w + 6, T.ridge, 1], [T.w + 14, T.eave, 1]]), C.red);
  o = []; var pk = []; for (i = 1; i <= 6; i++) { y = lerp(T.ridge, T.eave - 3, i / 6); var w = 17 + r() * 2; for (x = -12 + (i % 2 ? 0 : -w / 2); x < T.w + 8; x += w) { var q0 = Math.max(-11, x), q1 = Math.min(T.w + 10, x + w); if (r() < 0.11) { if (r() < 0.5) pk.push([q0, q1, y]); continue; } var dip = 5 + r() * 2; o.push(0, q0, y - 1, 2, q0 + 2, y + dip * 0.7, q1 - 2, y + dip * 0.7, q1, y - 1); } }
  p.s(o, C.redDk, 1.3); pk.forEach(function (q) { p.f([0, q[0], q[2] - 9, 1, q[1], q[2] - 9, 1, q[1], q[2] - 1, 2, q[1] - 2, q[2] + 4, q[0] + 2, q[2] + 4, q[0], q[2] - 1, 3], C.redLt); });
  p.f(soccer_G([[520, -199], [586, -200], [591, -172], [523, -171]]), C.redLt); p.s(soccer_L([[522, -186], [588, -187]]), C.redDk, 1.3); p.s(soccer_W([[-7, T.ridge], [250, T.ridge + 3], [500, T.ridge + 5], [T.w + 7, T.ridge]]), C.cream, 5);
  // a ball that went up there years ago
  p.f(soccer_E(446, -178, 7, 8), C.creamSh); p.f(soccer_E(448, -179, 5, 5.6), C.cream); p.f(soccer_G([[443, -181], [448, -182], [449, -177], [444, -176]]), C.ink);
  // the valance: a cream board with rounded tongues cut by hand, two of them gone
  p.map(G.side(F.st + 0.7, F.sz0, F.u)); o = []; for (x = -14, i = 0; x < T.w + 8; i++) { var tw = 14 + r() * 3, x1 = Math.min(x + tw, T.w + 14); if (i !== 34 && i !== 9) o.push(0, x, T.eave + 3, 1, x1, T.eave + 3, 1, x1 - 0.3, T.eave + 9, 2, x1 - 1.8, T.eave + 19 + r() * 1.5, x + 2, T.eave + 19 + r(), x + 0.4, T.eave + 9, 3); x = x1; }
  p.f(o, C.cream); p.f(soccer_G([[-15, T.eave - 5], [T.w + 14, T.eave - 4], [T.w + 14, T.eave + 5], [-15, T.eave + 4]]), C.cream); p.f(soccer_R(-14, T.eave + 3.4, T.w + 28, 1.8), C.creamSh);
  // the gable with the clock, nearer one end than the other
  var g = T.gx, gw = T.gw; p.f(soccer_G([[g - gw - 6, T.eave + 6], [g + 2, T.gy - 8], [g + gw + 7, T.eave + 6]]), C.redDk); p.f(soccer_G([[g - gw + 5, T.eave + 3], [g + 2, T.gy + 6], [g + gw - 4, T.eave + 3]]), C.cream);
  p.f(soccer_G([[g - gw + 5, T.eave + 3], [g + 2, T.gy + 6], [g - 8, T.eave + 3]]), C.creamSh); o = []; for (x = g - 52; x < g + 56; x += 13) { var hh = (1 - Math.abs(x - g - 1) / gw) * (T.eave - T.gy); o.push(0, x, T.eave + 2, 1, x + 0.6, T.eave - hh + 14); } p.s(o, C.wood1, 0.9);
  p.s(soccer_L([[g - gw - 6, T.eave + 5], [g + 2, T.gy - 6], [g + gw + 7, T.eave + 5]]), C.red, 6.5);
  var ky = T.eave - 36; p.f(soccer_E(g + 1, ky, 25, 24), C.ink); p.f(soccer_E(g + 1, ky, 21, 20.4), C.cream); o = []; for (i = 0; i < 12; i++) { var an = i * Math.PI / 6, r0 = i % 3 ? 17 : 14.5; o.push(0, g + 1 + Math.sin(an) * r0, ky - Math.cos(an) * r0, 1, g + 1 + Math.sin(an) * 18.8, ky - Math.cos(an) * 18.8); } p.s(o, C.ink, 1.8);
  // the wall along the pitch: painted boards, and bare brick where one came off
  p.map(G.side(F.st + 0.9, F.sz0, F.u)); p.f(soccer_G([[-14, 1], [-14, T.wall], [T.w + 14, T.wall - 1], [T.w + 14, 1]]), C.brick);
  [[-8, 74, 0, 'ball'], [71, 66, 1, 'pie'], [142, 92, 2, 'fish'], [238, 58, 4, 'leaf'], [299, 76, 3, 'boot'], [380, 66, 0, 'cup'], [450, 70], [524, 82, 1, 'hen'], [610, 58, 2, 'moon'], [672, 92, 4, 'fish']].forEach(function (b) { if (b[2] == null) { o = []; for (y = -25; y < -2; y += 7) for (x = b[0] + (y % 2 ? 3 : 10); x < b[0] + b[1] - 8; x += 15) o.push(0, x, y, 1, x + 9, y); p.s(o, C.brickSh, 1.8); return; }
    var bg = C.hoard[b[2]], a = function () { return (r() - 0.5) * 2; }, bx = b[0], by = T.wall + 4; p.f(soccer_G([[bx + a(), by + a()], [bx + b[1] + a(), by + a()], [bx + b[1] + a(), by + 25 + a()], [bx + a(), by + 25 + a()]]), bg); soccer_sign(p, b[3], bx + b[1] / 2, T.wall + 16, C, b[2] === 1 || b[2] === 3 ? C.ink : C.cream, bg); });
  p.f(soccer_G([[-15, T.wall + 1], [-15, T.wall - 4], [T.w + 15, T.wall - 5], [T.w + 15, T.wall]]), C.creamSh);
  p.back(); }
// a bedsheet with a fox painted on it, hung over the wall
function soccer_sheet(p, G, C) { var F = soccer_F, T = soccer_ST; p.save(); p.map(G.side(F.st + 1, F.sz0, F.u)); p.at(414, T.wall - 1, 1.1, 1.1, 0.02); p.f(soccer_M([[-52, 0, 1], [-20, 2], [18, 1], [50, -1, 1], [51, 14], [48, 27, 1], [10, 29], [-20, 26], [-51, 29, 1], [-50, 14]], 0.12), C.cream); p.f(soccer_M([[-52, 0, 1], [-46, 2], [-40, 14], [-44, 27], [-51, 29, 1], [-50, 14]], 0.12), C.creamSh);
  p.f(soccer_M([[-13, 4, 1], [-6, 8], [4, 8], [11, 3, 1], [13, 14], [7, 19], [-1, 25, 1], [-9, 20], [-15, 15]], 0.15), C.red); p.f(soccer_G([[-10, 18], [-1, 16], [8, 18], [-1, 25]]), C.cream); p.f(soccer_E(-6, 14, 1.3).concat(soccer_E(4, 14, 1.3), soccer_E(-1, 23, 1.8)), C.ink); p.s(soccer_L([[-34, 9.4], [-37, 7], [-41.6, 8.6], [-43.4, 14], [-41, 20], [-36.6, 20.6], [-33.6, 18], [-33.8, 14.6], [-37.4, 14.4]]).concat(soccer_L([[-24.4, 8], [-28.4, 10], [-29.2, 16], [-25.6, 21], [-21, 19.6], [-19, 14], [-21, 9], [-24.4, 8]]), soccer_L([[30.4, 5.4], [29.4, 16]]), soccer_L([[29, 20.4], [29.2, 21]])), C.ink, 2.6); p.back(); }
// the pictures painted on the boards (no names: a fishmonger, a baker, a cobbler, a cafe)
function soccer_sign(p, k, x, y, C, c, bg) { p.save(); p.at(x, y, 1);
  if (k === 'ball') { p.f(soccer_E(6, 0, 8.4), c); p.f(soccer_G([[3, -1], [6, -3.4], [9, -1], [8, 2.6], [4, 2.6]]), bg); p.s(soccer_L([[6, -3.4], [6, -8]]).concat(soccer_L([[9, -1], [14, -2.6]]), soccer_L([[3, -1], [-2, -2.6]]), soccer_L([[8, 2.6], [11, 7]]), soccer_L([[4, 2.6], [1, 7]])), bg, 1.3); p.s(soccer_L([[-20, -4], [-7, -4]]).concat(soccer_L([[-16, 1], [-6, 1]])), c, 1.8); }
  else if (k === 'pie') { p.f(soccer_M([[-15, 1, 1], [-8, -7], [6, -8], [15, 0, 1], [11, 8, 1], [-11, 8, 1]], 0.14), C.red); p.s(soccer_W([[-15, 1], [-8, 3], [0, 1], [8, 3], [15, 0]]), bg, 1.6); }
  else if (k === 'fish') { p.f(soccer_M([[-20, 0, 1], [-8, -7], [6, -5], [15, 0, 1], [24, -7, 1], [21, 0], [24, 7, 1], [15, 1, 1], [6, 6], [-8, 6]], 0.16), c); p.f(soccer_E(-12, -1.5, 1.4), bg); p.s(soccer_W([[-5, -5], [-3, 0], [-5, 4]]), bg, 1.3); }
  else if (k === 'leaf') { p.f(soccer_M([[-14, 7, 1], [-8, -6], [8, -8], [13, -8, 1], [11, 4], [-2, 8]], 0.16), c); p.s(soccer_L([[-17, 10], [8, -4]]), bg, 1.3); }
  else if (k === 'boot') { p.f(soccer_M([[-12, -9, 1], [-2, -9, 1], [1, 0, 1], [13, 2], [15, 7, 1], [-12, 7, 1]], 0.14), c); p.s(soccer_L([[-3, -5], [2, -7]]).concat(soccer_L([[-2, -1], [4, -4]])), bg, 1.4); }
  else if (k === 'cup') { p.f(soccer_M([[-10, -5, 1], [9, -5, 1], [7, 5], [2, 8, 1], [-4, 8, 1], [-9, 5]], 0.14), c); p.s(soccer_W([[8, -3], [14, -2], [8, 4]], 0.3), c, 2.2); p.s(soccer_L([[-13, 10], [12, 10]]), c, 1.6); }
  else if (k === 'hen') { p.f(soccer_M([[-14, -7, 1], [-7, -1], [2, -2], [6, -9], [12, -8], [15, -4, 1], [11, -3], [9, 5], [0, 8], [-9, 5]], 0.16), C.redDk); p.s(soccer_L([[-1, 8], [-1, 11]]).concat(soccer_L([[4, 8], [4, 11]])), C.mustardDk, 1.5); }
  else if (k === 'moon') { p.f(soccer_M([[2, -10, 1], [-9, -6], [-9, 6], [3, 10, 1], [-3, 4], [-3, -5]], 0.2), c); p.f(soccer_E(12, -3, 1.6).concat(soccer_E(16, 5, 1.2)), c); }
  p.back(); }


// ---------- the grass ----------
function soccer_turf(p, G, C, dk) { var F = soccer_F, W = G.W, H = G.H, r = soccer_rnd(3), i, k, o, S = G.S;
  p.f(soccer_R(-50, G.hz, W + 100, H - G.hz + 50), C.rough); p.f(soccer_G(G.ground([[-60, -20], [-23.6, -20], [-23.6, 96], [-60, 96]])), C.rough2);
  // mown bands 5.5 m wide, in step with the boxes; the mower wandered a little, and the edges are dry brush
  p.f(soccer_G(G.ground([[-F.hw - 0.5, -0.7], [F.hw, -0.7], [F.hw, F.len], [-F.hw - 0.5, F.len]])), C.turf);
  for (i = 0; i < 9; i++) { var z0 = i * 11 + 5.5 * (i % 2 ? 1 : 1), z1 = z0 + 5.5, a = soccer_steps(-F.hw - 0.4, z0, F.hw, z0, 12), b = soccer_steps(F.hw, z1, -F.hw - 0.4, z1, 12); if (z0 > F.len) break; if (z1 > F.len) b.forEach(function (q) { q[1] = F.len; });
    a.concat(b).forEach(function (q) { q[1] += (r() - 0.5) * 0.16; }); p.f(soccer_G(G.ground(a.concat(b))), C.turf2);
    for (k = 0; k < (i < 3 ? 9 : 3); k++) { var x = -22 + r() * 30, l = 1.2 + r() * 4.5, up = r() < 0.5, zz = up ? z0 : z1, d = (0.1 + r() * 0.42) * (up ? 1 : -1); p.f(soccer_G(G.ground([[x, zz + d * 0.5], [x + l * 0.4, zz + d * 0.72], [x + l, zz + d * 0.6], [x + l * 0.7, zz + d * 0.85], [x + l * 0.2, zz + d * 0.8]])), C.turf); p.f(soccer_G(G.ground([[x + 3, zz - d * 0.4], [x + 3 + l, zz - d * 0.55], [x + 3 + l * 0.6, zz - d * 0.75]])), C.turf2); } }
  p.f(soccer_G(G.ground([[-F.hw - 0.4, -0.7], [F.hw, -0.7], [F.hw, 0.05], [-F.hw - 0.4, 0.05]])), C.turf2); }
// the goalmouth nobody has reseeded: mud, wetter mud, a puddle and the turf hanging on round the edge
function soccer_mud(p, G, C) { var g = function (pts, T) { return soccer_M(pts.map(function (q) { var s = G.P(q[0], 0, q[1]); return q[2] ? [s[0], s[1], 1] : s; }), T || 0.17); }, r = soccer_rnd(8), i, o = [];
  p.f(g([[-4.1, 0.2], [-4.4, 1.3, 1], [-3.2, 1.9], [-2.6, 3.0, 1], [-1.1, 3.3], [-0.2, 5.1], [1.1, 5.5], [1.7, 3.7, 1], [2.9, 3.4], [3.1, 2.2, 1], [4.3, 1.6], [4.2, 0.2], [3.1, -0.9], [1.6, -0.7, 1], [0.2, -1.2], [-1.8, -0.8], [-3.2, -1.0]]), C.mud);
  p.f(g([[-2.4, 0.5], [-1.5, 1.7, 1], [0.3, 2.1], [1.9, 1.5], [2.2, 0.4], [0.6, -0.1, 1], [-1.1, 0]]).concat(g([[0, 3.2], [0.4, 4.3], [1.1, 4.4], [0.9, 3.3, 1]])), C.mudDk);
  p.f(g([[-3.7, 0.5], [-3.5, 1.1], [-2.7, 1.2, 1], [-2.9, 0.5]]).concat(g([[2.4, 2.0], [2.9, 1.6], [3.7, 1.2, 1], [3.1, 1.0], [2.4, 1.4]])), C.mudLt);
  p.f(g([[-0.9, 0.55], [-0.5, 1.05], [0.5, 1.2], [1.2, 0.9, 1], [0.9, 0.5], [0.1, 0.32]]), C.water); p.f(g([[-0.9, 0.55], [-0.5, 1.05], [0.5, 1.2], [0.1, 0.92], [-0.4, 0.75]]), C.mudDk);
  // tufts that held on, stud marks, and the worn patch at the spot
  for (i = 0; i < 26; i++) { var a = r() * 6.28, x = Math.cos(a) * (3.4 + r() * 0.9), z = 1.7 + Math.sin(a) * (1.6 + r() * 1.5), q = G.P(x, 0, z), k = G.k(x, z) * (0.03 + r() * 0.04); if (z < 0.4) continue; o = o.concat(soccer_G([[q[0] - 1.6 * k, q[1]], [q[0] - 2 * k, q[1] - 1.6 * k], [q[0] - 0.4 * k, q[1] - 0.5 * k], [q[0] + 0.6 * k, q[1] - 2.2 * k], [q[0] + 0.9 * k, q[1] - 0.4 * k], [q[0] + 2.2 * k, q[1] - 1.2 * k], [q[0] + 1.6 * k, q[1]]])); }
  p.f(o, C.turf2); o = []; for (i = 0; i < 22; i++) { var x2 = -3 + r() * 6, z2 = 0.3 + r() * 2.8, q2 = G.P(x2, 0, z2), k2 = G.k(x2, z2) * 0.05; o.push(0, q2[0], q2[1], 1, q2[0] + k2 * 2, q2[1] + k2 * 0.3); } p.s(o, C.mudDk, 1.6 * G.S);
  p.f(g([[-0.7, 10.7], [-0.4, 11.5], [0.6, 11.7], [1.0, 11.0], [0.4, 10.3]]).concat(g([[-23.9, 18], [-23.3, 19], [-23.5, 27], [-24.1, 30]]), g([[-23.9, 34], [-23.2, 37], [-23.6, 44], [-24.2, 42]])), C.mudLt); }
function soccer_lines(p, G, C) { var F = soccer_F, r = soccer_rnd(17), L = function (a, w) { return soccer_line(G, a, w || 0.12, r); }, o = [], PI = Math.PI, xr = Math.min(F.hw, G.cx - 1.4);
  o = o.concat(L(soccer_steps(-F.hw, 0, xr, 0, 30)), L(soccer_steps(-F.hw, 0, -F.hw, F.len, 30)), L(soccer_steps(-F.hw, F.len, F.hw, F.len, 6)),
    L(soccer_steps(-9.16, 0, -9.16, 5.5, 5)), L(soccer_steps(-9.16, 5.5, 9.16, 5.5, 14)), L(soccer_steps(9.16, 5.5, 9.16, 1.5, 4)), L(soccer_steps(-20.16, 0, -20.16, 16.5, 10)), L(soccer_steps(-20.16, 16.5, 20.16, 16.5, 26)), L(soccer_steps(20.16, 16.5, 20.16, 9, 4)),
    L(soccer_ring(0, 11, 9.15, PI / 2 - 0.925, PI / 2 + 0.925, 18)), L(soccer_ring(-F.hw, 0, 1, 0, PI / 2, 8)), L(soccer_steps(-F.hw, F.len / 2, F.hw, F.len / 2, 16)), L(soccer_ring(0, F.len / 2, 9.15, 0, PI * 2, 40)),
    L(soccer_steps(-20.16, F.len, -20.16, F.len - 16.5, 4)), L(soccer_steps(-20.16, F.len - 16.5, 20.16, F.len - 16.5, 6)));
  p.f(o, C.line); p.f(soccer_G(G.ground(soccer_ring(0, 11, 0.13, 0, 6.28, 8))).concat(soccer_G(G.ground(soccer_ring(0, F.len / 2, 0.15, 0, 6.28, 8)))), C.line); }
// a white rail round the pitch, one length of it missing
function soccer_rail(p, G, C) { var X = -24.7, z, a = [], b = []; for (z = 7; z < 92; z += 3) { var q = G.P(X, 0, z), t = G.P(X, 1.02, z), k = G.k(X, z) * 0.06; if (q[0] < -20 || q[0] > G.W + 30) continue; a = a.concat(soccer_R(q[0] - k, t[1], 2 * k, q[1] - t[1])); if (Math.abs(z - 34) < 0.1) continue; var e = G.P(X, 1.0, z + 3), e2 = G.P(X, 0.9, z + 3), t2 = G.P(X, 0.9, z), m = G.P(X, 0.55, z), m2 = G.P(X, 0.55, z + 3), m3 = G.P(X, 0.48, z + 3), m4 = G.P(X, 0.48, z); b = b.concat(soccer_G([[t[0], t[1]], e, e2, t2]), soccer_G([m, m2, m3, m4])); } p.f(a, C.creamSh); p.f(b, C.cream); }

// ---------- shadows, all falling the same way ----------
function soccer_shade(G, X, Z, pts) { return soccer_G(G.ground(pts.map(function (q) { return [X + q[0] * G.c + q[1] * G.sun[0], Z - q[0] * G.s + q[1] * G.sun[1]]; }))); }
function soccer_goalShade(G) { var g = soccer_F, X = g.gw, Y = g.gh, sx = G.sun[0], sz = G.sun[1], w = 0.07, o = [], bar = function (a, b) { var dx = b[0] - a[0], dz = b[1] - a[1], l = Math.sqrt(dx * dx + dz * dz), nx = -dz / l * w, nz = dx / l * w; return soccer_G(G.ground([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]])); };
  [-X, X].forEach(function (x) { o = o.concat(bar([x, 0], [x + Y * sx, Y * sz])); }); return o.concat(bar([-X + Y * sx, Y * sz], [X + Y * sx, Y * sz]), bar([X, -2], [X + 2.3 * sx, -1 + 2.3 * sz])); }

// ---------- the goal and its net ----------
// the net's line from the bar over the top and down to the pegs behind: [distance behind the goal line, height]
var soccer_NP = [[0, 2.4], [0.5, 2.31], [1.0, 2.27], [1.22, 1.75], [1.5, 1.1], [1.78, 0.5], [2.05, 0.03]];
function soccer_np(b) { var P = soccer_NP, i, l; for (i = 1; i < P.length; i++) { var dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1]; l = Math.sqrt(dx * dx + dy * dy); if (b <= l || i === P.length - 1) { var t = Math.min(1.02, b / l); return [P[i - 1][0] + dx * t, P[i - 1][1] + dy * t]; } b -= l; } return P[P.length - 1]; }
function soccer_back(y) { var P = soccer_NP; for (var i = 3; i < P.length; i++) if (y >= P[i][1]) return lerp(P[i - 1][0], P[i][0], (P[i - 1][1] - Math.min(y, P[2][1])) / (P[i - 1][1] - P[i][1])); return 2.05; }
var soccer_NL = 3.52, soccer_HOLE = [0.95, 2.05, 0.42];
// hexagons in the net's own flat measure (metres): lines of points, for a piece w by h; keep(x, y) says which stay
function soccer_hex(w, h, c, keep) { var nx = Math.round(w / c), cw = w / nx, s = cw / 1.732, ny = Math.round(h / (1.5 * s)), sy = h / ny / 1.5, j, k, L = [], cur; for (j = 0; j <= ny; j++) { cur = []; for (k = 0; k <= nx * 2; k++) { var x = k * cw / 2, y = Math.min(h, j * 1.5 * sy + ((k + j) % 2 ? 0 : sy / 2)); if (keep && !keep(x, y)) { if (cur.length > 1) L.push(cur); cur = []; } else cur.push([x, y]); if (j < ny && (k + j) % 2 === 0) { var a = [x, y], b = [x, (j + 1) * 1.5 * sy]; if (!keep || (keep(a[0], a[1]) && keep(b[0], b[1]))) L.push([a, b]); } } if (cur.length > 1) L.push(cur); } return L; }
function soccer_netLines() { var g = soccer_F, H = soccer_HOLE, in_ = function (x, y) { var dx = x - g.gw - H[0], dy = y - H[1], a = Math.atan2(dy, dx); return Math.sqrt(dx * dx + dy * dy * 1.3) > H[2] * (0.86 + 0.2 * Math.sin(a * 3 + 1)); }, r = soccer_rnd(41), i, mend = [];
  // the mended hole: orange twine, pulled across by someone in a hurry
  [[-0.42, -0.2, 0.36, 0.26], [-0.44, 0.06, 0.2, 0.36], [-0.3, -0.33, 0.42, 0.04], [-0.05, -0.38, 0.34, -0.2], [0.36, -0.24, -0.3, 0.3], [0.1, -0.38, -0.44, 0.0], [0.42, 0.0, -0.06, 0.37], [-0.14, -0.36, -0.1, 0.36], [0.2, -0.34, 0.16, 0.34]].forEach(function (q) { mend.push([[H[0] + g.gw + q[0], H[1] + q[1]], [H[0] + g.gw + (q[0] + q[2]) / 2 + (r() - 0.5) * 0.06, H[1] + (q[1] + q[3]) / 2 + (r() - 0.5) * 0.06], [H[0] + g.gw + q[2], H[1] + q[3]]]); });
  return {back: soccer_hex(g.gw * 2, soccer_NL, 0.245, in_), side: soccer_hex(2.05, 2.3, 0.245), mend: mend}; }
// a point of the net on the screen. push(piece, x, y) gives how far it's been moved [X, Y, Z]
function soccer_netAt(G, piece, x, y, push) { var g = soccer_F, q, X, Y, Z; if (piece === 'b') { q = soccer_np(y); X = x - g.gw; Y = q[1] - 0.05 * Math.sin(Math.PI * x / (g.gw * 2)) * Math.min(1, y); Z = -q[0]; } else { Y = 2.35 - y * 2.32 / 2.3; Z = -x / 2.05 * soccer_back(Y) * (Y > 2.27 ? 0.98 : 1); X = piece === 'r' ? g.gw : -g.gw; }
  if (push) { var d = push(piece, x, y); if (d) { X += d[0]; Y += d[1]; Z += d[2]; } } return G.P(X, Math.max(0, Y), Z); }
function soccer_netOps(G, piece, L, push) { var o = [], i, j; for (i = 0; i < L.length; i++) for (j = 0; j < L[i].length; j++) { var s = soccer_netAt(G, piece, L[i][j][0], L[i][j][1], push); o.push(j ? 1 : 0, s[0], s[1]); } return o; }
// (ops in screen px, so its strokes are too)
function soccer_net(p, G, C, N, push) { var S = G.S, w = G.ph ? 1 : 1.35; p.s(soccer_netOps(G, 'l', N.side, push), C.netBack, w * 0.7 * S); p.s(soccer_netOps(G, 'b', N.back, push), C.net, w * S); p.s(soccer_netOps(G, 'r', N.side, push), C.net, w * S); p.s(soccer_netOps(G, 'b', N.mend, push), C.twine, w * 1.35 * S);
  var o = []; N.mend.forEach(function (l) { [0, 2].forEach(function (i) { var s = soccer_netAt(G, 'b', l[i][0], l[i][1], push); o = o.concat(soccer_E(s[0], s[1], 2 * S)); }); }); p.f(o, C.twine); }
// a round bar between two points in the air: lit on top or on the right, shaded on the other side
function soccer_bar(p, G, a, b, w, c, sh, side) { var s = G.P(a[0], a[1], a[2]), t = G.P(b[0], b[1], b[2]), ka = G.k(a[0], a[2]) * w / 2, kb = G.k(b[0], b[2]) * w / 2, dx = t[0] - s[0], dy = t[1] - s[1], l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l, ny = dx / l; if (side && nx > 0) { nx = -nx; ny = -ny; } if (!side && ny < 0) { nx = -nx; ny = -ny; }
  p.f(soccer_G([[s[0] + nx * ka, s[1] + ny * ka], [t[0] + nx * kb, t[1] + ny * kb], [t[0] - nx * kb, t[1] - ny * kb], [s[0] - nx * ka, s[1] - ny * ka]]), c);
  if (sh) p.f(soccer_G([[s[0] + nx * ka, s[1] + ny * ka], [t[0] + nx * kb, t[1] + ny * kb], [t[0] + nx * kb * 0.25, t[1] + ny * kb * 0.25], [s[0] + nx * ka * 0.25, s[1] + ny * ka * 0.25]]), sh); }
function soccer_goalBars(p, G, C) { var X = soccer_F.gw, Y = soccer_F.gh, e = 0.06;
  soccer_bar(p, G, [-X, 0, 0], [-X, Y + e, 0], 0.13, C.post, C.postSh, 1); soccer_bar(p, G, [-X - e, Y, 0], [X + e, Y, 0], 0.13, C.post, C.postSh); soccer_bar(p, G, [X, 0, 0], [X, Y + e, 0], 0.13, C.post, C.postSh, 1);
  // scuffs, and tape where the bar was cracked
  var k = G.k(X, 0) * 0.01, q = G.P(X, 0, 0), t = G.P(1.5, Y, 0), k2 = G.k(1.5, 0) * 0.01; p.f(soccer_R(q[0] - 6.4 * k, q[1] - 34 * k, 12.6 * k, 3 * k).concat(soccer_R(q[0] - 2 * k, q[1] - 92 * k, 6 * k, 9 * k), soccer_R(q[0] - 6 * k, q[1] - 14 * k, 9 * k, 11 * k)), C.mudLt); p.f(soccer_G([[t[0] - 9 * k2, t[1] - 7.4 * k2], [t[0] + 8 * k2, t[1] - 7.6 * k2], [t[0] + 9 * k2, t[1] + 7 * k2], [t[0] - 7 * k2, t[1] + 7.6 * k2]]), C.twine); }
function soccer_goalFrame(p, G, C) { var X = soccer_F.gw; [-X, X].forEach(function (x) { var q = [[x, 2.42, 0], [x, 2.34, -0.7], [x, 2.27, -1.02], [x, 2.05, -1.14], [x, 0.03, -2.05]]; for (var i = 1; i < q.length; i++) soccer_bar(p, G, q[i - 1], q[i], 0.055, C.pole); soccer_bar(p, G, [x, 0.03, -2.05], [x, 0.03, 0], 0.045, C.pole); }); soccer_bar(p, G, [-X, 0.03, -2.05], [X, 0.03, -2.05], 0.05, C.pole); }
// what keeps the net down: three bricks and somebody's jumper
function soccer_weights(p, G, C) { [[-2.3, 0.1], [0.9, -0.25], [2.35, 0.3]].forEach(function (b) { var q = G.P(b[0], 0, -2.1), k = G.k(b[0], -2.1) * 0.01; p.save(); p.at(q[0], q[1], k, k, b[1] * 0.3); p.f(soccer_G([[-13, 5], [-13, -6], [11, -8], [11, 3]]), C.brick); p.f(soccer_G([[-13, -6], [-6, -11], [17, -13], [11, -8]]), C.redLt); p.f(soccer_G([[11, 3], [11, -8], [17, -13], [17, -2]]), C.brickSh); p.back(); });
  var q = G.P(3.55, 0, -2.2), k = G.k(3.55, -2.2) * 0.01; p.save(); p.at(q[0], q[1], k); p.f(soccer_M([[-34, 6, 1], [-30, -9], [-14, -17], [2, -14, 1], [12, -20], [27, -10], [34, 5, 1], [16, 10], [6, 5, 1], [-8, 11]], 0.16), C.blueDk); p.f(soccer_M([[-34, 6, 1], [-30, -9], [-20, -14], [-22, -2], [-10, 2], [-8, 11], [-22, 9]], 0.16), C.ink); p.s(soccer_W([[8, -14], [14, -8], [24, -8]]), C.cream, 2.4); p.back(); }

// ---------- a real football: twelve pentagons and twenty hexagons ----------
var soccer_ICO = null;
function soccer_ico() { if (soccer_ICO) return soccer_ICO; var f = (1 + Math.sqrt(5)) / 2, V = [], i, j, s; [[0, 1, f], [1, f, 0], [f, 0, 1]].forEach(function (q) { [1, -1].forEach(function (a) { [1, -1].forEach(function (b) { V.push(q[0] === 0 ? [0, a, b * f] : q[2] === 0 ? [a, b * f, 0] : [a * f, 0, b]); }); }); });
  s = Math.sqrt(1 + f * f); V = V.map(function (v) { return [v[0] / s, v[1] / s, v[2] / s]; }); var d = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }, nb = V.map(function (v) { return V.map(function (w, k) { return k; }).filter(function (k) { return V[k] !== v && d(V[k], v) > 0.4; }); }), at = function (a, b, t) { var q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], l = Math.sqrt(d(q, q)); return [q[0] / l, q[1] / l, q[2] / l]; };
  // round each corner of the icosahedron, a pentagon; between the pentagons, the hexagons' seams
  var pent = V.map(function (v, i) { var ref = V[nb[i][0]], u = [ref[0] - v[0] * d(ref, v), ref[1] - v[1] * d(ref, v), ref[2] - v[2] * d(ref, v)], w = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]]; return {v: v, p: nb[i].slice().sort(function (a, b) { return Math.atan2(d(V[a], w), d(V[a], u)) - Math.atan2(d(V[b], w), d(V[b], u)); }).map(function (k) { return at(v, V[k], 1 / 3); })}; }), seam = [];
  for (i = 0; i < 12; i++) nb[i].forEach(function (j) { if (j > i) seam.push([at(V[i], V[j], 1 / 3), at(V[i], V[j], 2 / 3)]); }); soccer_ICO = {pent: pent, seam: seam, at: at}; return soccer_ICO; }
function soccer_rot(ax, ay, az) { var a = Math.cos(ax), b = Math.sin(ax), c = Math.cos(ay), d = Math.sin(ay), e = Math.cos(az), f = Math.sin(az); return [c * e, b * d * e - a * f, a * d * e + b * f, c * f, b * d * f + a * e, a * d * f - b * e, -d, b * c, a * c]; }
function soccer_ball(p, x, y, r, R, C, big) { var I = soccer_ico(), T = function (v) { return [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]]; }, n = big ? 5 : 2, o = [], o2 = [], sm = [];
  p.save(); p.at(x, y, r); p.f(soccer_E(0, 0, 1), C.ball);
  I.seam.forEach(function (s) { var pen = 0; for (var i = 0; i <= n; i++) { var q = T(I.at(s[0], s[1], i / n)); if (q[2] < 0.02) { pen = 0; continue; } sm.push(pen ? 1 : 0, q[0], q[1]); pen = 1; } }); p.s(sm, big ? C.ballSeam : C.ballSeam, big ? 0.028 : 0.06);
  I.pent.forEach(function (f) { if (T(f.v)[2] < -0.36) return; var pts = [], inn = []; for (var i = 0; i < 5; i++) for (var j = 0; j < n; j++) { var v = I.at(f.p[i], f.p[(i + 1) % 5], j / n), q = T(v); if (q[2] < 0) { var l = Math.sqrt(q[0] * q[0] + q[1] * q[1]) || 1; q = [q[0] / l, q[1] / l, 0]; } pts.push([q[0], q[1]]); if (big) { var z = T(I.at(v, f.v, 0.2)); if (z[2] > 0) inn.push([z[0], z[1]]); } }
    o = o.concat(soccer_G(pts)); if (big && inn.length > 9) o2 = o2.concat(soccer_G(inn)); });
  p.f(o, C.ballInk); if (big) p.f(o2, C.ballInkLt);
  // shade cut out of the lower left, and dried mud along the bottom of the big one
  if (big) { p.f(soccer_M([[-0.62, 0.72], [-0.5, 0.56, 1], [-0.28, 0.66], [-0.16, 0.58, 1], [0.02, 0.74], [0.24, 0.68, 1], [0.34, 0.84], [0.42, 0.9], [0.1, 0.98], [-0.3, 0.94]], 0.14).concat(soccer_M([[-0.72, 0.36], [-0.62, 0.3], [-0.6, 0.42], [-0.7, 0.46]]), soccer_M([[0.42, 0.56], [0.5, 0.53], [0.52, 0.62]]), soccer_M([[-0.34, 0.44], [-0.26, 0.42], [-0.28, 0.5]])), C.ballMud); }
  p.f([0, 0.12, -0.992, 2, -0.5, -1.06, -1.07, -0.58, -0.998, 0.06, 2, -0.95, 0.72, -0.3, 1.13, 0.36, 0.933, 2, -0.1, 0.8, -0.52, 0.42, -0.6, -0.02, 2, -0.66, -0.5, -0.34, -0.86, 0.12, -0.992, 3], C.ballSh);
  if (big) p.f(soccer_M([[0.3, -0.78], [0.56, -0.66], [0.74, -0.4], [0.66, -0.42], [0.48, -0.6]], 0.17), C.glint); p.back(); }

// ---------- the far corner: tea hut, scoreboard, corner flag, lamps ----------
function soccer_hut(p, G, C, dk) { var X = -26.4, z0 = 0.4, z1 = 5.2, u = 0.04, i, o; p.save();
  // its end, in shade, then the front with the hatch
  p.map(G.end(X, z0, u)); p.f(soccer_G([[0, 0], [0, -66], [-40, -84], [-82, -62], [-82, 0]]), C.blueDk); p.f(soccer_G([[-50, 0], [-50, -48], [-28, -48], [-28, 0]]), C.ink); o = []; for (i = 12; i < 82; i += 14) o.push(0, -i, -2, 1, -i, -60); p.s(o, C.ink, 0.8);
  // spare corner flags leaning on it
  p.s(soccer_L([[-66, 0], [-58, -46]]).concat(soccer_L([[-72, 0], [-61, -47]])), C.creamSh, 2.2); p.f(soccer_G([[-58, -46], [-60, -36], [-74, -44]]), C.mustard);
  p.map(G.side(X, z0, u)); p.f(soccer_R(0, -66, 120, 66), C.blue); o = []; for (i = 12; i < 120; i += 12) o.push(0, i, -64, 1, i + 0.8, -1); p.s(o, C.blueDk, 0.9);
  p.f(soccer_R(26, -50, 62, 26), dk ? C.mustard : C.ink); p.f(soccer_R(30, -40, 10, 16).concat(soccer_E(35, -41, 5, 3)), C.creamSh); p.s(soccer_L([[46, -36], [84, -36]]), C.wood1, 1.8); p.f(soccer_R(50, -41, 5, 5).concat(soccer_R(58, -41, 5, 5), soccer_R(70, -42, 8, 6)), C.cream);
  p.f(soccer_M([[62, -24], [60, -40], [67, -45], [74, -40], [72, -24]]), C.red); p.f(soccer_E(67, -45, 5.2, 5.6), soccer_n('#D8CDB2', dk, 0.2)); p.f(soccer_E(65.4, -45.4, 0.8).concat(soccer_E(69, -45.4, 0.8)), C.ink); p.f(soccer_M([[61.6, -47], [67, -53], [72.4, -47], [67, -48.4]]), C.cream);
  p.f(soccer_G([[22, -24], [92, -24], [92, -20], [22, -20]]), C.cream); p.f(soccer_G([[24, -50], [90, -50], [94, -61], [20, -60]]), C.creamSh);
  // the board says what it says
  p.f(soccer_G([[93, -52], [117, -53], [118, -30], [94, -30]]), C.ink); p.s(soccer_L([[97, -47], [103, -47.4]]).concat(soccer_L([[100, -47], [100, -40]]), soccer_L([[108, -47], [104.6, -47], [104.8, -40], [108.4, -40]]), soccer_L([[105, -43.6], [107.6, -43.6]]), soccer_L([[109.6, -40], [112, -47.4], [114.6, -40]]), soccer_L([[98, -35], [112, -35.4]])), C.cream, 1.3);
  // a tin roof with a stovepipe
  p.map(function (x, y) { return G.P(X + 0.5 - (-66 - y) * u * 2.2, -y * u, z0 + x * u); }); p.f(soccer_G([[-6, -64], [126, -65], [124, -85], [-4, -84]]), C.steel); o = []; for (i = 2; i < 124; i += 9) o.push(0, i, -65, 1, i, -84); p.s(o, C.steelSh, 1.2); p.f(soccer_G([[74, -65], [92, -65], [91, -84], [74, -84]]), C.brick);
  p.map(G.side(X - 1.2, z0, u)); p.f(soccer_G([[14, -76], [14, -98], [20, -98], [20, -76]]), C.ink); p.f(soccer_G([[11, -98], [23, -98], [17, -104]]), C.steelSh); p.back(); }
// digits as a sign painter would do them, 4 by 7
var soccer_DIG = {0: [[2, 0], [0.3, 1.4], [0.2, 5.4], [2, 7], [3.8, 5.4], [3.7, 1.4], [2, 0]], 1: [[0.8, 1.3], [2.3, 0], [2.2, 7]], 2: [[0.3, 1.5], [2, 0], [3.7, 1.5], [3.2, 3.4], [0.2, 7], [3.9, 6.9]], 3: [[0.4, 0.8], [2.2, 0], [3.6, 1.6], [2, 3.2], [3.8, 4.9], [2.2, 7], [0.3, 6]], 4: [[2.6, 0], [0.2, 4.9], [3.9, 4.8], [2.9, 4.8], [2.9, 2.6], [2.9, 7]], 5: [[3.6, 0.1], [0.7, 0], [0.5, 3], [2.4, 2.7], [3.8, 4.8], [2.3, 7], [0.3, 6.2]], 6: [[3.3, 0.2], [1.2, 1.8], [0.2, 4.9], [2, 7], [3.8, 5], [2.2, 3.2], [0.4, 4.6]], 7: [[0.2, 0.1], [3.8, 0], [1.5, 7]], 8: [[2, 3.2], [0.5, 1.6], [2, 0], [3.5, 1.6], [2, 3.2], [0.2, 5.2], [2, 7], [3.8, 5.2], [2, 3.2]], 9: [[3.6, 2.4], [1.8, 3.8], [0.3, 1.9], [2, 0], [3.7, 1.8], [3.2, 5], [1.2, 7]]};
function soccer_tile(p, x, y, n, C, sy) { p.save(); p.at(x, y, 1, sy == null ? 1 : sy); p.f(soccer_G([[-11, 0], [11, 0.6], [10.6, 26], [-11, 26]]), C.cream); p.f(soccer_G([[-11, 0], [11, 0.6], [11, 3], [-11, 2.6]]), C.creamSh); p.save(); p.at(-5, 5.5, 2.4, 2.4); p.s(soccer_L(soccer_DIG[n]), C.ink, 1.1); p.back(); p.back(); }
var soccer_SB = {X: -26.2, z: 6.9, u: 0.04};
function soccer_board(p, G, C, dk) { var B = soccer_SB; p.save(); p.map(G.side(B.X, B.z, B.u));
  p.f(soccer_R(14, -60, 7, 60).concat(soccer_R(94, -60, 7, 60)), C.wood1); p.f(soccer_R(14, -60, 2.5, 60).concat(soccer_R(94, -60, 2.5, 60)), C.trunk); p.s(soccer_L([[19, -4], [96, -40]]), C.trunk, 3);
  p.f(soccer_G([[0, -44], [0, -118], [116, -118], [116, -44]]), C.deep); p.f(soccer_G([[-7, -116], [6, -131], [112, -132], [123, -117]]), C.red); p.s(soccer_L([[-7, -116], [123, -117]]), C.redDk, 2.4); p.s(soccer_L([[4, -82], [112, -82]]), C.creamSh, 1.2);
  // home: the fox; away: the fish. Each picture on its own square of ply, one hanging from a single nail
  p.f(soccer_G([[9, -113], [40, -113], [40, -86], [9, -87]]), C.cream); p.f(soccer_M([[14, -110, 1], [20, -106], [29, -106], [35, -111, 1], [36, -101], [31, -95], [24.5, -89, 1], [18, -95], [13, -101]], 0.15), C.red); p.f(soccer_G([[17.6, -96], [24.5, -98], [31.4, -96], [24.5, -89.4]]), C.cream); p.f(soccer_E(20.6, -101, 1.3).concat(soccer_E(28.4, -101, 1.3), soccer_E(24.5, -91, 1.7)), C.ink);
  p.save(); p.at(12, -77, 1, 1, 0.12); p.f(soccer_G([[-2, 0], [29, 0], [29, 26], [-2, 26]]), C.cream); p.f(soccer_M([[1, 13, 1], [8, 7], [16, 8], [21, 13, 1], [27, 8, 1], [25, 13], [27, 19, 1], [21, 14, 1], [15, 19], [7, 18]], 0.16), C.blueDk); p.f(soccer_E(6.4, 12, 1.2), C.cream); p.back(); p.back(); }
function soccer_tiles(p, G, C, home, sy) { var B = soccer_SB; p.save(); p.map(G.side(B.X, B.z, B.u)); soccer_tile(p, 58, -113, home, C, sy); soccer_tile(p, 58, -77, 1, C); p.f(soccer_G([[78, -113], [106, -113], [106, -88], [78, -88]]).concat(soccer_G([[78, -76], [106, -76], [106, -51], [78, -51]])), C.ink); p.back(); }
// a lamp pole: timber, with a bracket of four round lamps, one of them out
function soccer_pole(p, G, C, q, n) { var u = 0.05, i; p.save(); p.map(G.side(q[0], q[1], u)); var h = -q[2] / u; p.f(soccer_G([[-4.6, 0], [-3, h], [3, h], [4.6, 0]]), C.wood1); p.f(soccer_G([[-4.6, 0], [-3, h], [-0.6, h], [-1, 0]]), C.trunk); var o = []; for (i = -30; i > h + 20; i -= 11) o.push(0, i % 2 ? -7 : -4, i, 1, i % 2 ? 4 : 7, i); p.s(o, C.trunk, 1.4);
  p.f(soccer_G([[-34, h + 13], [34, h + 11], [34, h + 16], [-34, h + 18]]).concat(soccer_G([[-34, h - 7], [34, h - 9], [34, h - 4], [-34, h - 2]])), C.steelSh);
  soccer_lamps().forEach(function (l, k) { p.f(soccer_E(l[0], h + l[1], 8.4, 8.8), C.steel); p.f(soccer_E(l[0], h + l[1] + 0.6, 6.4, 6.8), k === 2 && n ? C.lampOff : C.lamp); }); p.back(); }
function soccer_lamps() { return [[-25, 15], [22, 13], [-24, -5], [24, -7]]; }
function soccer_flag(p, G, C, t) { var F = soccer_F, q = G.P(-F.hw, 0, 0), k = G.k(-F.hw, 0) * 0.02; p.save(); p.at(q[0], q[1], k, k, 0.085); p.s(soccer_L([[0, 0], [0, -84]]), C.cream, 3.4); p.s(soccer_L([[0, -14], [0, -26]]).concat(soccer_L([[0, -42], [0, -54]])), C.red, 3.4); var a = [], b = [], i; for (i = 0; i <= 6; i++) { var w = Math.sin(i * 0.95 - t * 5) * i * 0.75; a.push([i * 5.6, -83 + w + i * 0.5]); b.unshift([i * 5.6 - (i === 6 ? 2 : 0), -59 + w * 1.15 + i * 0.2]); } p.f(soccer_M([[a[0][0], a[0][1], 1]].concat(a.slice(1, 6), [[a[6][0], a[6][1], 1], [b[0][0], b[0][1], 1]], b.slice(1, 6), [[b[6][0], b[6][1], 1]])), C.red); p.f(soccer_M([[a[2][0], a[2][1], 1], [a[3][0], a[3][1]], [a[4][0], a[4][1], 1], [b[2][0], b[2][1], 1], [b[3][0], b[3][1]], [b[4][0], b[4][1], 1]]), C.redDk); p.back(); }
function soccer_flagShade(G) { return soccer_shade(G, -soccer_F.hw, 0, [[-0.05, 0], [0.05, 0], [0.12, 1.1], [0.55, 1.2], [0.6, 1.6], [0, 1.6]]); }

// bunting from the lamp pole to the gable and on to the other pole: flags cut from whatever cloth there was, one gone, one flipped over the string
function soccer_bunting(p, G, C, t) { var F = soccer_F, a = G.P(-31, 10.2, 10.5), T = soccer_ST, b = G.P(F.st + 0.7, -(T.gy - 6) * F.u, F.sz0 + (T.gx + 2) * F.u), c = G.P(-31, 10.4, 47.5), s = G.S * (G.ph ? 0.62 : 1), cols = [C.red, C.cream, C.blue, C.mustard, C.cream, C.red, C.deep], r = soccer_rnd(5), i;
  [[a, b, 11, 30, 1], [b, c, 9, 15, 0.72]].forEach(function (q, j) { var A = q[0], B = q[1], at = function (u) { return [lerp(A[0], B[0], u), lerp(A[1], B[1], u) + Math.sin(u * Math.PI) * (q[3] + Math.sin(t * 0.9 + j) * 1.6) * s]; }, l = [], u; for (i = 0; i <= 10; i++) l.push(at(i / 10)); p.s(soccer_W(l), C.string, 1.1 * s);
    for (i = 0, u = 0.05 + r() * 0.03; i < q[2]; i++) { var w = (11 + r() * 6) * s * q[4], h = (15 + r() * 6) * s * q[4], z = at(u), e = at(u + 0.012), an = Math.atan2(e[1] - z[1], e[0] - z[0]), sw = Math.sin(t * 2.6 + i * 1.9 + j) * 0.16 + 0.1; u += (0.066 + r() * 0.026) * (j ? 1.12 : 1.1); if (i === (j ? 3 : 7)) continue; p.save(); p.at(z[0], z[1], 1, 1, an); if (!j && i === 4) p.at(0, 0, 1, -0.6); var dx = sw * h, sq = i % 4 === 2; p.f(sq ? soccer_G([[-w / 2, 0], [w / 2, 0], [w / 2 + dx, h * 0.8], [dx, h * 0.58], [-w / 2 + dx, h * 0.86]]) : soccer_G([[-w / 2, 0], [w / 2, 0], [dx, h]]), cols[(i * 3 + j) % 7]); p.back(); } }); }
// the groundsman's line marker, left where he ran out of paint
function soccer_marker(p, G, C) { var X = -5.6, Z = -3.2, q = G.P(X, 0, Z), k = G.k(X, Z) * 0.01; if (G.ph) { q = [G.W * 0.27, G.H - 172 * G.S]; k = 0.86 * G.S; }
  p.f(soccer_G([[q[0] - 96 * k, q[1] + 2 * k], [q[0] - 20 * k, q[1] - 4 * k], [q[0] + 34 * k, q[1] + 2 * k], [q[0] - 10 * k, q[1] + 8 * k]]), C.shade); p.save(); p.at(q[0], q[1], k); p.s(soccer_L([[-18, -30], [-62, -96], [-74, -96]]).concat(soccer_L([[-12, -30], [-55, -94]])), C.steelSh, 4); p.s(soccer_L([[-74, -96], [-66, -96]]), C.ink, 6); p.f(soccer_G([[-24, -46], [22, -48], [19, -16], [-20, -15]]), C.red); p.f(soccer_G([[-24, -46], [-8, -46.6], [-7, -15], [-20, -15]]), C.redDk); p.f(soccer_M([[-24, -46, 1], [-20, -51], [18, -53], [22, -48, 1]], 0.12), C.line); p.s(soccer_L([[-14, -44], [-13, -31]]).concat(soccer_L([[6, -46], [6.4, -37]]), soccer_L([[12, -47], [12, -24]])), C.line, 3.4);
  [[-19, -9], [17, -10]].forEach(function (w) { p.f(soccer_E(w[0], w[1], 10), C.ink); p.f(soccer_E(w[0], w[1], 5.4), C.steel); p.f(soccer_E(w[0], w[1], 1.8), C.ink); }); p.f(soccer_M([[24, 2], [34, -2], [52, 0], [60, 4, 1], [44, 6], [30, 6]], 0.17), C.line); p.back(); }
// by night the lamps reach so far and no further: the light has an edge you could walk along
function soccer_pool(p, G) { var o = soccer_G(G.ground(soccer_ring(-6, 12, 20, 0, 6.2, 40).map(function (q, i) { return [q[0] * 1.05 + (i % 3 - 1) * 0.16, q[1] * 1.1 - 1]; }))), h = [0, -60, G.hz, 1, -60, G.H + 60, 1, G.W + 60, G.H + 60, 1, G.W + 60, G.hz, 3]; p.f(h.concat(o), 'rgba(7,24,30,0.46)'); }
function soccer_farGoal(p, G, C) { var l = soccer_F.len, a = G.P(-3.66, 0, l), b = G.P(-3.66, 2.44, l), c = G.P(3.66, 2.44, l), d = G.P(3.66, 0, l); if (a[0] < G.W + 40) p.s(soccer_L([a, b, c, d]), C.post, 2 * G.S); }

// two flat beams from the pole by the hut, going down behind the stand
function soccer_beams(p, G, C) { var u = 0.05, q = G.poles[0], at = function (x, y) { return G.P(q[0], q[2] - y * u, q[1] + x * u); }, W = G.W, S = G.S; [[at(24, -7), 0.62, 0.86], [at(22, 13), 0.44, 0.6]].forEach(function (l) { var a = l[0]; p.f(soccer_G([[a[0] - 2 * S, a[1] + 8 * S], [a[0] + 5 * S, a[1] - 7 * S], [a[0] + (W - a[0]) * l[2], G.hz], [a[0] + (W - a[0]) * l[1] * 0.62, G.hz]]), C.beam); }); }

// ---------- the bank we're standing on ----------
function soccer_bankEdge(G) { var o = [], x, W = G.W; for (x = -60; x <= W + 60; x += 40) o.push([x, G.bank(x)]); return o; }
function soccer_blades(p, x, y, s, n, r, c, lean) { var o = []; for (var i = 0; i < n; i++) { var bx = x + (i - n / 2) * (2.2 + r() * 1.8) * s, h = (9 + r() * 17) * s * (i % 4 === 1 ? 1.35 : 1), l = ((r() - 0.5) * 12 + (lean || 0)) * s, w = (1.4 + r() * 1.3) * s; o.push(0, bx - w, y + 5 * s, 2, bx - w * 0.6, y - h * 0.4, bx + l * 0.4, y - h * 0.8, bx + l, y - h, 2, bx + l * 0.5 + w, y - h * 0.6, bx + w, y - h * 0.3, bx + w, y + 5 * s, 3); } p.f(o, c); }
function soccer_bankBack(p, G, C) { var W = G.W, H = G.H, S = G.S, r = soccer_rnd(77), e = soccer_bankEdge(G), i, x; p.f(soccer_curve(e, false).concat([1, W + 60, H + 60, 1, -60, H + 60, 3]), C.bank);
  // a trodden top edge catching the light, broken where the grass is long
  var b = e.map(function (q, i) { return [q[0], q[1] + (3 + (i * 7 % 5)) * S]; }).reverse(); p.f(soccer_curve(e, false).concat(soccer_curve(b, false).map(function (v, i) { return i ? v : 1; }), [3]), C.bankLt);
  var at = G.ph ? [0.03, 0.12, 0.2, 0.37, 0.44, 0.52, 0.93, 0.99] : [0.01, 0.035, 0.09, 0.105, 0.17, 0.265, 0.285, 0.41, 0.52, 0.535, 0.62, 0.71, 0.95, 0.985]; at.forEach(function (f, i) { x = f * W; soccer_blades(p, x, G.bank(x) + 3 * S, S * (i % 3 === 0 ? 1.25 : 0.85), 6 + (i * 5) % 8, r, i % 2 ? C.bank : C.bankLt, 3); }); }
function soccer_bankFront(p, G, C, dk) { var W = G.W, H = G.H, S = G.S, r = soccer_rnd(99), B = G.ball; soccer_blades(p, B[0] - B[2] * 0.52, B[1] + 3 * S, S * 1.1, 9, r, C.bankLt, -4); soccer_blades(p, B[0] + B[2] * 0.3, B[1] + 6 * S, S * 1.2, 12, r, C.deep, 3); soccer_blades(p, B[0] - B[2] * 0.12, B[1] + 7 * S, S * 0.8, 8, r, C.bank, 1);
  // long grass at the bottom edge, thick on one side, and three dandelions
  (G.ph ? [[0.02, 1.7, 14], [0.13, 1.3, 9], [0.3, 1, 6], [0.98, 1.5, 9]] : [[0.012, 2.3, 16], [0.06, 1.9, 13], [0.115, 1.5, 9], [0.23, 1.1, 7], [0.5, 1.2, 8], [0.985, 1.9, 11]]).forEach(function (q) { soccer_blades(p, q[0] * W, H + 4, q[1] * S, q[2], r, C.deep, 4); });
  (G.ph ? [[0.2, 34, 1], [0.27, 22, 0.8]] : [[0.155, 44, 1.15], [0.185, 27, 0.95], [0.47, 30, 0.9]]).forEach(function (q) { var x = q[0] * W, y = H - q[1] * S, s = q[2] * S; p.s(soccer_W([[x + 5 * s, H + 6], [x + 3 * s, y + 14 * s], [x, y]]), C.bankLt, 2 * s); p.f(soccer_M([[-8, 1, 1], [-7, -4], [-3, -5, 1], [0, -8], [3, -5, 1], [7, -5], [8, 0, 1], [4, 3], [-4, 3]].map(function (v) { return [x + v[0] * s, y + v[1] * s, v[2]]; }), 0.14), C.mustard); }); }

// ---------- the scene ----------
// where everyone is in the still picture (the engine starts from the same place)
function soccer_team(G) { var P = soccer_POSE, ph = G.ph; return [
  {kind: 'rabbit', kit: 'home', X: ph ? -13.4 : -5.6, Z: ph ? 25 : 26, q: P.ready, yaw: -0.5}, {kind: 'badger', kit: 'away', X: ph ? -19 : -1.8, Z: ph ? 13.5 : 23.4, q: soccer_run(0.1), yaw: -0.7, flip: ph ? 0 : 1},
  {kind: 'fox', kit: 'home', X: ph ? -6 : -3.4, Z: 13.4, q: P.trap, yaw: 0.7}, {kind: 'bear', kit: 'away', X: ph ? -11.5 : -3.2, Z: ph ? 8 : 8.2, q: P.ready, yaw: 0.9}, {kind: 'dog', kit: 'home', X: -15.2, Z: 9.8, q: soccer_run(0.62), yaw: 0.9},
  {kind: 'frog', kit: 'keeper', X: ph ? 0.5 : 0.2, Z: 0.7, q: P.save, yaw: 0.8, back: 1}]; }
// everything that stands between the crowd and the grass
function soccer_band(p, G, C, dk) { soccer_standEnd(p, G, C); soccer_standFront(p, G, C, dk); soccer_sheet(p, G, C); soccer_hut(p, G, C, dk); soccer_board(p, G, C, dk); soccer_rail(p, G, C); }
function soccer_goal(p, G, C, N, push) { soccer_goalFrame(p, G, C); soccer_net(p, G, C, N, push); soccer_goalBars(p, G, C); soccer_weights(p, G, C); }
SCENES.soccer = function (W, H, dk, rnd) {
  var G = soccer_geo(W, H), C = soccer_C[dk ? 'D' : 'L'], still = !ANIM, bg = soccer_pen(), mid = soccer_pen(), near = soccer_pen(), z = G.hz / H, o;
  var sky = 'linear-gradient(180deg,' + C.sky0 + ' 0%,' + C.sky1 + ' ' + Math.round(z * 62) + '%,' + C.sky2 + ' ' + Math.round(z * 100) + '%)';
  if (still) soccer_clouds(G).forEach(function (c) { soccer_cloud(bg, c[0], c[1], c[2], c[3], C); });
  soccer_hills(bg, G, C); soccer_street(bg, G, C);
  // trees over the hedge: one by the hut, a gap, then a clump that hides the end of the street
  if (dk) soccer_beams(bg, G, C);
  var tr = function (k, X, Z, s, flip) { var q = G.P(X, 0, Z); soccer_tree(bg, k, q[0], q[1], s * G.k(X, Z) * 0.095, C, flip); };
  tr(0, -40, 90, 1.25); tr(2, -40, 48, 1.05); tr(1, -36, 71, 1.3); tr(0, -36, 56, 1.0, 1); tr(2, -34, 63, 0.72, 1); tr(1, -37, 6.6, 0.95, 1); tr(0, -36, -3.4, 0.95);
  G.poles.forEach(function (q, i) { soccer_pole(bg, G, C, q, i === 0); });
  soccer_turf(mid, G, C, dk); soccer_hedge(mid, G, C); soccer_mud(mid, G, C); soccer_lines(mid, G, C); soccer_farGoal(mid, G, C); if (dk) soccer_pool(mid, G);
  var team = soccer_team(G); o = soccer_goalShade(G).concat(soccer_flagShade(G)); if (still) team.forEach(function (a) { o = o.concat(soccer_figShade(G, a)); }); mid.f(o, C.shade);
  soccer_marker(mid, G, C); soccer_standBack(mid, G, C, dk);
  if (still) { // the crowd: each kind drawn once, then seated
    var id = 'socf' + (dk ? 'd' : 'l') + (G.ph ? 'p' : ''), used = {}, seats = soccer_seats(G), d = ''; seats.forEach(function (f) { f.id = f.k + (f.a ? 'a' : 'h'); used[f.id] = f; }); for (var u in used) { var fp = soccer_pen(); soccer_fan(fp, used[u].k, 0, C, dk, used[u].a ? [C.blueDk, C.cream] : null, used[u].k % 5 ? 0 : 1); d += '<g id="' + id + u + '">' + fp.svg() + '</g>'; }
    mid.raw('<defs>' + d + '</defs>' + seats.map(function (f) { return '<use href="#' + id + f.id + '" transform="translate(' + n1(f.x) + ' ' + n1(f.y) + ') scale(' + Math.round(f.s * f.f * 1000) / 1000 + ' ' + Math.round(f.s * 1000) / 1000 + ')"/>'; }).join(''));
    soccer_band(mid, G, C, dk); soccer_bunting(mid, G, C, 0); soccer_flag(mid, G, C, 0); soccer_tiles(mid, G, C, 1); soccer_clock(mid, G, C, 3.52);
    team.slice().sort(function (a, b) { return G.V(b.X, b.Z)[1] - G.V(a.X, a.Z)[1]; }).forEach(function (a) { soccer_put(mid, G, a, C, dk); });
    var fx = team[2], q = G.P(fx.X, 0, fx.Z), k = G.k(fx.X, fx.Z); soccer_ball(mid, q[0] + 0.42 * k, q[1] - 0.36 * k, k * 0.13, soccer_rot(0.5, 0.4, 0.2), C); soccer_goal(mid, G, C, soccer_netLines()); }
  soccer_bankBack(near, G, C); var B = G.ball; near.f(soccer_M([[B[0] + B[2] * 0.3, B[1] + 2 * G.S, 1], [B[0] - B[2] * 0.6, B[1] - B[2] * 0.12], [B[0] - B[2] * 1.9, B[1] - B[2] * 0.1], [B[0] - B[2] * 2.6, B[1] + B[2] * 0.02, 1], [B[0] - B[2] * 1.5, B[1] + B[2] * 0.16], [B[0] - B[2] * 0.4, B[1] + B[2] * 0.14]], 0.17), C.deep);
  soccer_ball(near, B[0], B[1] - B[2] * 0.94, B[2], soccer_BIGR, C, 1); if (still) soccer_robin(near, B[0] - B[2] * 0.2, B[1] - B[2] * 1.91, B[2] / 84, {}, C, dk);
  soccer_bankFront(near, G, C, dk);
  if (ANIM) { ANIM.W = W; ANIM.H = H; }
  return {sky: sky, far: soccer_layer(bg), mid: soccer_layer(mid), near: soccer_layer(near)};
};
var soccer_BIGR = soccer_rot(-0.42, 0.34, 0.16);
// the hands of the clock on the gable, at so many hours
function soccer_clock(p, G, C, h) { var T = soccer_ST, F = soccer_F, x = T.gx + 1, y = T.eave - 36, a = h * Math.PI / 6, m = (h % 1) * Math.PI * 2; p.save(); p.map(G.side(F.st + 0.72, F.sz0, F.u)); p.s(soccer_L([[x, y], [x + Math.sin(a) * 10.5, y - Math.cos(a) * 10.5]]), C.ink, 3); p.s(soccer_L([[x, y], [x + Math.sin(m) * 16, y - Math.cos(m) * 16]]), C.ink, 2); p.f(soccer_E(x, y, 2.4), C.red); p.back(); }
// end of scenes, batch soccer
