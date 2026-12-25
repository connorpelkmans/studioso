// -- batch beehive
// ---------- drawing helpers. A picture is a list of [path, fill] or [path, stroke, width], painted in order (every filled shape winds
// the same way, so shapes in one fill add up). Everything is drawn in the scene's own units (G.u of them to a pixel) ----------
function beehive_area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }
function beehive_pg(p) { return poly(beehive_area(p) < 0 ? p.slice().reverse() : p); }
function beehive_e(x, y, rx, ry) { return rx <= 0 || ry <= 0 ? '' : 'M' + PT(x - rx, y) + 'a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(2 * rx) + ' 0a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(-2 * rx) + ' 0Z'; }
function beehive_c(x, y, r) { return beehive_e(x, y, r, r); }
function beehive_r(x, y, w, h) { return w <= 0 || h <= 0 ? '' : 'M' + PT(x, y) + 'h' + n1(w) + 'v' + n1(h) + 'h' + n1(-w) + 'Z'; }
function beehive_rr(x, y, w, h, r) { return rrect(x, y, w, h, r); }
// a window or door shape: straight sides and a round top, its foot at y
function beehive_arch(x, y, w, h) { var r = w / 2; return 'M' + PT(x - r, y) + 'v' + n1(-(h - r)) + 'a' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' + n1(w) + ' 0v' + n1(h - r) + 'Z'; }
// a smooth closed or open curve through points
function beehive_sm(p, open) { var n = p.length, o = 'M' + PT(p[0][0], p[0][1]), i, g = function (k) { return open ? p[Math.max(0, Math.min(n - 1, k))] : p[(k + n) % n]; };
  for (i = 0; i < (open ? n - 1 : n); i++) { var a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    o += (i ? 'S' : 'C' + PT(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6) + ' ') + PT(c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6) + ' ' + PT(c[0], c[1]); }
  return o + (open ? '' : 'Z'); }
// path text in its shortest form: every step relative, in whole thirds of a unit, so a picture this full stays light
var beehive_K = 3;
function beehive_rel(s) { var K = beehive_K, tk = s.match(/[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?/g) || [], o = '', i = 0, c = '', last = '', x = 0, y = 0, mx = 0, my = 0, N = {M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7}, put = function (cmd, v) { var a = cmd === last && cmd !== 'm' ? '' : cmd, j; for (j = 0; j < v.length; j++) { var q = String(v[j]); a += (j || !a) && q.charAt(0) !== '-' ? ' ' + q : q; } o += a; last = cmd; };
  while (i < tk.length) { if (/[A-Za-z]/.test(tk[i])) c = tk[i++]; var u = c.toUpperCase(), ab = c === u, n = N[u], v = [], j; if (u === 'Z') { o += 'z'; last = 'z'; x = mx; y = my; continue; }
    for (j = 0; j < n; j++) v.push(+tk[i++]); var R = function (q, b) { return Math.round(q * K) - (ab ? b : 0); };
    if (u === 'H') { j = R(v[0], x); x += j; put('h', [j]); continue; } if (u === 'V') { j = R(v[0], y); y += j; put('v', [j]); continue; }
    if (u === 'A') { var ax = R(v[5], x), ay = R(v[6], y); put('a', [Math.round(v[0] * K), Math.round(v[1] * K), v[2], v[3], v[4], ax, ay]); x += ax; y += ay; continue; }
    var w = []; for (j = 0; j < n; j += 2) w.push(R(v[j], x), R(v[j + 1], y)); x += w[n - 2]; y += w[n - 1]; if (u === 'M') { mx = x; my = y; put(o ? 'm' : 'M', w); c = ab ? 'L' : 'l'; } else put(u.toLowerCase(), w); }
  return o; }
function beehive_svg(list) { var o = '', d = '', c = null, raw = '', z = beehive_rel, fl = function () { if (raw) o += '<g transform="scale(' + beehive_K + ')">' + raw + '</g>'; raw = ''; }, end = function () { if (d) o += '<path d="' + z(d) + '" fill="' + c + '"/>'; d = ''; };
  list.forEach(function (it) { if (typeof it === 'string') { end(); raw += it; return; } if (!it[0]) return; fl();
    if (it[2]) { end(); o += '<path d="' + z(it[0]) + '" fill="none" stroke="' + it[1] + '" stroke-width="' + n1(it[2] * beehive_K) + '"/>'; return; }
    if (it[1] !== c) end(); c = it[1]; d += it[0]; });
  end(); fl(); return o; }
function beehive_at(list, x, y, sx, sy, rot) { var f = function (v) { return Math.round(v * 10000 / beehive_K) / 10000; }; return '<g transform="translate(' + PT(x, y) + ')' + (rot ? ' rotate(' + n1(rot) + ')' : '') + ' scale(' + f(sx) + ' ' + f(sy || Math.abs(sx)) + ')">' + beehive_svg(list) + '</g>'; }
function beehive_h(n) { var x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
// a pen with the canvas's own method names that writes path text: the still picture and the engine draw a moving shape with one function
function beehive_pen() { var o = '', q = {moveTo: function (x, y) { o += 'M' + PT(x, y); }, lineTo: function (x, y) { o += 'L' + PT(x, y); }, quadraticCurveTo: function (a, b, x, y) { o += 'Q' + PT(a, b) + ' ' + PT(x, y); }, closePath: function () { o += 'Z'; }, ellipse: function (x, y, rx, ry) { o += beehive_e(x, y, rx, ry); }, text: function () { var s = o; o = ''; return s; }}; return q; }
function beehive_o(c, x, y, rx, ry) { if (rx <= 0 || ry <= 0) return; if (!c.text) c.moveTo(x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
// the part of a convex shape p that lies inside the convex shape c
function beehive_clip(p, c) { var i, j, o = p, s = beehive_area(c) > 0 ? 1 : -1; for (i = 0; i < c.length && o.length; i++) { var a = c[i], b = c[(i + 1) % c.length], n = [], D = function (q) { return s * ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])); };
    for (j = 0; j < o.length; j++) { var q = o[j], r = o[(j + 1) % o.length], x = D(q), y = D(r); if (x >= 0) n.push(q); if (x * y < 0) n.push([lerp(q[0], r[0], x / (x - y)), lerp(q[1], r[1], x / (x - y))]); } o = n; } return o; }
function beehive_below(p, y) { return beehive_clip(p, [[-9999, y], [9999, y], [9999, 9999], [-9999, 9999]]); }
function beehive_above(p, y) { return beehive_clip(p, [[-9999, -9999], [9999, -9999], [9999, y], [-9999, y]]); }
// a polygon with its corners worn round, each a little differently (seed); rev winds it the other way, to cut a hole
function beehive_rnd(p, q, rev, seed) { var n = p.length, o = '', i, a = beehive_area(p) < 0 ? p.slice().reverse() : p; if (rev) a = a.slice().reverse(); for (i = 0; i < n; i++) { var b = a[i], z = a[(i + n - 1) % n], c = a[(i + 1) % n], f = q * (0.5 + beehive_h((seed || 0) + i * 3.7)), g = q * (0.5 + beehive_h((seed || 0) + i * 5.1 + 2)); o += (i ? 'L' : 'M') + PT(lerp(b[0], z[0], f), lerp(b[1], z[1], f)) + 'Q' + PT(b[0], b[1]) + ' ' + PT(lerp(b[0], c[0], g), lerp(b[1], c[1], g)); } return n ? o + 'Z' : ''; }
function beehive_mv(p, x, y) { return p.map(function (q) { return [q[0] + x, q[1] + y]; }); }

// ---------- the inks. Pairs run [by the door, far from it] ----------
var beehive_C = {
  L: {wall: '#6E4726', wallB: '#5B391E', wallC: '#825732', grain: '#4C2E17', lip: ['#A9743F', '#C99659', '#7C5029'], res: ['#8E3F22', '#6E2E1A'],
    rim: ['#F6E0A2', '#D9A553'], old: ['#D9AC5C', '#B07A35'], pale: ['#FDF3D4', '#F1DCA4'], hi: ['#FFF7DC', '#F0CC85'], sh: ['#C08A3C', '#8D5722'], walA: ['#D79A3C', '#A86A24'], walB: ['#8E5824', '#6A3F1B'], bot: [['#7F4E22', '#5E3818'], ['#6D421C', '#4F2E14'], ['#5F3918', '#442711']],
    hon: ['#F7B83A', '#D3821B'], honB: ['#DD9524', '#A95F12'], honA: ['#FFE08C', '#EFAE45'], cap: ['#F1D79A', '#DDB169'], capA: ['#FBEBC0', '#EBC98A'], capB: ['#CFA05A', '#A97638'], pol: ['#D98A2B', '#E3B84A', '#BF6A2C', '#8E9A4E'],
    sky: ['#A7CBD3', '#CFE2DC', '#F0EBD0'], sun: '#FFF6D2', cl: ['#FBF6E6', '#D3DDD6'], hill: ['#9DB79C', '#8AA765', '#74944C', '#5B7B3E', '#46643A'], trunk: '#6D4A2A', stem: '#46643A', leaf: '#6B8B45', red: ['#CB4B32', '#A23526'], daisy: ['#FBF3DE', '#DCCFAE'], blue: ['#6F93A6', '#527486'], eye: '#E8A12C',
    shade: 'rgba(66,32,10,0.3)', lite: 'rgba(255,246,214,0.42)', hatch: 'rgba(66,32,10,0.42)',
    bee: ['#EBA62E', '#C67A1C', '#F5D085'], band: '#3B2010', ink: '#3B2010', wing: ['#FBF4E0', '#D8D2BC'], blush: '#D9694A',
    pool: ['#EFA62C', '#D3821B', '#B4650F'], poolA: '#FBCB62', poolB: '#8F4A0C', wood: ['#B07A44', '#8A5A2E', '#66401F', '#D2A067'], wax: ['#F4DFA8', '#DDB86E', '#B58A45', '#FFF5D6'], pot: [['#CB4B32', '#A23526'], ['#E9D9B4', '#C6AF80'], ['#7F9FA8', '#5C7D88'], ['#8E9A4E', '#6C7839']], paper: '#F7ECCF', cloth: ['#CB4B32', '#F7ECCF'],
    rm: {pan: ['#C98B4A', '#A96E35'], lib: ['#8FA06A', '#71834F'], bed: ['#8FAFB4', '#6E9199'], roy: ['#A23526', '#7F261C']}, flo: ['#A8703A', '#86552A'], books: ['#CB4B32', '#7F9FA8', '#E8A12C', '#F1E2BC', '#71834F', '#6E4726'], lamp: '#FFF1C2', larva: ['#FBF1D8', '#DFCDA2']},
  D: {wall: '#33200F', wallB: '#28180B', wallC: '#432B16', grain: '#1D1107', lip: ['#6B5334', '#9A8A62', '#3E2813'], res: ['#5C2A18', '#431D11'],
    rim: ['#9DA28A', '#573919'], old: ['#8A7146', '#4C3118'], pale: ['#C4B68C', '#8B6D3F'], hi: ['#D2D6BC', '#80592C'], sh: ['#5C4A2C', '#38220F'], walA: ['#7A5C30', '#4C2F15'], walB: ['#46301A', '#2C1A0B'], bot: [['#3E2A15', '#28180A'], ['#352311', '#221408'], ['#2D1D0E', '#1C1006']],
    hon: ['#D18A20', '#8A4E12'], honB: ['#A5660F', '#66380C'], honA: ['#EFB64E', '#B36F1E'], cap: ['#8B8A69', '#54371A'], capA: ['#AFB08E', '#684522'], capB: ['#5F5432', '#39230F'], pol: ['#8C5A20', '#97793A', '#76421F', '#5B6436'],
    sky: ['#0F2A33', '#1C414A', '#3A5F60'], sun: '#F1E7C2', cl: ['#476A6C', '#2C5057'], hill: ['#2B5054', '#204248', '#19363D', '#122A31', '#0C2026'], trunk: '#0C2026', stem: '#0A1B20', leaf: '#16333A', red: ['#7E3426', '#5C231B'], daisy: ['#B9BDA6', '#7F8A7E'], blue: ['#3E6070', '#2B4855'], eye: '#8C6424',
    shade: 'rgba(14,7,2,0.42)', lite: 'rgba(206,220,190,0.15)', hatch: 'rgba(14,7,2,0.5)',
    bee: ['#D08F28', '#985A16', '#DDB568'], band: '#24130A', ink: '#1E1008', wing: ['#CFC8A8', '#968E70'], blush: '#A8492F',
    pool: ['#A5660F', '#80490C', '#5C3209'], poolA: '#D79B38', poolB: '#3F2006', wood: ['#74502B', '#553719', '#38230F', '#957047'], wax: ['#A8925E', '#7C6236', '#523B1C', '#C9B884'], pot: [['#8E3A2A', '#66261C'], ['#A89A72', '#786A48'], ['#4B6A70', '#334E55'], ['#5B6436', '#3F4723']], paper: '#D8CBA2', cloth: ['#8E3A2A', '#CFC29A'],
    rm: {pan: ['#6E4822', '#523317'], lib: ['#E0A846', '#A8702A'], bed: ['#33545A', '#243F45'], roy: ['#5C231B', '#431812']}, flo: ['#8A5A2A', '#633D1A'], books: ['#B04A30', '#5C7E84', '#D99A2C', '#E3D3A2', '#6B7240', '#4A2D14'], lamp: '#FFF0BC', larva: ['#C9BE98', '#94875F']}
};

// ---------- where everything stands: G.u pixels to a unit, the doorway's middle at (vx, vy), R its radius. The wall is a honeycomb wound
// round the way in: n cells to a ring, each ring exp(rs) times bigger than the last, so every cell is a true hexagon however near it is ----------
function beehive_geo(W, H) { var ph = H > W, u = ph ? Math.min(W / 390, H / 740) : H / 800, w = W / u, h = H / u, G = {ph: ph, u: u, w: w, h: h, n: 16}; G.dw = Math.PI * 2 / G.n; G.rs = G.dw * Math.sqrt(3) / 2; G.e = G.dw / Math.sqrt(3);
  if (ph) { G.vx = w * 0.56; G.vy = Math.round(h * 0.315); G.R = 120; G.s0 = 0.3; G.k0 = -1; G.py = h - 118; G.pd = 26; }
  else { G.vx = Math.round(Math.max(w * 0.58, w - 540)); G.vy = 322; G.R = 204; G.s0 = -0.118; G.k0 = 0; G.py = 706; G.pd = 46; }
  // a point of the wall: a round the doorway, s out from it (in logarithms), d into the wall
  G.P = function (a, s, d) { var r = G.R * Math.exp(s) * (1 + (d || 0) * 0.5); return [G.vx + r * Math.cos(a), G.vy + r * Math.sin(a)]; };
  G.far = Math.log(Math.hypot(Math.max(G.vx, w - G.vx), Math.max(G.vy, h - G.vy)) / G.R);
  // the honey's edge against the wall
  G.pool = function (x) { var q = (x - G.vx) / (ph ? 330 : 900); return G.py + G.pd * q * q; };
  // how far a spot is past the comb the bees have finished: under 0.42 old comb, up to 0.86 new and pale, then cells just begun, then bare wood
  G.gap = ph ? [w + 6, G.vy - 128, 84, 78] : [w - 16, 306, 186, 166];
  G.edge = function (x, y) { return 1.97 - Math.hypot((x - G.gap[0]) / G.gap[2], (y - G.gap[1]) / G.gap[3]); };
  // the worn edge of the knot hole
  G.door = function (m, rev) { var p = [], i; for (i = 0; i < 30; i++) { var a = i * Math.PI / 15, r = G.R * m * (1 + 0.012 * Math.sin(a * 3 + 1) + 0.008 * Math.sin(a * 7 + m * 9) + (m > 1 ? (beehive_h(i + m * 50) - 0.5) * 0.035 : 0)); p.push([G.vx + r * Math.cos(a), G.vy + r * Math.sin(a)]); } return beehive_sm(rev ? p.reverse() : p); };
  return G; }
// cell i of ring k: its middle, half its width r, how far from the door it is t, and its outline shrunk to m at depth d
function beehive_cell(G, k, i) { var a = (i + (k & 1 ? 0.5 : 0)) * G.dw, s = G.s0 + k * G.rs, c = G.P(a, s), r = G.R * Math.exp(s), z = k * 37 + i;
  return {k: k, i: i, a: a, x: c[0], y: c[1], r: r * G.dw / 2, t: Math.max(0, Math.min(1, (s - 0.12) / (G.far - 0.3))), z: z, h: beehive_h(z), m: 0.83 + 0.08 * beehive_h(z + 5), ox: (beehive_h(z + 7) - 0.5) * 0.05, P: function (m, d, dx, dy) { for (var o = [], j = 0; j < 6; j++) { var q = Math.PI / 6 + j * Math.PI / 3; o.push(G.P(a + Math.cos(q) * G.e * m + (dx || 0) * G.e, s + Math.sin(q) * G.e * m + (dy || 0) * G.e, d)); } return o; }}; }
function beehive_cells(G) { var o = [], k, i; for (k = G.k0; k < 9; k++) for (i = 0; i < G.n; i++) { var c = beehive_cell(G, k, i), b = c.r * 1.2, q = G.edge(c.x, c.y) + (c.h - 0.5) * 0.24; if (c.x < -b || c.x > G.w + b || c.y < -b || c.y > G.h + b || c.y - b > G.pool(c.x) + 8 || q > 1.16 || Math.hypot(c.x - G.vx, c.y - G.vy) < G.R * 1.02) continue; c.q = q; c.age = q > 0.88 ? 3 : q > 0.42 ? 2 : c.h > 0.62 ? 1 : 0; o.push(c); } return o; }
function beehive_near(L, x, y, r0, r1) { var b = null, m = 1e9; L.forEach(function (c) { var d = Math.hypot(c.x - x, c.y - y); if (!c.kind && c.age < 2 && d < m && c.r > (r0 || 0) && c.r < (r1 || 999)) { m = d; b = c; } }); return b; }
function beehive_mix(p, t) { return mix(p[0], p[1], Math.round(t * 5) / 5); }

// ---------- one cell. o collects its paths by layer: inn (what is inside), rim, lip, line ----------
function beehive_draw(o, c, C) { var t = c.t, M = beehive_mix, n0 = 0, I = {push: function () { for (var i = 0; i < arguments.length; i++) { (o.inn[n0] = o.inn[n0] || []).push(arguments[i]); n0++; } }}, pg = beehive_pg, cl = beehive_clip, j, hole = c.P(c.m, 0, c.ox), lip = c.P(c.m - 0.07, 0, c.ox), bk = c.P(c.m - 0.1, c.age === 2 ? 0.1 : 0.2, c.ox), wax = c.age === 2 ? C.pale : c.age ? C.old : C.rim;
  var lit = function (j) { return Math.sin(Math.PI / 6 + (j + 0.5) * Math.PI / 3); };  // 1 is the side away from the door: its face has the light on it
  if (c.age === 3) { // a cell just begun: a low wall on some of its sides
    var g3 = c.P(1), away = Math.atan2(c.y - o.gap[1], c.x - o.gap[0]), w = c.r * 0.075; for (j = 0; j < 6; j++) { var p = g3[j], q3 = g3[(j + 1) % 6], ma = Math.atan2((p[1] + q3[1]) / 2 - c.y, (p[0] + q3[0]) / 2 - c.x), cs = Math.cos(ma - away); if (cs < -0.62) continue; var f = cs > 0.3 ? 1 : 0.35 + 0.5 * beehive_h(c.z + j), e = cs > 0.3 ? 1 : 0.35, flip = Math.cos(Math.atan2(p[1] - c.y, p[0] - c.x) - away) < Math.cos(Math.atan2(q3[1] - c.y, q3[0] - c.x) - away), a = flip ? q3 : p, b = flip ? p : q3, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * w, ny = dx / l * w; b = [a[0] + dx * f, a[1] + dy * f];
      var s = [[a[0] + nx, a[1] + ny], [b[0] + nx * e, b[1] + ny * e], [b[0] - nx * e, b[1] - ny * e], [a[0] - nx, a[1] - ny]]; o.bare.push([pg(beehive_mv(s, c.r * 0.05, c.r * 0.11)), C.wallB]); o.rim.push([pg(s), M(C.pale, t)]); } return; }
  if (c.kind !== 'room') {
    // the three slopes a cell's floor is made of, meeting in the middle, then its walls
    var m = [0, 0]; bk.forEach(function (p) { m[0] += p[0] / 6; m[1] += p[1] / 6; });
    for (j = 0; j < 3; j++) I.push([pg(cl([m, bk[(j * 2 + 1) % 6], bk[(j * 2 + 2) % 6], bk[(j * 2 + 3) % 6]], lip)), M(c.age === 2 ? C.walA : C.bot[j === 0 ? 0 : j === 1 ? 2 : 1], t)]);
    for (j = 0; j < 6; j++) { var q = cl([lip[j], lip[(j + 1) % 6], bk[(j + 1) % 6], bk[j]], lip), l = lit(j); if (q.length > 2) I.push([pg(q), l > 0.6 ? M(c.age === 2 ? C.old : C.walA, t) : l > -0.6 ? mix(M(C.walB, t), M(C.walA, t), c.age === 2 ? 0.8 : 0.4) : M(c.age === 2 ? C.walA : C.walB, t)]); }
    if (c.kind === 'honey') beehive_honey(I, c, C, c.lv); else if (c.kind === 'cap') beehive_cap(I, c, C); else if (c.kind === 'half') beehive_half(I, c, C); else if (c.kind === 'pol') beehive_pollen(I, c, C); else if (c.kind === 'larva') beehive_larva(I, c, C); }
  o.rim.push([pg(c.P(1.015)) + beehive_rnd(hole, 0.13, true, c.z), M(wax, t)]);
  // the bevel round the mouth: lit away from the door, dark towards it
  [[1, 2, 'hi'], [4, 5, 'sh'], [0, 1, 'sh2'], [2, 3, 'sh2']].forEach(function (e) { if (e[2] === 'sh2' && c.r < 34) return; var a = [hole[e[0]], hole[e[1] % 6], lip[e[1] % 6], lip[e[0]]]; if (e[2] === 'hi') { a = [hole[0], hole[1], hole[2], lip[2], lip[1], lip[0]]; o.lip.push(['M' + a.map(function (p) { return PT(p[0], p[1]); }).join('L') + 'Z', M(c.age === 2 ? C.pale : C.hi, t)]); } else if (e[2] === 'sh') { a = [hole[3], hole[4], hole[5], lip[5], lip[4], lip[3]]; o.lip.push(['M' + a.map(function (p) { return PT(p[0], p[1]); }).join('L') + 'Z', M(c.age === 2 ? C.old : C.sh, t)]); } });
  // the seam where two cells share a wall, here and there worn away
  if (c.r < 42) return; var g = c.P(1); [0, 1, 2].forEach(function (j) { if (beehive_h(c.z * 3 + j) > 0.3) { var f = 0.06 + 0.2 * beehive_h(c.z + j * 9); o.line.push([seg(lerp(g[j][0], g[j + 1][0], f), lerp(g[j][1], g[j + 1][1], f), lerp(g[j][0], g[j + 1][0], 0.95), lerp(g[j][1], g[j + 1][1], 0.95)), M(c.age === 1 ? C.sh : C.hi, t), Math.max(0.8, Math.round(c.r * 0.045) / 2)]); } }); }
// honey in a cell up to the level lv (0 to 1), its top level however the cell is turned. The light comes through it from the door's side
function beehive_honey(I, c, C, lv) { var L = c.P(c.m - 0.07, 0.02, c.ox), M = beehive_mix, ys = L.map(function (q) { return q[1]; }), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys), y = lerp(y1, y0, lv), pg = beehive_pg, b = beehive_clip(beehive_below(L, y), c.P(c.m - 0.05)), r = c.r;
  if (b.length < 3) return; I.push([pg(b), M(C.honB, c.t)], [pg(beehive_clip(c.P(0.74, 0, c.ox + (c.h - 0.5) * 0.1, -0.13), b)), M(C.hon, c.t)]);
  if (lv < 1) I.push([pg(beehive_clip(beehive_above(b, y + r * 0.1), b)), M(C.honA, c.t)]);
  else if (r > 24 && c.h > 0.3) { var a = c.a + 0.5 - c.h, x = c.x - Math.cos(a) * r * 0.5, yy = c.y - Math.sin(a) * r * 0.5, s = Math.sin(a), k = Math.cos(a), l = r * (0.2 + 0.2 * c.h); I.push(['M' + PT(x - s * l, yy + k * l) + 'Q' + PT(x - k * r * 0.13, yy - s * r * 0.13) + ' ' + PT(x + s * l * 0.8, yy - k * l * 0.8) + 'Q' + PT(x + k * r * 0.02, yy + s * r * 0.02) + ' ' + PT(x - s * l, yy + k * l) + 'Z', M(C.honA, c.t)]); } }
// the wax lid on a full cell: hand pressed, no two alike
function beehive_cap(I, c, C) { var M = beehive_mix, r = c.r, h = c.h, dark = h > 0.7; I.push([pg0(c.P(c.m + 0.02, 0, c.ox)), M(C.capB, c.t)], [beehive_rnd(c.P(c.m - 0.07, 0, c.ox + 0.02, 0.04), 0.2, false, c.z + 11), M(dark ? C.old : C.cap, c.t)], [beehive_rnd(c.P(0.36 + 0.2 * h, 0, (h - 0.5) * 0.4, 0.2), 0.34, false, c.z + 23), M(dark ? C.cap : C.capA, c.t)]);
  if (r > 34 && h > 0.35) { var d = '', j, n = 3 + Math.floor(h * 3), x = c.x + r * 0.5, y = c.y + r * 0.1; for (j = 0; j < n; j++) d += seg(x - j * r * 0.085, y + j * r * 0.1, x - j * r * 0.085 - r * (0.1 + 0.07 * beehive_h(c.z + j)), y + j * r * 0.1 + r * (0.16 + 0.1 * beehive_h(c.z * 2 + j))); I.push([d, M(C.capB, c.t), Math.max(1, r * 0.02)]); }
  function pg0(p) { return beehive_pg(p); } }
// a lid the bees are still closing, in from the walls
function beehive_half(I, c, C) { var M = beehive_mix, p = [], q = [], i, z = 0.42; for (i = 0; i < 11; i++) { var a = i * Math.PI * 2 / 11, r = c.r * (z + 0.16 * (beehive_h(c.z + i) - 0.5)); p.push([c.x + Math.cos(a) * r - c.r * 0.08, c.y + Math.sin(a) * r * 0.92 + c.r * 0.06]); } beehive_honey(I, c, C, 1); var out = beehive_pg(c.P(c.m - 0.05, 0, c.ox)), h = beehive_sm(p.slice().reverse()); I.push([beehive_pg(c.P(c.m - 0.05, 0, c.ox)) + beehive_sm(beehive_mv(p, c.r * 0.03, c.r * 0.07).reverse()), M(C.honB, 1)], [out + h, M(C.cap, c.t)], ['M' + p.map(function (s) { return PT(s[0], s[1]); }).slice(1, 7).join('L'), M(C.capA, c.t), c.r * 0.035]); }
// pollen, packed in with the head, in layers
function beehive_pollen(I, c, C) { var r = c.r, k = C.pol, h = Math.floor(c.h * 9), a = beehive_rnd(c.P(c.m - 0.09, 0.05, c.ox), 0.2, false, c.z); I.push([a, mix(k[h % 4], C.wallB, 0.3)], [beehive_rnd(c.P(0.62, 0.02, 0.05, -0.08), 0.3, false, c.z + 2), k[h % 4]], [beehive_rnd(c.P(0.3, 0, -0.14, -0.12), 0.4, false, c.z + 4), mix(k[(h + 1) % 4], k[h % 4], 0.35)]);
  var d = '', j; if (r > 22) { for (j = 0; j < 7; j++) { var b = beehive_h(c.z + j) * 6.3, q = r * 0.55 * Math.sqrt(beehive_h(c.z * 2 + j)); d += beehive_e(c.x + Math.cos(b) * q, c.y + Math.sin(b) * q, r * 0.05, r * 0.035); } I.push([d, mix(k[h % 4], C.wallB, 0.35)]); } }
// a grub in its cell, curled up on its side
function beehive_larva(I, c, C) { var s = c.r / 50, x = c.x, y = c.y + 3 * s, f = c.h > 0.5 ? 1 : -1, Q = function (a, b) { return PT(x + a * s * f, y + b * s); }, e = beehive_e, X = function (a) { return x + a * s * f; }, Y = function (b) { return y + b * s; };
  I.push(['M' + Q(-8, -27) + 'C' + Q(-32, -24) + ' ' + Q(-36, 8) + ' ' + Q(-20, 22) + 'C' + Q(-4, 35) + ' ' + Q(24, 30) + ' ' + Q(29, 10) + 'C' + Q(31, 1) + ' ' + Q(22, -3) + ' ' + Q(17, 4) + 'C' + Q(12, 12) + ' ' + Q(-2, 13) + ' ' + Q(-7, 4) + 'C' + Q(-11, -4) + ' ' + Q(-4, -8) + ' ' + Q(4, -9) + 'C' + Q(16, -11) + ' ' + Q(8, -29) + ' ' + Q(-8, -27) + 'Z', C.larva[0]],
    ['M' + Q(-28, 10) + 'C' + Q(-22, 32) + ' ' + Q(24, 36) + ' ' + Q(29, 10) + 'C' + Q(24, 24) + ' ' + Q(-16, 28) + ' ' + Q(-28, 10) + 'Z', C.larva[1]], ['M' + Q(-30, -2) + 'L' + Q(-15, 2) + 'M' + Q(-23, 17) + 'L' + Q(-11, 9) + 'M' + Q(-6, 27) + 'L' + Q(-2, 14) + 'M' + Q(14, 26) + 'L' + Q(10, 13), C.larva[1], 1.8 * s],
    ['M' + Q(-13, -17) + 'q' + PT(2.6 * s * f, 2.6 * s) + ' ' + PT(5.2 * s * f, 0) + 'M' + Q(-1, -18) + 'q' + PT(2.6 * s * f, 2.6 * s) + ' ' + PT(5.2 * s * f, -0.4 * s) + 'M' + Q(-6, -12.4) + 'q' + PT(2 * s * f, 1.6 * s) + ' ' + PT(4 * s * f, 0), C.ink, 1.5 * s], [e(X(-13), Y(-12.6), 2.8 * s, 1.7 * s) + e(X(6), Y(-13.4), 2.8 * s, 1.7 * s), C.blush]); }
// a band across an ellipse between two heights, bowed by q
function beehive_band(x, y, rx, ry, y0, y1, q) { var W = function (v) { return rx * Math.sqrt(Math.max(0, 1 - v * v / ry / ry)); }, a = W(y0), b = W(y1), m = W((y0 + y1) / 2), k = m * 2 - (a + b) / 2, ym = y + (y0 + y1) / 2; return 'M' + PT(x - a, y + y0) + 'Q' + PT(x, y + y0 + q) + ' ' + PT(x + a, y + y0) + 'Q' + PT(x + k, ym) + ' ' + PT(x + b, y + y1) + 'Q' + PT(x, y + y1 + q) + ' ' + PT(x - b, y + y1) + 'Q' + PT(x - k, ym) + ' ' + PT(x - a, y + y0) + 'Z'; }
// ---------- things and creatures. Straight things are a little off true: a box drawn by hand, a plank, a spine ----------
function beehive_q(x, y, w, h, z, a) { var j = function (i) { return (beehive_h(z * 3.1 + i) - 0.5) * (a || 2); }; return beehive_pg([[x + j(1), y + j(2)], [x + w + j(3), y + j(4)], [x + w + j(5), y + h + j(6)], [x + j(7), y + h + j(8)]]); }
// a ragged ring of fur round (x, y)
function beehive_fur(x, y, rx, ry, n, z, q) { var p = [], i; for (i = 0; i < n * 2; i++) { var a = i * Math.PI / n + (beehive_h(z + i) - 0.5) * 0.12, r = i & 1 ? 1 : 1 + (q || 0.16) * (0.6 + 0.8 * beehive_h(z + i * 3)); p.push([x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]); } return beehive_pg(p); }
function beehive_flat(o) { return o.map(function (l) { return typeof l === 'string' ? l : beehive_svg(l); }).join(''); }
// bees. {far, near: the two pairs of wings, each round its own hinge; body}. view: sit (faces us, feet at 0, 0), fly (to the right),
// back (hanging, seen from behind). Each has its own build: f how stout, bn bands, old a torn wing and thin fur, eye open/shut/side
function beehive_bee(C, o) { var v = o.view, B = C.bee, K = C.band, e = beehive_e, sm = beehive_sm, L = {hf: [0, 0], hn: [0, 0]}, f = o.f || 1, X = function (p) { return p.map(function (q) { return [q[0] * f, q[1]]; }); }, b = [], main = o.dark ? B[1] : B[0], hd = o.dark ? B[0] : B[2], W = C.wing, eye = function (x, y, s) { if (o.eye === 'shut') b.push(['M' + PT(x - 5 * s, y) + 'q' + PT(5 * s, 5 * s) + ' ' + PT(10 * s, 0), K, 2.4]); else { b.push([e(x, y, 5.4 * s, 7.4 * s), K], [e(x + (o.eye === 'side' ? 2.2 : -1.8) * s, y - 2.8 * s, 1.9 * s, 2.3 * s), '#FFF9E8']); } };
  if (v === 'sit') {
    L.hn = [15 * f, -44]; L.hf = [-15 * f, -44];
    L.near = [[sm(o.old ? [[0, 4], [16, -20], [38, -30], [44, -21], [39, -17], [45, -10], [30, -1]] : [[0, 4], [16, -21], [42, -32], [54, -20], [38, -3]]), W[0]], [sm([[0, 5], [26, 1], [39, 12], [27, 21], [8, 15]]), W[1]], ['M6 -2Q22 -16 40 -20', W[1], 1.6]];
    L.far = [[sm([[0, 4], [-16, -20], [-40, -34], [-53, -23], [-37, -4]]), W[0]], [sm([[0, 5], [-25, 2], [-40, 11], [-29, 21], [-8, 15]]), W[1]], ['M-6 -2Q-22 -16 -39 -21', W[1], 1.6]];
    var bod = X([[0, -54], [20, -47], [30, -25], [23, -4], [0, 3], [-23, -4], [-30, -25], [-20, -47]]);
    b.push([sm(bod.map(function (q) { return [q[0] * 1.06 + 1, q[1] * 1.03 + 2.2]; })), C.ink], [sm(bod), main], [beehive_clip3(bod, 9 * f), B[1]]);
    b.push([beehive_band(0, -25, 29.4 * f, 28.4, -8, 1.5, 5) + beehive_band(0, -25, 29.4 * f, 28.4, 10, 18.5, 4.4) + (o.bn === 3 ? beehive_band(0, -25, 29.4 * f, 28.4, 23, 28, 3) : ''), K]);
    b.push([beehive_fur(0, -50, 23 * f, 10, 13, o.z || 1, o.old ? 0.1 : 0.24), o.dark ? B[0] : B[2]]);
    if (!o.noarm) b.push([pline([[-20 * f, -44], [-28 * f, -36], [-15 * f, -33]]) + pline([[20 * f, -44], [29 * f, -35], [16 * f, -33]]) + pline([[-22 * f, -41], [-37 * f, -27], [-27 * f, -17]]) + pline([[22 * f, -41], [38 * f, -26], [28 * f, -17]]) + pline([[-22 * f, -39], [-40 * f, -14], [-24 * f, 1], [-13 * f, 2.6]]) + pline([[22 * f, -39], [41 * f, -13], [25 * f, 1.6], [14 * f, 3]]), K, 4]);
    var hp = [[0, -108], [23, -102], [34, -80], [27, -58], [0, -51], [-27, -58], [-34, -80], [-22, -101]];
    b.push(['M-9 -104Q-13 -118 -23 -119M9 -104Q12 -120 22 -122', K, 3], [e(-25, -119, 4.4, 3.8) + e(24, -122.4, 4.2, 4), K], [sm(hp.map(function (q) { return [q[0] * 1.05 + 1.2, (q[1] + 80) * 1.05 - 78.4]; })), C.ink], [sm(hp), hd], [beehive_clip3(hp, 14, -80), o.dark ? B[1] : B[0]], [o.old ? '' : 'M-10 -105L-6 -94L-1 -103L4 -93L9 -105L0 -111Z', K]);
    eye(-13, -78, 1); eye(13, -78, 1); b.push([e(-22, -67, 5, 3) + e(22, -67, 5, 3), C.blush], [o.mouth === 'o' ? e(0, -65, 3, 3.8) : '', K], [o.mouth === 'o' ? '' : 'M-5 -67.5Q0 -62 5.5 -68', K, 2.3]); }
  else if (v === 'fly') {
    L.hn = [2, -18]; L.hf = [10, -20];
    L.near = [[sm(o.old ? [[2, 3], [-4, -24], [-24, -47], [-34, -43], [-32, -36], [-42, -33], [-32, -12]] : [[2, 3], [-4, -25], [-27, -50], [-45, -42], [-34, -13], [-12, 3]]), W[0]], ['M-3 -6Q-14 -28 -29 -38', W[1], 1.6], [sm([[-2, 4], [-22, -6], [-40, -3], [-37, 9], [-14, 12]]), W[1]]];
    L.far = [[sm([[0, 3], [2, -26], [-8, -50], [-24, -50], [-20, -20]]), W[1]]];
    var ab = [[14, -20], [-12, -25 * f], [-38, -14 * f], [-55, 7], [-41, 19 * f], [-14, 25 * f], [12, 18]];
    b.push([pline([[7, 16], [2, 25], [-7, 27]]) + pline([[13, 17], [14, 27], [8, 32]]) + pline([[21, 15], [28, 22], [27, 29]]), C.ink, 2.6], [pline([[3, 16], [-7, 26], [-13, 36]]) + pline([[9, 18], [5, 28], [-2, 35]]) + pline([[17, 17], [20, 26], [17, 33]]), K, 3.8], [sm(ab.map(function (q) { return [q[0] * 1.05, q[1] * 1.06 + 1.6]; })), C.ink], [sm(ab), main], [sm([[10, 10], [-16, 14], [-48, 11], [-40, 19 * f], [-14, 25 * f], [12, 18]]), B[1]]);
    b.push(['M-13 ' + n1(-25 * f) + 'Q-4 0 -14 ' + n1(25 * f) + 'L-25 ' + n1(23 * f) + 'Q-15 0 -25 ' + n1(-21.5 * f) + 'ZM-36 ' + n1(-15.4 * f) + 'Q-28 2 -37 ' + n1(20.4 * f) + 'L-46 ' + n1(15.4 * f) + 'Q-38 2 -45 ' + n1(-7 * f) + 'Z', K]);
    if (o.pol) b.push([sm([[-14, 27], [-4, 25], [0, 33], [-7, 41], [-17, 37]]), C.pol[o.pol - 1]], [sm([[-14, 34], [-6, 36], [-1, 32], [-6, 41], [-16, 38]]), C.shade]);
    b.push([beehive_fur(12, -1, 18, 21, 13, o.z || 2, o.old ? 0.08 : 0.2), hd]);
    var hh = [[33, -27], [49, -21], [55, -5], [47, 12], [32, 17], [17, 10], [12, -6], [18, -21]];
    b.push(['M35 -25Q36 -40 47 -43M27 -26Q22 -40 30 -46', K, 2.8], [e(49.6, -43.4, 4, 3.6) + e(32, -47, 3.8, 3.6), K], [sm(hh.map(function (q) { return [(q[0] - 33) * 1.06 + 33.6, (q[1] + 5) * 1.06 - 4]; })), C.ink], [sm(hh), hd], [sm([[47, 12], [32, 17], [17, 10], [13, 0], [26, 9], [42, 7], [54, -2]]), o.dark ? B[1] : B[0]]);
    eye(29, -7, 0.95); eye(46, -6.4, 0.86); b.push([e(22, 3, 4.4, 2.6) + e(51, 3, 2.8, 2.4), C.blush], ['M34.6 3Q38.6 7.6 42.6 2.8', K, 2.2]); }
  else { L.hn = [9, -19]; L.hf = [-9, -19]; var ab2 = X([[0, -10], [15, -4], [22, 13], [15, 35], [0, 49], [-15, 35], [-22, 13], [-15, -4]]), hd2 = [[0, -57], [14, -54], [20, -43], [13, -32], [-13, -32], [-20, -43], [-14, -54]];
    // from above, going up the comb: head, thorax, abdomen; six legs and four wings, all on the thorax
    L.near = [[sm([[-1, 5], [16, 14], [25, 32], [16, 37], [5, 22]]), W[1]], [sm(o.old ? [[0, 0], [20, 4], [38, 24], [34, 31], [33, 38], [24, 36], [8, 18]] : [[0, 0], [20, 3], [40, 24], [40, 40], [27, 38], [8, 18]]), W[0]], ['M7 6Q22 16 32 32', W[1], 1.5]]; L.far = L.near.map(function (q) { return [beehive_mirror(q[0]), q[1], q[2]]; });
    b.push([(o.hang ? pline([[-10, -24], [-27, -42], [-15, -72]]) + pline([[10, -24], [27, -43], [13, -73]]) + pline([[-10, -11], [-30, 12], [-13, 55]]) + pline([[10, -11], [30, 14], [15, 54]]) : pline([[-10, -24], [-24, -35], [-22, -50]]) + pline([[10, -24], [25, -34], [21, -50]]) + pline([[-10, -11], [-27, 3], [-31, 24]]) + pline([[10, -11], [28, 5], [31, 26]])) + pline([[-12, -18], [-32, -20], [-41, -10]]) + pline([[12, -18], [33, -19], [41, -8]]), K, 3.8], [sm(ab2.map(function (q) { return [q[0] * 1.1 + 1, (q[1] - 18) * 1.07 + 19.4]; })) + sm(hd2.map(function (q) { return [q[0] * 1.11 + 0.8, (q[1] + 44) * 1.12 - 43.4]; })), C.ink], [sm(ab2), main], [beehive_clip3(ab2, 7), B[1]], [beehive_band(0, 18, 21.6 * f, 32, -11, -4, 4) + beehive_band(0, 18, 21.6 * f, 32, 3, 10, 4) + beehive_band(0, 18, 21.6 * f, 32, 16, 22, 3), K], ['M-7 -54Q-9 -64 -20 -68M7 -54Q10 -65 19 -69', K, 2.8], [e(-21, -68.4, 3.6, 3.2) + e(20, -69.4, 3.6, 3.2), K], [sm(hd2), hd], [beehive_clip3(hd2, 8), o.dark ? B[1] : B[0]], [beehive_fur(0, -19, 16, 13.4, 13, o.z || 3, o.old ? 0.08 : 0.2), hd], [sm([[4, -31], [15, -26], [17, -15], [9, -7], [2, -5], [9, -17]]), o.dark ? B[1] : B[0]]);
    b.push([e(-11.6, -47, 4.8, 6), K], [e(11.6, -47, 4.8, 6), K]); if (o.eye === 'shut') b.pop(), b.pop(), b.push(['M-16 -46q4.4 4 8.8 0M7.4 -46q4.4 4 8.8 0', K, 2.2]); else b.push([e(-12.6, -49.4, 1.7, 2) + e(10.6, -49.4, 1.7, 2), '#FFF9E8']); }
  if (o.nowing) L.near = L.far = []; L.body = b; return L; }
// path text turned round the upright axis (absolute commands without arcs)
function beehive_mirror(d) { var x = 1; return d.replace(/[A-Z]|-?[\d.]+/g, function (m) { if (/[A-Z]/.test(m)) { x = 1; return m; } x = !x; return x ? m : String(-m); }); }
// the strip of a shape right of a bowed line at x: its shaded side
function beehive_clip3(p, x, y) { var q = [], i, d = []; for (i = 0; i < 24; i++) { var a = i / 24 * p.length, k = Math.floor(a), t = a - k; q.push([lerp(p[k][0], p[(k + 1) % p.length][0], t), lerp(p[k][1], p[(k + 1) % p.length][1], t)]); } var ys = q.map(function (z) { return z[1]; }), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys); q = q.filter(function (z) { var u = (z[1] - y0) / (y1 - y0); return z[0] >= x - Math.sin(u * 3.1) * -6 - 4; }); if (q.length < 3) return ''; return beehive_sm(q); }
// a bee as a still, its wings at angle wa
function beehive_beeAt(C, o, x, y, s, sx, rot, wa) { var L = beehive_bee(C, o), k = beehive_K, r; beehive_K = 2; r = beehive_at([beehive_at(L.far, L.hf[0], L.hf[1], 1, 0, wa ? -wa : 0), beehive_at(L.near, L.hn[0], L.hn[1], 1, 0, wa || 0)].concat(L.body), x, y, s * (sx || 1), s, rot); beehive_K = k; return r; }

// the queen, feet at (0, 0), 176 tall: long in the body, a fur cape, a crown of comb. arm is her right arm and dipper, from its shoulder
function beehive_queen(C) { var K = C.band, B = C.bee, sm = beehive_sm, e = beehive_e, b = [], bod = [[0, -96], [24, -88], [33, -56], [31, -18], [16, 8], [-6, 12], [-24, 0], [-31, -34], [-31, -62], [-22, -88]];
  var far = [[sm([[0, 0], [-22, -32], [-48, -46], [-62, -30], [-44, -6]]), C.wing[0]], [sm([[0, 2], [-30, 2], [-52, 16], [-40, 30], [-12, 18]]), C.wing[1]], ['M-8 -8Q-28 -28 -46 -32', C.wing[1], 1.8]], near = [[sm([[0, 0], [22, -34], [50, -45], [61, -27], [44, -5]]), C.wing[0]], [sm([[0, 2], [30, 3], [50, 17], [39, 30], [12, 18]]), C.wing[1]], ['M8 -8Q28 -29 46 -31', C.wing[1], 1.8]];
  b.push([pline([[-20, -80], [-46, -58], [-40, -42]]) + pline([[20, -80], [47, -56], [41, -40]]) + pline([[-22, -8], [-24, 6], [-34, 7]]) + pline([[20, -6], [22, 7], [32, 8]]), K, 5], [sm(bod.map(function (q) { return [q[0] * 1.05 + 1.4, (q[1] + 44) * 1.04 - 42]; })), C.ink], [sm(bod), B[0]], [beehive_clip3(bod, 10), B[1]], [beehive_band(1, -44, 33, 54, 4, 14, 6) + beehive_band(1, -44, 33, 54, 24, 32, 6) + beehive_band(1, -44, 31, 55, 41, 47, 4), K]);
  // the cape, open in front, and its collar
  b.push([sm([[-20, -98], [-6, -92], [-14, -60], [-24, -26], [-42, -12], [-46, -40], [-38, -78]]), C.red[0]], [sm([[20, -98], [6, -92], [16, -58], [30, -24], [44, -14], [47, -42], [38, -80]]), C.red[1]], [sm([[-40, -18], [-34, -40], [-30, -70], [-38, -60], [-45, -36]]), C.red[1]], [beehive_fur(0, -95, 32, 12, 15, 4, 0.22), C.wax[3]], ['M-20 -94l3 6M-8 -90l1 6M7 -90l1 6M20 -95l0 6', K, 2.4]);
  // the head
  var hp = [[0, -166], [26, -159], [38, -135], [30, -110], [0, -101], [-30, -110], [-38, -135], [-25, -158]];
  b.push(['M-20 -158Q-28 -172 -40 -170M20 -158Q28 -174 40 -174', K, 3.2], [e(-42, -170, 4.6, 4) + e(42, -174.4, 4.4, 4.2), K], [sm(hp.map(function (q) { return [q[0] * 1.05 + 1.2, (q[1] + 133) * 1.05 - 131.2]; })), C.ink], [sm(hp), B[2]], [beehive_clip3(hp, 17), B[0]]);
  var open = [[e(-15, -132, 6, 8) + e(15, -132, 6, 8), K], [e(-17, -135, 2.2, 2.6) + e(13, -135, 2.2, 2.6), '#FFF9E8'], ['M-20 -139L-27 -144M-22 -134L-29 -136M20 -139L27 -145M22 -134L29 -137', K, 2.2]], shut = [['M-22 -131Q-15 -125 -8 -131M8 -131Q15 -125 22 -131M-21 -130L-27 -127M21 -130L27 -127', K, 2.4]];
  b.push([e(-24, -119, 5.6, 3.3) + e(24, -119, 5.6, 3.3), C.blush], ['M-6 -118Q0 -111 7 -119', K, 2.5]);
  // the crown: a strip of pale comb, its points not all the same
  b.push([beehive_pg([[-23, -154], [-28, -177], [-15, -167], [-8, -184], [1, -168], [11, -186], [16, -168], [28, -178], [24, -154]]), C.wax[0]], [beehive_pg([[8, -154], [9, -172], [11, -186], [16, -168], [28, -178], [24, -154]]), C.wax[1]], [beehive_pg([[-24, -154], [24, -154], [25, -161], [-25, -161]]), C.wax[2]], [e(-9, -157.6, 2.6, 2.2) + e(9, -157.4, 2.6, 2.2) + e(0, -157.6, 2.8, 2.4), C.red[0]]);
  var arm = [['M0 0Q-14 4 -26 -8', K, 6.4], ['M-26 10L-27 -44', C.wood[1], 4.2], [sm([[-27, -84], [-19, -80], [-16, -64], [-20, -48], [-27, -43], [-34, -48], [-38, -64], [-35, -80]]), C.wood[0]], ['M-36 -76Q-27 -72 -18 -76M-38 -67Q-27 -62 -16 -67M-37 -58Q-27 -53 -17 -58M-34 -50Q-27 -46 -20 -50', C.wood[2], 2.4]];
  return {open: open, shut: shut, far: far, near: near, hf: [-14, -88], hn: [14, -88], body: b, arm: arm, ha: [-26, -80], arm2: [['M27 -82Q42 -72 36 -56', K, 6]]}; }

// ---------- pots, jars, a dipper ----------
function beehive_dip(C) { return [['M0 0L1 -40', C.wood[1], 3.6], [beehive_sm([[0, -4], [7, 0], [9, 12], [6, 23], [0, 27], [-6, 23], [-9, 12], [-7, 0]]), C.wood[0]], ['M-7.6 5Q0 8.4 7.6 5M-8.6 12Q0 15.6 8.6 12M-7 19Q0 22.4 7 19', C.wood[2], 2]]; }
function beehive_pot(C, i, w, h, k) { var p = C.pot[i], a = w / 2, o = [], z = i * 7 + w; // k: 0 cloth lid, 1 open and running over, 2 cork
  o.push([beehive_e(1, 1, a * 1.02, 4), C.shade], [beehive_sm([[-a * 0.62, -h], [a * 0.64, -h + 0.6], [a, -h * 0.62], [a * 0.94, -h * 0.2], [a * 0.6, 0.6], [-a * 0.6, 1], [-a * 0.96, -h * 0.22], [-a * 0.98, -h * 0.64]]), p[0]], [beehive_sm([[a * 0.2, -h], [a * 0.64, -h + 0.6], [a, -h * 0.62], [a * 0.94, -h * 0.2], [a * 0.6, 0.6], [-a * 0.2, 1], [a * 0.36, -h * 0.3], [a * 0.42, -h * 0.7]]), p[1]]);
  if (k === 0) o.push([beehive_pg([[-a * 0.86, -h + 3], [-a * 0.5, -h - 6], [a * 0.46, -h - 7], [a * 0.9, -h + 2], [a * 0.7, -h + 7], [a * 0.3, -h + 3], [0, -h + 8], [-a * 0.36, -h + 3], [-a * 0.66, -h + 8]]), C.cloth[1]], [beehive_pg([[-a * 0.5, -h - 6], [a * 0.46, -h - 7], [a * 0.6, -h - 1], [-a * 0.64, -h]]), C.cloth[0]], [pline([[-a * 0.68, -h + 1.6], [0, -h + 2.8], [a * 0.72, -h + 1]]), C.ink, 1.6]);
  else if (k === 1) o.push([beehive_e(0, -h, a * 0.72, 4.6), p[1]], [beehive_e(0, -h + 0.4, a * 0.58, 3.2), C.hon[0]], ['M' + PT(-a * 0.5, -h + 1) + 'Q' + PT(-a * 0.2, -h + 5) + ' ' + PT(a * 0.14, -h + 3.6) + 'L' + PT(a * 0.1, -h * 0.62) + 'Q' + PT(-a * 0.02, -h * 0.5) + ' ' + PT(-a * 0.14, -h * 0.62) + 'L' + PT(-a * 0.16, -h * 0.82) + 'Q' + PT(-a * 0.24, -h * 0.76) + ' ' + PT(-a * 0.32, -h * 0.84) + 'Z', C.hon[0]]);
  else o.push([beehive_q(-a * 0.4, -h - 7, a * 0.8, 8, z), C.wood[0]], [beehive_q(-a * 0.66, -h - 1, a * 1.32, 4, z + 2, 1), p[1]]);
  if (w > 28 && k !== 1) o.push([beehive_q(-a * 0.52, -h * 0.66, a * 0.86, h * 0.36, z + 5), C.paper], [beehive_pg([0, 1, 2, 3, 4, 5].map(function (j) { var q = j * Math.PI / 3 + 0.1; return [-a * 0.1 + Math.cos(q) * h * 0.11, -h * 0.48 + Math.sin(q) * h * 0.11]; })), C.hon[1]]);
  return o; }

// ---------- the rooms, in units of a hundredth of the cell's half width, its middle at (0, 0), the floor at 50. A is the cell's outline there ----------
function beehive_roomBase(o, A, w, C, seam) { var i, B = A.map(function (p) { return [p[0] * 0.85, p[1] * 0.85 - 2]; }), f = beehive_below(A, 50); o.push([beehive_pg(A), w[1]], [beehive_pg(beehive_above(B, 50)), w[0]], [beehive_pg(f), C.flo[0]], [beehive_pg(beehive_below(A, 82)), C.flo[1]]);
  for (i = -2; i < 3; i++) o.push([seg(i * 30 + 7, 50, i * 42 + 9, 92), C.flo[1], 1.6]); if (seam !== 0) o.push([seg(-90, 50, 90, 50), C.shade, 2.4]); }
function beehive_room(kind, c, C, dk) { var k = c.r / 100, A = c.P(c.m - 0.03, 0, c.ox).map(function (p) { return [(p[0] - c.x) / k, (p[1] - c.y) / k]; }), o = [], q = beehive_q, e = beehive_e, sm = beehive_sm, i, x, z, W = C.wood, pg = beehive_pg, cl = beehive_clip;
  if (kind === 'pan') { beehive_roomBase(o, A, C.rm.pan, C);
    // two shelves on pegs, the upper one sagging; pots of every sort, one lying on its side and leaking
    o.push([q(-86, 6, 178, 7, 3, 3), W[2]], [q(-86, 2, 178, 7, 5, 3), W[0]], [q(-60, 12, 6, 13, 1), W[2]], [q(44, 12, 6, 12, 2), W[2]], [q(-66, -45, 132, 6, 8, 3), W[2]], [q(-66, -48, 132, 5, 9, 3), W[0]]);
    [[2, -50, -49, 24, 20, 2], [1, -20, -48, 30, 25, 0], [3, 9, -48, 20, 15, 1], [0, 47, -47, 28, 22, 2], [0, -58, 2, 44, 38, 0], [1, -10, 2, 34, 30, 1], [2, 66, 3, 40, 35, 2]].forEach(function (p) { o.push(beehive_at(beehive_pot(C, p[0], p[3], p[4], p[5]), p[1], p[2], 1)); });
    o.push(beehive_at(beehive_pot(C, 3, 30, 27, 1), 26, -8, 0.9, 0, 82), ['M39 0Q46 2 45 12L44 26Q42 32 39 26L38 12Q37 4 30 3Z', C.hon[0]]);
    o.push(beehive_at(beehive_pot(C, 0, 74, 62, 1), -34, 74, 1), beehive_at(beehive_dip(C), -26, 8, 1.15, 0, 24), beehive_at(beehive_pot(C, 1, 40, 32, 0), 16, 70, 1)); }
  if (kind === 'lib') { beehive_roomBase(o, A, C.rm.lib, C);
    o.push([q(-78, -62, 92, 114, 3, 3), W[2]], [q(-73, -57, 82, 105, 4), mix(W[2], C.ink, 0.35)]);
    for (i = 0; i < 4; i++) { x = -72; var y = -32 + i * 27.4; for (z = 0; x < 4; z++) { var h0 = beehive_h(i * 17 + z * 3), bw = 5 + h0 * 6, bh = 15 + beehive_h(i * 7 + z) * 8; if (i === 1 && z === 4) { x += 13; continue; } if (x + bw > 8) break; o.push([i === 2 && z === 6 ? beehive_pg([[x + 6, y], [x + 12, y], [x + 4, y - 20], [x - 2, y - 18]]) : q(x, y - bh, bw - 0.6, bh, i * 9 + z, 1.4), C.books[Math.floor(h0 * 5.99)]]); if (h0 > 0.55) o.push([q(x + 0.6, y - bh * 0.76, bw - 1.8, 2.2, z, 0.6), C.paper]); x += bw; } o.push([q(-74, y, 84, 3.6, i + 30, 1.6), W[0]]); }
    // someone reading in the good armchair, by a lamp made from a poppy
    o.push(['M70 62Q74 6 56 -40', C.stem, 3.4], [sm([[56, -48], [74, -40], [80, -20], [66, -24], [58, -18], [48, -23], [36, -16], [40, -38]]), C.red[0]], [sm([[58, -48], [74, -40], [80, -20], [66, -24], [64, -38]]), C.red[1]]);
    if (dk) o.push([beehive_pg([[40, -18], [76, -21], [96, 62], [2, 62]]), 'rgba(255,232,170,0.24)'], [e(58, -20, 8, 4), C.lamp]);
    o.push([sm([[4, 66], [2, 26], [14, 6], [44, 4], [58, 24], [60, 66]]), C.red[1]], [sm([[14, 56], [12, 24], [22, 12], [40, 12], [48, 28], [48, 56]]), C.red[0]], beehive_beeAt(C, {view: 'sit', f: 0.95, noarm: 1, z: 5, old: 1}, 31, 62, 0.5), [beehive_pg([[8, 34], [30, 40], [54, 33], [52, 52], [30, 58], [10, 53]]), C.books[1]], [beehive_pg([[11, 33], [30, 38], [51, 32], [50, 49], [30, 55], [12, 50]]), C.paper], [seg(30, 38, 30, 55), C.shade, 1.4], ['M20 22a5 5 0 1 0 .1 0M42 22a5 5 0 1 0 .1 0M25 24h11', C.ink, 1.3], [q(-2, 46, 14, 22, 7, 3), C.red[0]], [q(50, 45, 14, 23, 8, 3), C.red[1]], [q(-52, 58, 26, 6, 1), C.books[2]], [q(-49, 52, 22, 6, 2), C.books[4]], [q(-50, 47, 18, 5, 3, 3), C.books[3]]); }
  if (kind === 'bed') { beehive_roomBase(o, A, C.rm.bed, C);
    // the bed takes up the whole room. Petals for a quilt, one corner on the floor
    o.push([q(-20, -64, 34, 26, 4, 3), W[1]], [q(-16, -60, 26, 18, 5), C.sky[1]], [sm([[-16, -44], [-6, -50], [4, -47], [10, -43], [9, -42], [-15, -42]]), C.hill[2]], ['M40 -86L41 -52', C.ink, 1.4], [sm([[41, -54], [52, -46], [54, -32], [41, -36], [28, -31], [30, -46]]), C.wax[1]], [e(41, -34, 6, 3.4), C.wax[2]]);
    o.push([sm([[-84, 66], [-82, -4], [-74, -14], [-66, -4], [-64, 66]]), W[1]], [q(-68, 32, 142, 24, 6, 3), C.paper], [q(-68, 44, 142, 14, 7, 3), W[0]], [q(-62, 56, 8, 18, 1), W[2]], [q(62, 56, 8, 18, 2), W[2]], [sm([[-64, 34], [-62, 14], [-40, 10], [-20, 16], [-18, 34]]), C.paper], [sm([[-60, 34], [-40, 26], [-18, 24], [-18, 36]]), C.wax[1]]);
    o.push(beehive_at([beehive_beeAt(C, {view: 'sit', eye: 'shut', noarm: 1, nowing: 1, z: 9, mouth: 'o'}, 0, 0, 1)], 6, 27, 0.62, 0, -83));
    o.push([sm([[-20, 40], [-22, 14], [2, -2], [34, -2], [62, 8], [76, 26], [78, 48], [60, 52], [50, 74], [36, 56], [8, 54], [-10, 52]]), C.red[0]], [sm([[62, 8], [76, 26], [78, 48], [60, 52], [50, 74], [40, 58], [54, 44], [56, 22]]), C.red[1]], [beehive_pg([[-13, 24], [4, 8], [18, 20], [2, 36]]) + beehive_pg([[24, 0], [42, 2], [38, 20], [22, 16]]) + beehive_pg([[14, 34], [30, 28], [40, 44], [22, 52]]), C.paper], [beehive_pg([[46, 24], [60, 20], [66, 38], [50, 42]]) + beehive_pg([[2, 40], [12, 38], [14, 52], [0, 51]]), C.hon[0]], [q(-46, 74, 14, 5, 9), C.red[0]], [q(-28, 77, 14, 5, 4, 4), C.red[0]]); }
  if (kind === 'roy') { beehive_roomBase(o, A, C.rm.roy, C, 0); // drawn back curtains and a hat rack with the spare crowns
    o.push([pg(cl([[-96, -100], [-10, -100], [-30, -50], [-58, -8], [-74, 50], [-76, 66], [-110, 70]], A)), C.red[0]], [pg(cl([[-50, -100], [-10, -100], [-30, -50], [-58, -8], [-74, 50], [-70, 0], [-46, -50]], A)), C.red[1]], [pg(cl([[56, -100], [110, -100], [110, 66], [88, 64], [84, 10], [72, -44]], A)), C.red[0]], [q(20, -46, 48, 5, 2), W[0]], [seg(32, -42, 32, -36) + seg(56, -42, 56, -34), W[0], 3], [beehive_pg([[24, -28], [22, -40], [29, -34], [33, -43], [37, -34], [43, -40], [41, -28]]), C.wax[1]]); }
  return beehive_at(o, c.x, c.y, k); }
// ---------- the meadow in the doorway, in units of a two hundredth of the doorway, its middle at (0, 0) ----------
var beehive_CLOUD = [[-86, 8], [-70, -6], [-52, -8], [-44, -26], [-20, -40], [2, -34], [10, -22], [22, -30], [40, -24], [44, -10], [66, -10], [92, 6], [58, 8], [40, 14], [14, 9], [-30, 15], [-52, 9]];
var beehive_CLOUD2 = [[-60, 6], [-46, -8], [-30, -7], [-18, -20], [6, -18], [12, -8], [34, -11], [70, 4], [30, 7], [4, 12], [-24, 7]];
function beehive_poppy(C, z) { var h = beehive_h, j = function (i) { return (h(z * 7 + i) - 0.5) * 7; }, R = C.red; return [[beehive_sm([[-28 + j(1), -6 + j(2)], [-20, -25 + j(3)], [-2, -29], [16, -27 + j(4)], [28 + j(5), -9], [20, 8 + j(6)], [2, 13], [-18, 9 + j(7)]]), R[0]], [beehive_sm([[-28 + j(1), -4], [-15, -9], [0, -4], [13, -10], [28 + j(5), -7], [20, 8 + j(6)], [2, 13], [-18, 9 + j(7)]]), R[1]], [beehive_sm([[-24, -3], [-10, -14], [1, -7], [12, -13], [22, -4], [12, 6], [-10, 7]]), R[0]], [beehive_e(1, -7, 6.4, 5), C.ink], ['M-6 -12l-3 -3M0 -14l0 -4M7 -12l3 -3', C.ink, 1.6]]; }
function beehive_daisy(C, z) { var d = '', i, n = 13; for (i = 0; i < n; i++) { if (i === Math.floor(beehive_h(z) * 40)) continue; var a = i * 2 * Math.PI / n + (beehive_h(z + i) - 0.5) * 0.2, l = 20 + beehive_h(z * 2 + i) * 5, c = Math.cos(a), s = Math.sin(a) * 0.8; d += beehive_sm([[c * 5 + s * 2.6, s * 5 - c * 2.6], [c * l + s * 3.6, s * l - c * 3.6], [c * (l + 2), s * (l + 2)], [c * l - s * 3.2, s * l + c * 3.2], [c * 5 - s * 2.4, s * 5 + c * 2.4]]).replace(/^/, ''); } return [[d, C.daisy[0]], [beehive_e(0, 1, 7.4, 6), C.eye], [beehive_sm([[-6, 3], [0, 4], [6.6, 1], [4, 6], [-3, 6.6]]), C.hon[1]]]; }
// stem, head: [kind, x, y of the head, x of the foot, size, lean]
var beehive_FL = [['p', -112, 62, -126, 1.24, -10], ['d', -66, 108, -72, 1.06, 6], ['c', -86, 128, -84, 0.9, -6], ['p', -34, 82, -40, 0.84, 9], ['d', -20, 132, -28, 0.8, -4], ['b', 22, 72, 6, 1, 0], ['s', 96, 112, 92, 0.9, 6], ['d', 122, 140, 116, 0.86, 0], ['p', 166, 74, 136, 1.7, 18]];
function beehive_flower(C, f, z) { return f[0] === 'b' ? [['M0 -6C2 -26 22 -26 21 -8', C.stem, 3], [beehive_sm([[13, -8], [21, -11], [30, -7], [31, 8], [22, 18], [13, 8]]), C.stem], ['M22 -8Q26 4 22 17L26 12Q31 2 27 -7Z', C.red[0]]] : f[0] === 's' ? [[beehive_sm([[-9, -14], [10, -14], [13, -2], [5, 9], [-4, 9], [-12, -2]]), C.leaf], [beehive_sm([[2, -14], [10, -14], [13, -2], [5, 9], [1, 9], [6, -3]]), C.stem], [beehive_pg([[-14, -13], [-10, -20], [-5, -16], [0, -21], [5, -16], [11, -20], [15, -13]]), C.stem]] : f[0] === 'p' ? beehive_poppy(C, z) : f[0] === 'd' ? beehive_daisy(C, z) : [[beehive_pg([[-4, 8], [-9, -2], [-19, -9], [-12, -11], [-13, -20], [-5, -13], [0, -24], [4, -13], [13, -19], [11, -10], [19, -8], [8, -1], [4, 8]]), C.blue[0]], [beehive_pg([[-4, 8], [-7, 0], [0, -6], [7, 0], [4, 8]]), C.blue[1]], [beehive_pg([[-5, 6], [5, 6], [3, 16], [-3, 16]]), C.stem]]; }
// part 0: the sun and clouds, 1: the land, 2: the grass at the front
function beehive_clouds(C) { var sm = beehive_sm; return [[[sm(beehive_CLOUD), C.cl[0]], [sm([[-84, 8], [-44, 0], [-4, 8], [30, -2], [76, 6], [58, 8], [40, 14], [14, 9], [-30, 15], [-52, 9]]), C.cl[1]]], [[sm(beehive_CLOUD2), C.cl[1]]]]; }
function beehive_land(C) { var o = [], sm = beehive_sm, i, H = C.hill;
  o.push([sm([[-230, -14], [-150, -30], [-90, -22], [-20, -38], [60, -26], [130, -36], [230, -20], [230, 60], [-230, 60]]), H[0]], [sm([[-230, 14], [-120, -2], [-30, 12], [60, -4], [230, 10], [230, 90], [-230, 90]]), H[1]]);
  // a hedge with a gap in it, a gate off its hinge, one old oak
  o.push([sm([[-220, 14], [-190, 4], [-160, 7], [-140, 1], [-108, 6], [-88, 3], [-70, 10], [-72, 17], [-150, 20], [-220, 24]]) + sm([[-36, 14], [-20, 5], [4, 7], [20, 2], [40, 6], [44, 15], [10, 18], [-34, 19]]), H[4]], [seg(-68, 17, -66, 6) + seg(-41, 18, -40, 5) + seg(-65, 8, -43, 12) + seg(-65, 13, -43, 16.4), C.trunk, 1.8]);
  o.push([sm([[-230, 36], [-100, 20], [20, 32], [120, 18], [230, 30], [230, 120], [-230, 120]]), H[2]], ['M66 26Q74 10 70 -14L60 -28L64 -30L74 -20L82 -36L87 -34L82 -14Q82 12 92 25Q80 29 66 26Z', C.trunk], [sm([[34, -26], [28, -44], [40, -58], [44, -74], [64, -82], [78, -92], [98, -84], [112, -72], [130, -66], [134, -46], [126, -34], [108, -26], [100, -18], [84, -24], [70, -16], [58, -24], [46, -18]]), H[3]], [sm([[96, -84], [112, -72], [130, -66], [134, -46], [126, -34], [108, -26], [100, -18], [84, -24], [70, -16], [58, -24], [46, -18], [60, -34], [82, -36], [90, -50], [106, -54], [104, -70]]), H[4]], [sm([[60, 27], [92, 24], [150, 31], [180, 36], [120, 38]]), H[3]]);
  // the long grass by the door
  var g = '', a = -200; for (i = 0; a < 200; i++) { var h = beehive_h(i * 3.3), y = 128 - h * 42; g += 'M' + PT(a - 6, 205) + 'Q' + PT(a - 2, y + 40) + ' ' + PT(a + (h - 0.4) * 26, y) + 'Q' + PT(a + 8, y + 46) + ' ' + PT(a + 11, 205) + 'Z'; a += 10 + h * 13; }
  o.push([sm([[-230, 92], [-120, 78], [0, 96], [110, 84], [230, 96], [230, 220], [-230, 220]]), H[3]], [g, C.leaf]);
  return o; }
function beehive_meadow(C) { var c = beehive_clouds(C), o = [beehive_at(c[0], 74, -88, 1), beehive_at(c[1], -84, -52, 1)].concat(beehive_land(C)); beehive_FL.forEach(function (f, i) { o.push([beehive_stem(f, 0), C.stem, 3.2 * f[4]], beehive_at(beehive_flower(C, f, i + 1), f[1], f[2], f[4], 0, f[5])); }); return o; }
function beehive_stem(f, dx) { return 'M' + PT(f[3], 210) + 'Q' + PT(f[3] + (f[1] - f[3]) * 0.2, (f[2] + 210) / 2) + ' ' + PT(f[1] + dx, f[2] + 6); }

// a run of honey from (x, 0): width, length
function beehive_run(x, w, l, y) { var a = w / 2; return 'M' + PT(x - w * 1.5, y) + 'C' + PT(x - a * 1.5, y + 2) + ' ' + PT(x - a * 0.7, y + 8) + ' ' + PT(x - a * 0.66, y + l * 0.45) + 'C' + PT(x - a * 0.6, y + l * 0.7) + ' ' + PT(x - a * 1.08, y + l * 0.76) + ' ' + PT(x - a, y + l - a * 0.5) + 'C' + PT(x - a * 0.9, y + l + a * 0.5) + ' ' + PT(x + a * 0.86, y + l + a * 0.6) + ' ' + PT(x + a, y + l - a * 0.4) + 'C' + PT(x + a * 1.1, y + l * 0.78) + ' ' + PT(x + a * 0.56, y + l * 0.7) + ' ' + PT(x + a * 0.6, y + l * 0.4) + 'C' + PT(x + a * 0.7, y + 9) + ' ' + PT(x + a * 1.7, y + 3) + ' ' + PT(x + w * 1.7, y) + 'Z'; }
// the light from the door lying on the honey, in strips: middle, height, half length, thickness
function beehive_strips(G) { var rw = G.ph ? 70 : 128; return [[0, 6, 1.1, 0], [0.13, 10, 0.92, 6], [0.34, 7, 1.02, -14], [0.52, 12, 0.7, 12], [0.8, 7, 0.86, -22]].map(function (q) { return [G.vx + q[3] - (G.ph ? 0 : 20), G.py + 5 + q[0] * (G.h - G.py), rw * q[2], q[1]]; }); }
SCENES.beehive = function (W, H, dk, rnd) {
  var G = beehive_geo(W, H), C = beehive_C[dk ? 'D' : 'L'], ph = G.ph, w = G.w, h = G.h, vx = G.vx, vy = G.vy, R = G.R, live = !!ANIM, far = Lay(0), mid = Lay(0), near = Lay(0), i, j, M = [], N = [], sm = beehive_sm, pg = beehive_pg, at = beehive_at, k = dk ? 'd' : 'l', RS = R / 200;
  var open = '<g stroke-linecap="round" stroke-linejoin="round" transform="scale(' + Math.round(G.u * 10000 / beehive_K) / 10000 + ')">';
  // ---- the meadow, then the inside of the old tree with the knot hole cut in it
  M.push('<defs><linearGradient id="beehive-sky-' + k + '" x2="0" y2="1"><stop offset="0" stop-color="' + C.sky[0] + '"/><stop offset=".55" stop-color="' + C.sky[1] + '"/><stop offset="1" stop-color="' + C.sky[2] + '"/></linearGradient></defs><rect x="' + n1(vx - R * 1.1) + '" y="' + n1(vy - R * 1.1) + '" width="' + n1(R * 2.2) + '" height="' + n1(R * 1.25) + '" fill="url(#beehive-sky-' + k + ')"/>', at([[beehive_e(-92, -98, 33, 33), C.sun]].concat(live ? [] : beehive_meadow(C)), vx, vy, RS));
  M.push([beehive_r(-10, -10, w + 20, h + 20) + G.door(1, true), C.wall]);
  // grain runs away from us, towards the hole
  var g1 = '', g2 = ''; for (i = 0; i < (ph ? 16 : 30); i++) { var a = (ph ? -1.35 + 0.95 * i / 16 : -0.62 + 1.3 * i / 30) + (beehive_h(i) - 0.5) * 0.06, s0 = 0.35 + beehive_h(i + 40) * 0.5, s1 = s0 + 0.4 + beehive_h(i + 80) * 0.9, a2 = a + (beehive_h(i + 9) - 0.5) * 0.05, p = [G.P(a, s0), G.P(a2, (s0 + s1) / 2), G.P(a, s1)]; if (i % 5 === 2) g2 += 'M' + PT(p[0][0], p[0][1]) + 'Q' + PT(p[1][0] + 8, p[1][1] - 6) + ' ' + PT(p[2][0], p[2][1]) + 'L' + PT(G.P(a + 0.05, s1 + 0.1)[0], G.P(a + 0.05, s1 + 0.1)[1]) + 'Q' + PT(p[1][0] + 4, p[1][1] + 8) + ' ' + PT(p[0][0], p[0][1]) + 'Z'; else g1 += 'M' + PT(p[0][0], p[0][1]) + 'Q' + PT(p[1][0], p[1][1]) + ' ' + PT(p[2][0], p[2][1]); }
  M.push([g2, C.wallB], [g1, C.grain, 2]);

  // ---- the comb: which cell holds what
  var L = beehive_cells(G), take = function (kind, x, y, r0, r1, room) { var c = beehive_near(L, x, y, r0, r1); if (c) { c.kind = room ? 'room' : kind; c.room = room; } return c; }, rooms = [], o = {inn: [], rim: [], lip: [], line: [], bare: [], gap: G.gap};
  var P = ph ? [['lib', 0.16, 0.655, 50], ['bed', 0.82, 0.6, 50], ['pan', 0.24, 0.85, 70]] : [['pan', vx - 650, 600, 120], ['lib', vx - 408, 606, 80], ['bed', vx - 482, 418, 80]];
  P.forEach(function (q) { var c = take('', ph ? q[1] * w : q[1], ph ? q[2] * h : q[2], q[3], 999, q[0]); if (c) rooms.push(c); });
  var roy = take('', ph ? w * 0.86 : vx + 416, ph ? h * 0.79 : 606, ph ? 60 : 80, 999, 'roy'); if (roy) rooms.push(roy);
  // the dance floor: capped cells just inside the door, where the sun falls
  var fl = beehive_floor(G); L.forEach(function (c) { if (!c.kind && Math.hypot((c.x - fl[0]) / fl[3], (c.y - fl[1]) / fl[4]) < 1) { c.kind = 'cap'; c.h = 0.1 + c.h * 0.24; } });
  // the grubs lie together, low down near the warmth; pollen is kept beside them
  (ph ? [[0.24, 0.55], [0.1, 0.62], [0.9, 0.55]] : [[vx - 140, 640], [vx - 50, 570], [vx - 150, 540]]).forEach(function (q) { take('larva', ph ? q[0] * w : q[0], ph ? q[1] * h : q[1], ph ? 34 : 44, ph ? 72 : 76); });
  take('half', ph ? 0 : 20, ph ? h * 0.5 : 330, ph ? 40 : 90);
  // where the foragers bring their pollen, and the cells filled while you watch
  var bins = (ph ? [[vx - 112, vy + 66], [vx + 116, vy + 116]] : [[vx - 304, vy + 106], [vx + 268, vy + 178]]).map(function (q) { var c = take('pol', q[0], q[1], ph ? 24 : 40); return c ? [(c.x - vx) / R, (c.y - vy) / R] : null; });
  var fill = []; (ph ? [[70, vy - 96, 0.7], [50, vy + 20, 0.4], [w - 40, vy + 96, 0.86], [22, vy + 290, 0.55]] : [[vx - 350, 330, 0.62], [vx - 266, 590, 0.3], [vx - 270, 70, 0.8], [vx + 214, 520, 0.94], [vx - 250, 250, 0.45]]).forEach(function (q) { var c = take('fill', q[0], q[1], ph ? 24 : 40, ph ? 90 : 116); if (c) { fill.push([c.k, c.i]); c.lv = q[2]; if (!live) c.kind = 'honey'; } });
  L.forEach(function (c) { if (c.kind || c.age > 1) return; var up = -Math.sin(c.a), q = beehive_h(c.z + 90), low = Math.hypot(c.x - (vx - (ph ? 0 : 150)), c.y - (vy + (ph ? 250 : 290))) / (ph ? 130 : 190);
    c.lv = 1; if (low < 1.15) c.kind = q > 0.45 ? 'pol' : ''; else if (up > 0.05 && q > 0.3) c.kind = 'cap'; else if (q > 0.82) c.kind = 'cap'; else if (q > 0.36) c.kind = 'honey'; else if (q > 0.2) { c.kind = 'honey'; c.lv = 0.25 + 0.5 * beehive_h(c.z + 77); } });
  var sh = ''; L.forEach(function (c) { if (c.q > 0.3 && c.age < 3) sh += pg(beehive_mv(c.P(1.02), c.r * 0.16, c.r * 0.24)); }); M.push([sh, C.wallB]);
  L.forEach(function (c) { beehive_draw(o, c, C); });
  var srt = function (l) { var m = {}, q = []; l.forEach(function (it) { var key = it[1] + (it[2] || 0); if (!m[key]) q.push(m[key] = [it[0], it[1], it[2]]); else m[key][0] += it[0]; }); return q; };
  M = M.concat(o.bare); o.inn.forEach(function (l) { M = M.concat(srt(l)); }); rooms.forEach(function (c) { M.push(beehive_room(c.room, c, C, dk)); }); M = M.concat(srt(o.rim), srt(o.lip), srt(o.line));
  // wax the bees have bridged from comb to wood, and a cup for raising a queen, hanging like a peanut
  var gp = G.gap; L.forEach(function (c) { if (c.age !== 2) return; var g = c.P(1), aw = Math.atan2(gp[1] - c.y, gp[0] - c.x); for (j = 0; j < 6; j++) { var p = g[j], q = g[(j + 1) % 6], mx = lerp(p[0], q[0], 0.4), my = lerp(p[1], q[1], 0.4), ma = Math.atan2(my - c.y, mx - c.x), hh = beehive_h(c.z * 2 + j); if (Math.cos(ma - aw) < 0.55 || hh < 0.42 || L.some(function (d) { return d !== c && Math.hypot(d.x - 2 * mx + c.x, d.y - 2 * my + c.y) < c.r; })) continue;
      var f = c.r * (0.4 + hh * 0.5), b = c.r * 0.34, fg = [[-c.r * 0.1, -b], [f * 0.16, -b * 0.72], [f * 0.5, -b * 0.2], [f * 0.82, -b * 0.34], [f * 1.12, -b * 0.8], [f * 0.98, -b * 0.1], [f * 1.2, b * 0.3], [f * 0.84, b * 0.24], [f * 0.52, b * 0.16], [f * 0.2, b * 0.86], [-c.r * 0.1, b * 1.2]];
      M.push(at([[sm(beehive_mv(fg, 0, c.r * 0.1)), C.wallB]], mx, my, 1, 0, ma * 57.3), at([[sm(fg), beehive_mix(C.pale, c.t)], [sm([[f * 0.1, b * 0.5], [f * 0.5, 0], [f * 0.9, b * 0.1], [f * 1.2, b * 0.3], [f * 0.84, b * 0.24], [f * 0.52, b * 0.16], [f * 0.2, b * 0.86], [-c.r * 0.1, b * 1.2]]), mix(C.pale[1], C.wax[2], 0.4)]], mx, my, 1, 0, ma * 57.3)); } });
  M.push(at([[sm([[-17, -8], [17, -9], [20, 14], [15, 34], [17, 52], [8, 66], [-7, 66], [-16, 52], [-13, 34], [-20, 14]]), C.wax[2]], [sm([[-15, -8], [10, -9], [12, 14], [7, 34], [9, 52], [3, 63], [-7, 64], [-15, 52], [-12, 34], [-18, 14]]), C.wax[1]], ['M-12 4l5 3M-2 2l6 4M-13 17l6 2M-1 14l7 3M-8 28l5 3M-9 42l6 2M1 46l5 -2M-6 55l5 2', C.wax[2], 1.8], [beehive_e(1, 63, 6, 3.4), C.wood[2]]], ph ? w - 72 : gp[0] - 142, ph ? gp[1] - 68 : 150, ph ? 0.5 : 0.94, 0, 4));
  // hatching where the light does not get to
  var ht = ''; L.forEach(function (c) { if (c.age > 1 || c.t < 0.45 || c.r < 30 || beehive_h(c.z + 33) < 0.5) return; var g = c.P(0.95), n = 5, b = Math.floor(beehive_h(c.z + 34) * 6), p = g[b], q = g[(b + 1) % 6], z = g[(b + 2) % 6]; for (j = 0; j < n; j++) { var u = 0.1 + j * 0.13, l = 0.03 + 0.05 * beehive_h(c.z + j); ht += seg(lerp(q[0], p[0], u), lerp(q[1], p[1], u), lerp(lerp(q[0], z[0], u * 0.5), lerp(q[0], p[0], u), 0.7 - l), lerp(lerp(q[1], z[1], u * 0.5), lerp(q[1], p[1], u), 0.7 - l)); } }); M.push([ht, C.hatch, 1.3]);

  // ---- the worn lip of the hole, patched with resin, and the sun lying across the wall below it
  M.push([G.door(1.13) + G.door(1, true), C.lip[0]], [G.door(1.05) + G.door(1, true), C.lip[1]]);
  var A = function (a, m) { return [vx + Math.cos(a) * R * m, vy + Math.sin(a) * R * m]; }, arc = function (a0, a1, m0, m1, z) { var p = [], n = 9; for (j = 0; j <= n; j++) { var a = lerp(a0, a1, j / n); p.push(A(a, m1 + (beehive_h(z + j) - 0.5) * 0.05)); } for (j = n; j >= 0; j--) p.push(A(lerp(a0, a1, j / n), m0 + (beehive_h(z + j + 20) - 0.5) * 0.02 + (j === 0 || j === n ? 0.05 : 0))); return sm(p); };
  // resin the bees have packed into the gaps: thick in the middle, thin at its ends, a run or two down the wood
  var resin = function (a0, a1, m0, m1, z) { var p = [], n = 10, mm = (m0 + m1) / 2, e = function (j) { return Math.pow(Math.sin(Math.PI * (j + 0.4) / (n + 0.8)), 0.6); }; for (j = 0; j <= n; j++) p.push(A(lerp(a0, a1, j / n), mm + (m1 - mm) * e(j) * (0.75 + 0.5 * beehive_h(z * 7 + j)))); for (j = n; j >= 0; j--) p.push(A(lerp(a0, a1, j / n), mm + (m0 - mm) * e(j) * (0.6 + 0.6 * beehive_h(z * 9 + j)))); return sm(p); };
  M.push([arc(-2.7, -0.5, 1.05, 1.13, 7), C.lip[2]], [arc(-2.5, -0.9, 1.0, 1.045, 8), C.lip[0]], [resin(2.25, 3.3, 0.955, 1.13, 3), C.res[0]], [resin(2.4, 3.2, 1.05, 1.13, 4), C.res[1]], [resin(-0.34, 0.1, 0.975, 1.12, 5), C.res[0]], [resin(-0.24, 0.06, 1.06, 1.12, 6), C.res[1]]);
  M.push([seg(A(-1.9, 1.06)[0], A(-1.9, 1.06)[1], A(-1.86, 1.2)[0], A(-1.86, 1.2)[1]) + seg(A(1.1, 1.02)[0], A(1.1, 1.02)[1], A(1.13, 1.12)[0], A(1.13, 1.12)[1]) + seg(A(1.75, 1.03)[0], A(1.75, 1.03)[1], A(1.72, 1.1)[0], A(1.72, 1.1)[1]), C.lip[2], 2]);
  var pa = []; for (i = 0; i < 18; i++) { var q = i * Math.PI / 9; pa.push([fl[0] + fl[3] * (Math.cos(q) * 1.02 + Math.sin(q) * 0.16) * (1 + 0.02 * Math.sin(q * 5)), fl[1] + fl[4] * 1.04 * Math.sin(q)]); }
  M.push([sm(pa), C.lite]);

  // ---- the pool of honey on the floor
  var pt = [], x; for (i = 0; i <= 14; i++) { x = lerp(-20, w + 20, i / 14); pt.push([x, G.pool(x) + (beehive_h(i + 4) - 0.5) * 3]); }
  var pool = sm(pt, true) + 'L' + PT(w + 20, h + 20) + 'L-20 ' + n1(h + 20) + 'Z', Q = [];
  Q.push([pool, C.pool[1]], [sm(pt.map(function (p) { return [p[0], p[1] + (ph ? 40 : 34) + 7 * Math.sin(p[0] * 0.013)]; }), true) + 'L' + PT(w + 20, h + 20) + 'L-20 ' + n1(h + 20) + 'Z', C.pool[2]]);
  // the door in it, broken into strips
  var strips = beehive_strips(G); if (!live) strips.forEach(function (q) { var c = q[0], y = q[1], a = q[2], t = q[3]; Q.push([sm([[c - a, y + 1], [c - a * 0.4, y - t / 2], [c + a * 0.5, y - t / 2 + 1.4], [c + a, y + 0.6], [c + a * 0.44, y + t / 2], [c - a * 0.5, y + t / 2 - 1]]), C.poolA]); });
  Q.push([sm(pt.map(function (p) { return [p[0], p[1] + 1.6]; }), true), C.poolA, 2.6], [sm(pt, true), C.poolB, 1.6]);
  N = N.concat(Q);

  // ---- the queen's balcony, built out from the comb
  var qx = ph ? w * 0.8 : vx + 420, qy = ph ? h - 92 : 726, qs = ph ? 0.74 : 1, bal = [], back = [];
  back.push([sm([[-112, -4], [-60, -13], [30, -15], [100, -8], [114, 2], [70, 9], [-70, 10]]), C.wax[1]]);
  bal.push([sm([[-114, 0], [-64, 9], [40, 10], [114, 1], [108, 20], [64, 30], [30, 52], [-6, 60], [-36, 46], [-66, 32], [-106, 20]]), C.wax[1]], [sm([[30, 10], [114, 1], [108, 20], [64, 30], [30, 52], [-6, 60], [-20, 54], [30, 38], [40, 22]]), C.wax[2]], [sm([[-114, 0], [-64, 9], [40, 10], [114, 1], [112, 8], [44, 17], [-64, 16], [-112, 8]]), C.wax[3]]);
  [-101, -80, -57, -35, -9, 14, 38, 63, 84, 102].forEach(function (x, i) { var v = 5 * Math.sqrt(Math.max(0, 1 - x * x / 13000)) + 3, t = (beehive_h(i + 3) - 0.5) * 4, f = i === 7 ? 0.55 : 1; bal.push([sm([[x - 4, v], [x - 2.4 + t * 0.3, v - 10 * f], [x - 5 + t, v - 20 * f], [x - 2.6 + t, v - 38 * f], [x + 3 + t, v - 38 * f], [x + 5 + t, v - 20 * f], [x + 2.6 + t * 0.3, v - 10 * f], [x + 4, v]]), i > 5 ? C.wax[1] : C.wax[0]]); });
  bal.push([sm([[-112, -36], [-64, -28], [40, -26], [110, -35], [111, -29], [42, -19], [-64, -21], [-113, -30]]), C.wax[0]], [sm([[-112, -31], [-64, -24], [42, -22], [110, -31], [111, -28], [42, -18], [-64, -20], [-112, -28]]), C.wax[2]], [beehive_run(-52, 11, 34, 12) + beehive_run(66, 8, 22, 12), C.hon[0]]);
  N.push(at(back, qx, qy, qs));
  if (!live) { var qn = beehive_queen(C); N.push(at([at(qn.far, qn.hf[0], qn.hf[1], 1), at(qn.near, qn.hn[0], qn.hn[1], 1)].concat(qn.body, qn.open, qn.arm2, [at(qn.arm, qn.ha[0], qn.ha[1], 1, 0, -14)]), qx, qy, qs)); }

  // ---- honey running down from the comb overhead
  var D = ph ? [[62, 17, 66], [96, 9, 32], [w - 40, 12, 40]] : [[128, 30, 132], [186, 15, 58], [392, 20, 84], [vx + 300, 11, 40]], dr = '', dh = '', ds = '';
  D.forEach(function (d) { dr += beehive_run(d[0], d[1], d[2], -4); dh += beehive_run(d[0] - d[1] * 0.12, d[1] * 0.5, d[2] - d[1] * 0.36, -4); });
  var top = ph ? [[-10, -10], [-10, 12], [24, 9], [62, 13], [104, 8], [150, 3], [190, -10]] : [[-10, -10], [-10, 18], [60, 12], [128, 20], [220, 13], [300, 6], [392, 15], [470, 5], [540, -10]];
  var hang = [[dr + sm(top), C.honB[0]], [dh, C.hon[0]]];

  if (ANIM) { ANIM.dk = dk; ANIM.fill = fill; ANIM.rooms = rooms.map(function (c) { return [c.room, c.x, c.y, c.r]; }); ANIM.q = [qx, qy, qs]; ANIM.bal = bal; ANIM.bins = bins; ANIM.D = D; ANIM.skip = L.filter(function (c) { return c.kind === 'room' || c.kind === 'larva' || c.age > 1; }).map(function (c) { return c.k + '.' + c.i; }); }
  var top2 = []; if (!live) { top2.push(at(bal, qx, qy, qs)); beehive_still(top2, G, C, dk); }
  N = N.concat(top2, hang);
  mid.raw = open + beehive_svg(M) + '</g>'; near.raw = open + beehive_svg(N) + '</g>';
  return {sky: C.wall, far: far, bg: C.wall, mid: mid, near: near};
};
// the dance floor: its middle, the dancers' size, how far it reaches
function beehive_floor(G) { return G.ph ? [G.vx - 24, G.vy + 212, 0.62, 108, 58] : [G.vx + 118, G.vy + 306, 0.86, 176, 78]; }
var beehive_DANCE = [[{view: 'top', f: 1.02, z: 4}, 0, 0, 1, 14], [{view: 'top', f: 1.16, z: 6, dark: 1}, -74, 22, 0.98, 62], [{view: 'top', f: 0.9, z: 8, old: 1}, 72, 40, 0.86, -38]];
// a chain of bees hanging from the new comb, holding on by their feet: [x, y, turn] for each, sw swings it
function beehive_chain(G, sw) { var s = G.ph ? 0.4 : 0.6, x = G.ph ? G.w - 34 : G.w - 78, y = G.ph ? G.vy - 186 : 122, a = 0.08, o = [], i; for (i = 0; i < (G.ph ? 3 : 4); i++) { var r = a + (beehive_h(i + 5) - 0.5) * 0.36 + sw * (i + 1); o.push([x + Math.sin(-r) * 66 * s, y + Math.cos(r) * 66 * s, r * 57.3, s]); x += Math.sin(-r) * 120 * s; y += Math.cos(r) * 120 * s; } return o; }
var beehive_HANG = [{view: 'top', f: 1, z: 11, hang: 1}, {view: 'top', f: 1.12, z: 12, hang: 1, dark: 1}, {view: 'top', f: 0.92, z: 13, hang: 1}, {view: 'top', f: 1.04, z: 14, hang: 1, old: 1, eye: 'shut'}];
function beehive_still(N, G, C, dk) { var r = beehive_floor(G), ph = G.ph; beehive_DANCE.forEach(function (d) { N.push(beehive_beeAt(C, dk ? Object.assign({}, d[0], {eye: 'shut'}) : d[0], r[0] + d[1] * r[2], r[1] + d[2] * r[2], r[2] * d[3], 1, d[4], dk ? 22 : -8)); });
  beehive_chain(G, 0).forEach(function (q, i) { N.push(beehive_beeAt(C, beehive_HANG[i], q[0], q[1], q[3], 1, q[2], 24)); });
  if (dk) [[-0.36, 0.955, 0.52, 1], [0.05, 1, 0.46, 1]].forEach(function (q, i) { N.push(beehive_beeAt(C, {view: 'fly', f: 0.95 + i * 0.12, z: 20 + i, dark: i}, G.vx + q[0] * G.R, G.vy + G.R * q[1] - 34 * q[2] * (ph ? 0.7 : 1), q[2] * (ph ? 0.7 : 1), q[3], -4, 16)); });
  else { // one coming in with pollen on her legs, one on her way out
    N.push(beehive_beeAt(C, {view: 'fly', f: 1.05, z: 2, pol: 1}, ph ? G.w * 0.24 : G.vx - 268, ph ? G.vy + 60 : 236, ph ? 0.62 : 0.92, -1, 8, 10));
    N.push(beehive_beeAt(C, {view: 'fly', f: 0.9, z: 7, old: 1, dark: 1}, ph ? G.vx + 40 : G.vx + 60, ph ? G.vy + 20 : G.vy + 40, ph ? 0.3 : 0.44, 1, -12, 0)); } }
