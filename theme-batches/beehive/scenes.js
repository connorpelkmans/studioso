// -- batch beehive scenes
// Honey Hive: the inside of a hive in an old tree, looking out through the knot hole. A honeycomb is wound round the hole, so the cells grow
// as they come towards us. It is laid out the way bees do it: grubs and closed cells low down by the way in, pollen round them, honey above.
// ---------- drawing helpers. A picture is a list of [path, fill] or [path, stroke, width], painted in order. Every filled shape winds the same way ----------
function beehive_area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }
function beehive_pg(p) { return poly(beehive_area(p) < 0 ? p.slice().reverse() : p); }
function beehive_e(x, y, rx, ry) { rx = Math.round(rx * beehive_K) / beehive_K; ry = Math.round(ry * beehive_K) / beehive_K; return rx <= 0 || ry <= 0 ? '' : 'M' + PT(x - rx, y) + 'a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(2 * rx) + ' 0a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(-2 * rx) + ' 0Z'; }
function beehive_o(x, y, r) { return beehive_e(x, y, r, r); }
function beehive_r(x, y, w, h) { return 'M' + PT(x, y) + 'h' + n1(w) + 'v' + n1(h) + 'h' + n1(-w) + 'Z'; }
// a smooth closed or open curve through points
function beehive_sm(p, open) { var n = p.length, o = 'M' + PT(p[0][0], p[0][1]), i, g = function (k) { return open ? p[Math.max(0, Math.min(n - 1, k))] : p[(k + n) % n]; };
  for (i = 0; i < (open ? n - 1 : n); i++) { var a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    o += (i ? 'S' : 'C' + PT(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6) + ' ') + PT(c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6) + ' ' + PT(c[0], c[1]); }
  return o + (open ? '' : 'Z'); }
// path text in its shortest form: every step relative, in whole thirds of a unit, so a full picture stays light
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
// the part of a convex shape p that lies inside the convex shape c
function beehive_clip(p, c) { var i, j, o = p, s = beehive_area(c) > 0 ? 1 : -1; for (i = 0; i < c.length && o.length; i++) { var a = c[i], b = c[(i + 1) % c.length], n = [], D = function (q) { return s * ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])); };
    for (j = 0; j < o.length; j++) { var q = o[j], r = o[(j + 1) % o.length], x = D(q), y = D(r); if (x >= 0) n.push(q); if (x * y < 0) n.push([lerp(q[0], r[0], x / (x - y)), lerp(q[1], r[1], x / (x - y))]); } o = n; } return o; }
function beehive_below(p, y) { return beehive_clip(p, [[-9999, y], [9999, y], [9999, 9999], [-9999, 9999]]); }
function beehive_above(p, y) { return beehive_clip(p, [[-9999, -9999], [9999, -9999], [9999, y], [-9999, y]]); }
// a polygon with its corners rounded; rev winds it the other way, to cut a hole
function beehive_rnd(p, q, rev) { var n = p.length, o = '', i, a = beehive_area(p) < 0 ? p.slice().reverse() : p; if (rev) a = a.slice().reverse(); for (i = 0; i < n; i++) { var b = a[i], z = a[(i + n - 1) % n], c = a[(i + 1) % n]; o += (i ? 'L' : 'M') + PT(lerp(b[0], z[0], q), lerp(b[1], z[1], q)) + 'Q' + PT(b[0], b[1]) + ' ' + PT(lerp(b[0], c[0], q), lerp(b[1], c[1], q)); } return n ? o + 'Z' : ''; }
function beehive_mv(p, x, y) { return p.map(function (q) { return [q[0] + x, q[1] + y]; }); }
// a round coat of fur: short soft tufts
function beehive_fur(x, y, rx, ry, n, q) { var p = [], i; for (i = 0; i < n * 2; i++) { var a = i * Math.PI / n, r = i & 1 ? 1 : 1 + (q || 0.13); p.push([x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]); } return beehive_sm(p); }

// ---------- the inks. Pairs run [by the hole, far from it] ----------
var beehive_C = {
  L: {wall: '#E5AA3A', shade: 'rgba(160,88,8,0.26)', rim: ['#FFFAEA', '#F3CD6C'], hi: ['#FFFFFF', '#F6D67E'], sh: ['#E9BA5A', '#EABA4C'], walA: ['#F3BE50', '#E0992A'], walB: ['#D08619', '#BC6F0D'], bot: [['#E4A030', '#D28818'], ['#DA9223', '#C97E12'], ['#CE861A', '#C1750E']],
    hon: ['#FFBE28', '#E89A10'], honB: ['#E6980F', '#CE800A'], honA: ['#FFE795', '#FFC94E'], cap: ['#FFE9A6', '#F1C14C'], capA: ['#FFF9E2', '#F6CD68'], capB: ['#E9BC54', '#E8B544'], bro: ['#F0BA52', '#D99A2C'], broA: ['#F9D583', '#E7B148'], broB: ['#CC8E2E', '#B4741A'],
    pol: [['#F58B24', '#D66C10', '#FFB259'], ['#FFD93A', '#E6B214', '#FFEE8C'], ['#EE6A45', '#CB4A2A', '#F9977A'], ['#5BA8E0', '#3A86C2', '#93CBF3']], grub: ['#FFFFFF', '#EBDDB8', '#CDB27A'],
    lip: ['#E2A24A', '#F6CD84', '#B9752A', '#CB8A36'], sky: ['#4BA3E0', '#C3E6F8'], sun: '#FFF7D2', cl: ['#FFFFFF', '#D8ECF8'], far: ['#A9CFDF', '#8FC6B4'], fart: '#68B091', field: '#F7DE62', hill: ['#86CC74', '#66B856', '#45A04A'], hilB: '#54A84B', hedge: ['#3E9350', '#2F7C46'], tree: ['#2F7E46', '#46994F', '#6BB95C'], trunk: ['#8D6240', '#6E4A30'], water: ['#6FC0EC', '#B5E1F8'], house: ['#FFFFFF', '#CFE0EE'], roof: ['#4C8FC8', '#38719F'], win: '#3F7CAE', door: '#E2503A',
    stem: '#2F8243', leaf: ['#3F9A48', '#5DB554'], red: ['#EF4B32', '#C93320', '#FF7A5C'], daisy: ['#FFFFFF', '#D5E3F0'], eye: ['#FFC52E', '#E59A12'], blue: ['#3E78D8', '#2A59B0'],
    bee: ['#FFC02E', '#E2921A', '#FFE08A'], fur: ['#F2AE38', '#CE8420', '#FFD98C'], band: '#43291C', head: '#7D4A22', ink: '#2B1A15', wing: ['rgba(255,255,255,0.88)', 'rgba(205,230,246,0.9)', '#9CC3DC'], glint: '#FFFFFF',
    pool: ['#FBB626', '#E0920E', 'rgba(184,96,0,0.26)'], poolA: '#FFE896', wood: ['#D08A4C', '#A9672F', '#7F4A22'], paper: ['#FFFFFF', '#DCE8F1'], rm: ['#7CBCE4', '#5CA2D0'], flo: ['#E0A45C', '#C08440'], books: ['#E8533A', '#3F7CC0', '#FFC32E', '#FFFFFF', '#3F9A5C', '#2B4C86'], chair: ['#EA553C', '#C23A26', '#F57F66'], lamp: '#FFF6CE'},
  D: {wall: '#0E1538', shade: 'rgba(5,8,32,0.42)', rim: ['#364276', '#161C3F'], hi: ['#8292D2', '#222B58'], sh: ['#253060', '#131A3D'], walA: ['#2A356E', '#161E49'], walB: ['#11173C', '#0A0E28'], bot: [['#1C2454', '#10163A'], ['#171E48', '#0D1232'], ['#131940', '#0B0F2C']],
    hon: ['#DA9A2C', '#A2681A'], honB: ['#A4691A', '#7A4C14'], honA: ['#FFDD88', '#C58F36'], cap: ['#283161', '#161E42'], capA: ['#354076', '#1B234C'], capB: ['#1D2650', '#131939'], bro: ['#3E3F72', '#282A55'], broA: ['#4F5086', '#323562'], broB: ['#292B56', '#1A1D42'],
    pol: [['#C0713A', '#8D4E2C', '#DB945C'], ['#CFA83E', '#97772E', '#E6C870'], ['#AE5650', '#7B3A42', '#CB7A70'], ['#4B7CC2', '#335894', '#7BA5E0']], grub: ['#D6DEF9', '#99A6D9', '#6D7ABA'],
    lip: ['#303B70', '#5262A0', '#151C44', '#2E3A6E'], sky: ['#090E2E', '#23326A'], sun: '#FFF4D0', cl: ['#48599E', '#34437F'], far: ['#263570', '#202E63'], fart: '#192555', field: '#2A3970', hill: ['#1C2A5C', '#16224E', '#101A40'], hilB: '#131E46', hedge: ['#142049', '#0E173A'], tree: ['#0E1739', '#17244F', '#243468'], trunk: ['#0D1534', '#0A102A'], water: ['#3F589F', '#94A9E2'], house: ['#6F7EB6', '#4B588E'], roof: ['#2D3C74', '#212D5C'], win: '#FFD66E', door: '#FFC65C',
    stem: '#0E1A40', leaf: ['#132152', '#1B2C64'], red: ['#A4434E', '#74303F', '#C4666C'], daisy: ['#D3DDFB', '#94A2D8'], eye: ['#E2AC3E', '#A9792A'], blue: ['#5C80DA', '#3F5DAF'],
    bee: ['#F0B038', '#BE7E22', '#FFD27A'], fur: ['#DC9C36', '#A66E24', '#F4C678'], band: '#2C2244', head: '#604A72', ink: '#17122E', wing: ['rgba(205,218,255,0.8)', 'rgba(140,160,220,0.8)', '#6F82C4'], glint: '#FFFFFF',
    pool: ['#CF922B', '#33284F', 'rgba(16,14,56,0.3)'], poolA: '#FFDD8A', wood: ['#A96C3C', '#7E4C28', '#55321C'], paper: ['#FFF1CC', '#E3C68E'], rm: ['#FFD07A', '#EDAA4A'], flo: ['#C98A44', '#9C642C'], books: ['#C74634', '#3E6CB0', '#EFAE2C', '#FFF1CC', '#3E8459', '#2A3F78'], chair: ['#C84634', '#962F28', '#E57A5C'], lamp: '#FFFBE4'}
};
function beehive_mix(p, t) { return mix(p[0], p[1], Math.round(t * 5) / 5); }

// ---------- where everything stands: G.u pixels to a unit, the knot hole's middle at (vx, vy), R its radius. n cells to a ring, each ring
// exp(rs) times bigger than the last, so every cell is a true hexagon however near it is ----------
function beehive_geo(W, H) { var ph = H > W, u = ph ? Math.min(W / 390, H / 740) : H / 800, w = W / u, h = H / u, G = {ph: ph, u: u, w: w, h: h, n: 16}; G.dw = Math.PI * 2 / G.n; G.rs = G.dw * Math.sqrt(3) / 2; G.e = G.dw / Math.sqrt(3);
  if (ph) { G.vx = w * 0.56; G.vy = Math.round(h * 0.315); G.R = 122; G.s0 = 0.3; G.k0 = -1; G.py = h - 104; G.pd = 20; }
  else { G.vx = Math.round(Math.max(w * 0.58, w - 540)); G.vy = 326; G.R = 208; G.s0 = -0.118; G.k0 = 0; G.py = 716; G.pd = 34; }
  // a point of the wall: a round the hole, s out from it (in logarithms), d into the wall
  G.P = function (a, s, d) { var r = G.R * Math.exp(s) * (1 + (d || 0) * 0.5); return [G.vx + r * Math.cos(a), G.vy + r * Math.sin(a)]; };
  G.far = Math.log(Math.hypot(Math.max(G.vx, w - G.vx), Math.max(G.vy, h - G.vy)) / G.R);
  // the honey's edge against the wall
  G.pool = function (x) { var q = (x - G.vx) / (ph ? 330 : 900); return G.py + G.pd * q * q; };
  return G; }
// cell i of ring k: its middle, half its width r, how far from the hole it is t, and its outline shrunk to m at depth d
function beehive_cell(G, k, i) { var a = (i + (k & 1 ? 0.5 : 0)) * G.dw, s = G.s0 + k * G.rs, c = G.P(a, s), r = G.R * Math.exp(s), z = k * 37 + i;
  return {k: k, i: i, a: a, x: c[0], y: c[1], r: r * G.dw / 2, t: Math.max(0, Math.min(1, (s - 0.12) / (G.far - 0.62))), z: z, h: beehive_h(z), P: function (m, d, dy) { for (var o = [], j = 0; j < 6; j++) { var q = Math.PI / 6 + j * Math.PI / 3; o.push(G.P(a + Math.cos(q) * G.e * m, s + Math.sin(q) * G.e * m + (dy || 0) * G.e, d)); } return o; }}; }
function beehive_cells(G) { var o = [], k, i; for (k = G.k0; k < 9; k++) for (i = 0; i < G.n; i++) { var c = beehive_cell(G, k, i), b = c.r * 1.2; if (c.x < -b || c.x > G.w + b || c.y < -b || c.y > G.h + b || c.y - b > G.pool(c.x) + 8 || Math.hypot(c.x - G.vx, c.y - G.vy) < G.R * 1.02) continue; o.push(c); } return o; }
function beehive_near(L, x, y, r0, r1) { var b = null, m = 1e9; L.forEach(function (c) { var d = Math.hypot(c.x - x, c.y - y); if (!c.kind && d < m && c.r > (r0 || 0) && c.r < (r1 || 999)) { m = d; b = c; } }); return b; }

// ---------- one cell. o collects its paths by layer: inn (what is inside), rim, lip. The light comes from the hole ----------
var beehive_M = 0.87;
function beehive_draw(o, c, C) { var t = c.t, M = beehive_mix, n0 = 0, I = {push: function () { for (var i = 0; i < arguments.length; i++) { (o.inn[n0] = o.inn[n0] || []).push(arguments[i]); n0++; } }}, pg = beehive_pg, cl = beehive_clip, j, m1 = beehive_M, hole = c.P(m1), lip = c.P(m1 - 0.07), bk = c.P(m1 - 0.1, 0.2);
  if (c.kind !== 'room') {
    // the three slopes a cell's floor is made of, meeting in the middle, then its walls: the far one has the light on it
    var m = [0, 0]; bk.forEach(function (p) { m[0] += p[0] / 6; m[1] += p[1] / 6; });
    if (!c.kind || c.lv < 1 || c.kind === 'larva' || c.kind === 'egg') { for (j = 0; j < 3; j++) I.push([pg(cl([m, bk[(j * 2 + 1) % 6], bk[(j * 2 + 2) % 6], bk[(j * 2 + 3) % 6]], lip)), M(C.bot[j === 0 ? 0 : j === 1 ? 2 : 1], t)]);
      for (j = 0; j < 6; j++) { var q = cl([lip[j], lip[(j + 1) % 6], bk[(j + 1) % 6], bk[j]], lip), l = Math.sin(Math.PI / 6 + (j + 0.5) * Math.PI / 3); if (q.length > 2) I.push([pg(q), l > 0.6 ? M(C.walA, t) : l > -0.6 ? mix(M(C.walB, t), M(C.walA, t), 0.4) : M(C.walB, t)]); } }
    var f = {honey: beehive_honey, cap: beehive_cap, brood: beehive_cap, half: beehive_half, pol: beehive_pollen, larva: beehive_larva}[c.kind]; if (f) f(I, c, C); }
  o.rim.push([pg(c.P(1.015)) + beehive_rnd(hole, 0.12, true), M(C.rim, t)]);
  // the bevel round the mouth: lit away from the hole, shaded towards it
  var side = function (l, k) { o.lip.push([pg(l.map(function (j) { return hole[j % 6]; }).concat(l.slice().reverse().map(function (j) { return lip[j % 6]; }))), k]); };
  side([2, 3], mix(M(C.hi, t), M(C.sh, t), 0.5)); side([5, 6], mix(M(C.hi, t), M(C.sh, t), 0.5)); side([0, 1, 2], M(C.hi, t)); side([3, 4, 5], M(C.sh, t)); }
// honey up to the level lv (0 to 1), level however the cell is turned
function beehive_honey(I, c, C) { var lv = c.lv, L = c.P(beehive_M - 0.07, 0.02), M = beehive_mix, ys = L.map(function (q) { return q[1]; }), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys), y = lerp(y1, y0, lv), pg = beehive_pg, b = beehive_clip(beehive_below(L, y), c.P(beehive_M - 0.05)), r = c.r;
  if (b.length < 3) return; I.push([pg(b), M(C.honB, c.t)], [pg(beehive_clip(c.P(0.76, 0, -0.12), b)), M(C.hon, c.t)]);
  if (lv < 1) I.push([pg(beehive_clip(beehive_above(b, y + r * 0.1), b)), M(C.honA, c.t)]);
  else if (c.h > 0.25) { var a = c.a + 0.35, x = c.x - Math.cos(a) * r * 0.5, yy = c.y - Math.sin(a) * r * 0.5, s = Math.sin(a), k = Math.cos(a), l = r * 0.27; I.push(['M' + PT(x - s * l, yy + k * l) + 'Q' + PT(x - k * r * 0.13, yy - s * r * 0.13) + ' ' + PT(x + s * l, yy - k * l) + 'Q' + PT(x + k * r * 0.02, yy + s * r * 0.02) + ' ' + PT(x - s * l, yy + k * l) + 'Z', M(C.honA, c.t)]); } }
// a wax lid: pale and flat over honey, golden and domed over a bee that is nearly ready
function beehive_cap(I, c, C) { var M = beehive_mix, b = c.kind === 'brood'; I.push([beehive_pg(c.P(beehive_M + 0.02)), M(b ? C.broB : C.capB, c.t)], [beehive_rnd(c.P(beehive_M - 0.07, 0, 0.03), 0.18), M(b ? C.bro : C.cap, c.t)], [b ? beehive_o(c.x - Math.cos(c.a) * c.r * 0.1, c.y - Math.sin(c.a) * c.r * 0.1, c.r * 0.44) : beehive_rnd(c.P(0.52, 0, -0.1), 0.22), M(b ? C.broA : C.capA, c.t)]); }
// a lid the bees are still closing, in from the walls
function beehive_half(I, c, C) { var M = beehive_mix, r = c.r * 0.42, x = c.x - Math.cos(c.a) * c.r * 0.08, y = c.y - Math.sin(c.a) * c.r * 0.08; c.lv = 1; beehive_honey(I, c, C); beehive_cap(I, c, C); I.push([beehive_o(x, y, r), M(C.capB, c.t)], [beehive_o(x + r * 0.05, y + r * 0.1, r * 0.92), M(C.honB, c.t)], [beehive_o(x + r * 0.12, y + r * 0.2, r * 0.78), M(C.hon, c.t)], ['M' + PT(x - r * 0.42, y + r * 0.36) + 'A' + PT(r * 0.6, r * 0.6) + ' 0 0 1 ' + PT(x + r * 0.02, y - r * 0.24), M(C.honA, c.t), r * 0.1]); }
// pollen, packed in with the head, in layers
function beehive_pollen(I, c, C) { var k = C.pol[c.pc === undefined ? Math.floor(c.h * 9) % 3 : c.pc], M = beehive_mix; I.push([beehive_pg(c.P(beehive_M - 0.05)), M(C.walB, c.t)], [beehive_pg(c.P(beehive_M - 0.1, 0.04)), k[1]], [beehive_rnd(c.P(0.66, 0.02, -0.05), 0.2), k[0]], [beehive_rnd(c.P(0.34, 0, -0.12), 0.3), k[2]]); }
// a grub in its cell, curled up on its side
function beehive_larva(I, c, C) { var q = c.r < 60 ? c.r * 0.12 : 0, s = c.r / (q ? 55 : 50), x = c.x + Math.cos(c.a) * q, y = c.y + 2 * s + Math.sin(c.a) * q, f = c.h > 0.5 ? 1 : -1, K = C.grub, Q = function (a, b) { return PT(x + a * s * f, y + b * s); };
  I.push(['M' + Q(-30, 14) + 'C' + Q(-22, 38) + ' ' + Q(28, 38) + ' ' + Q(32, 12) + 'C' + Q(20, 30) + ' ' + Q(-12, 30) + ' ' + Q(-30, 14) + 'Z', beehive_mix(C.walB, c.t)], ['M' + Q(-6, -27) + 'C' + Q(-32, -26) + ' ' + Q(-37, 8) + ' ' + Q(-21, 22) + 'C' + Q(-5, 35) + ' ' + Q(25, 30) + ' ' + Q(29, 10) + 'C' + Q(31, 0) + ' ' + Q(21, -4) + ' ' + Q(16, 4) + 'C' + Q(11, 12) + ' ' + Q(-2, 13) + ' ' + Q(-7, 4) + 'C' + Q(-11, -4) + ' ' + Q(-4, -8) + ' ' + Q(4, -9) + 'C' + Q(16, -11) + ' ' + Q(9, -27) + ' ' + Q(-6, -27) + 'Z', K[0]],
    ['M' + Q(-29, 6) + 'C' + Q(-24, 32) + ' ' + Q(24, 36) + ' ' + Q(29, 10) + 'C' + Q(24, 23) + ' ' + Q(-14, 27) + ' ' + Q(-29, 6) + 'Z', K[1]], ['M' + Q(-19, -21) + 'L' + Q(-10, -9) + 'M' + Q(-29, -5) + 'L' + Q(-14, -1) + 'M' + Q(-24, 15) + 'L' + Q(-11, 8) + 'M' + Q(-8, 26.6) + 'L' + Q(-2, 13.6) + 'M' + Q(13, 26.6) + 'L' + Q(8, 13), K[2], 1.6 * s]); }

// ---------- worker bees, about 110 long. {far, near: the wings, each round its own hinge; body}. view: side (heading right), top (from above, heading up) ----------
function beehive_band(x, y, rx, ry, y0, y1, q) { var W = function (v) { return rx * Math.sqrt(Math.max(0, 1 - v * v / ry / ry)); }, a = W(y0), b = W(y1), m = W((y0 + y1) / 2), k = m * 2 - (a + b) / 2, ym = y + (y0 + y1) / 2; return 'M' + PT(x - a, y + y0) + 'Q' + PT(x, y + y0 + q) + ' ' + PT(x + a, y + y0) + 'Q' + PT(x + k, ym) + ' ' + PT(x + b, y + y1) + 'Q' + PT(x, y + y1 + q) + ' ' + PT(x - b, y + y1) + 'Q' + PT(x - k, ym) + ' ' + PT(x - a, y + y0) + 'Z'; }
function beehive_bee(C, o) { var B = C.bee, F = C.fur, K = C.band, W = C.wing, e = beehive_e, sm = beehive_sm, L = {}, b = L.body = [];
  if (o.view === 'side') { L.hn = [4, -17]; L.hf = [9, -18];
    L.near = [[sm([[2, 2], [-18, -9], [-43, -21], [-53, -14], [-43, -1], [-18, 7]]), W[1]], [sm([[5, 2], [-1, -23], [-20, -53], [-38, -61], [-49, -51], [-38, -26], [-14, -2]]), W[0]], ['M0 -5Q-14 -32 -39 -52M-15 -27L-33 -28', W[2], 1.3]];
    L.far = [[sm([[2, 2], [3, -28], [-7, -58], [-23, -67], [-33, -56], [-26, -28], [-9, -2]]), W[1]]];
    b.push([pline([[20, 14], [26, 21], [24, 27]]) + pline([[13, 16], [15, 25], [11, 31]]) + pline([[4, 15], [-1, 23], [-2, 31]]), C.ink, 2]);
    b.push([sm([[0, -18], [-20, -25], [-43, -19], [-61, 3], [-51, 16], [-28, 22], [0, 15]]), B[0]], [sm([[0, 3], [-26, 10], [-61, 3], [-51, 16], [-28, 22], [0, 15]]), B[1]], ['M-15 -22.4Q-25 -22.6 -35 -19.6', B[2], 3]);
    b.push(['M-13 -23.6Q-6 0 -14 19.4L-23 21.6Q-15 0 -21 -24.8ZM-29 -24.2Q-21 0 -30 21.8L-38 20.2Q-30 0 -36.6 -22ZM-43.6 -18.8Q-36 0 -44.6 18.4L-50.4 16.4Q-43 2 -49 -14.8ZM-54.6 -8.6Q-50 4 -54 14Q-61.6 9 -61.6 3Q-59.6 -3.4 -54.6 -8.6Z', K]);
    b.push([beehive_fur(9, -2, 20.6, 20, 15), F[0]], [sm([[-11, 5], [2, 9], [16, 8], [29, 1], [25, 14], [10, 21], [-5, 16]]), F[1]], [sm([[-6, -14], [4, -21], [18, -17], [15, -11], [4, -12]]), F[2]]);
    b.push([pline([[17, 16], [22, 23], [19, 30], [22, 32]]) + pline([[9, 18], [9, 27], [4, 33], [6, 36]]) + pline([[1, 16], [-8, 23], [-11, 33], [-15, 36]]), K, 2.5]);
    if (o.pol) b.push([sm([[-14, 24], [-6, 23], [-4, 30], [-8, 37], [-15, 34]]), C.pol[o.pol - 1][0]], [sm([[-14.6, 30], [-4.4, 31], [-8, 37], [-15, 34]]), C.pol[o.pol - 1][1]]);
    b.push(['M36 -11L44 -22L53 -20M33 -12L38 -25L47 -28', K, 2.1], [sm([[25, -12], [35, -15], [43, -8], [45, 4], [39, 14], [31, 13], [25, 5]]), C.head], [sm([[37, -13.4], [43, -8], [45, 4], [39, 14], [35, 13.4], [41, 2]]), F[0]], [e(32.8, -1.6, 5.4, 8), C.ink], [e(31.2, -5, 1.7, 2.4), C.glint], [sm([[24, -15], [29, -11], [27, -3], [28.6, 5], [26, 13], [21, 8], [20, -8]]), F[0]]); }
  else { L.hn = [8, -20]; L.hf = [-8, -20];
    L.near = [[sm([[-1, 5], [14, 16], [24, 35], [16, 42], [5, 24]]), W[1]], [sm([[0, 0], [18, 6], [38, 32], [39, 51], [27, 51], [7, 22]]), W[0]], ['M4 5Q20 21 32 44M18 21L14 31', W[2], 1.3]]; L.far = L.near.map(function (q) { return [beehive_mirror(q[0]), q[1], q[2]]; });
    b.push([pline([[-10, -27], [-23, -34], [-22, -47]]) + pline([[13, -18], [29, -20], [35, -9]]) + pline([[-10, -9], [-25, 4], [-28, 22]]), K, 2.5], [pline([[10, -27], [23, -34], [22, -47]]) + pline([[-13, -18], [-29, -20], [-35, -10]]) + pline([[10, -9], [25, 4], [28, 23]]), K, 2.5]);
    if (o.pol) b.push([sm([[-31, 4], [-24, 2], [-21, 11], [-26, 19], [-32, 15]]) + sm([[31, 4], [32, 15], [26, 19], [21, 11], [24, 2]]), C.pol[o.pol - 1][0]], [sm([[-31.6, 11], [-21, 11], [-26, 19], [-32, 15]]) + sm([[31.6, 11], [32, 15], [26, 19], [21, 11]]), C.pol[o.pol - 1][1]]);
    b.push([sm([[0, -10], [15, -4], [22.6, 14], [16, 37], [0, 53], [-16, 37], [-22.6, 14], [-15, -4]]), B[0]], [sm([[4, -10], [15, -4], [22.6, 14], [16, 37], [0, 53], [8, 33], [12, 12]]), B[1]], ['M-13 6Q-15 16 -12.6 26', B[2], 2.6], [beehive_band(0, 19, 22.6, 34, -12, -4, 4) + beehive_band(0, 19, 22.6, 34, 3, 11, 4) + beehive_band(0, 19, 22.6, 34, 17, 24, 3.4) + 'M-9.6 46Q0 50 9.6 46Q5 51 0 53.4Q-5 51 -9.6 46Z', K]);
    b.push(['M-6 -53L-9 -65L-18 -71M6 -53L9 -65L18 -71', K, 2.1], [sm([[0, -57], [12, -55], [18, -45], [12, -34], [-12, -34], [-18, -45], [-12, -55]]), C.head], [sm([[-6, -55], [6, -55], [8, -45], [0, -39], [-8, -45]]), F[0]], [e(-13.4, -45.6, 4.6, 7) + e(13.4, -45.6, 4.6, 7), C.ink], [e(-14.6, -48.6, 1.4, 2) + e(12.2, -48.6, 1.4, 2), C.glint], [beehive_fur(0, -20, 17.6, 16.4, 15), F[0]], [sm([[5, -35], [15, -29], [18, -17], [10, -6], [1, -4], [10, -18]]), F[1]], [sm([[-12, -28], [-4, -33], [2, -30], [-5, -25], [-10, -19]]), F[2]]); }
  return L; }
// path text turned round the upright axis (absolute commands without arcs)
function beehive_mirror(d) { var x = 1; return d.replace(/[A-Z]|-?[\d.]+/g, function (m) { if (/[A-Z]/.test(m)) { x = 1; return m; } x = !x; return x ? m : String(-m); }); }
// a bee as a still, its wings turned by wa. From the side the wings are behind the shoulder, from above they lie over the back
function beehive_beeAt(C, o, x, y, s, sx, rot, wa) { var L = beehive_bee(C, o), k = beehive_K, r, sd = o.view === 'side'; beehive_K = 5; var f = beehive_at(L.far, L.hf[0], L.hf[1], 1, 0, sd ? wa : -wa), n = beehive_at(L.near, L.hn[0], L.hn[1], 1, 0, wa || 0); r = beehive_at(sd ? [f].concat(L.body, [n]) : L.body.concat([f, n]), x, y, s * (sx || 1), s, rot); beehive_K = k; return r; }

// ---------- the library, in hundredths of the cell's half width, its middle at (0, 0), the floor at 50 ----------
function beehive_lib(c, C, dk) { var k = c.r / 100, A = c.P(beehive_M - 0.02).map(function (p) { return [(p[0] - c.x) / k, (p[1] - c.y) / k]; }), o = [], q = beehive_r, e = beehive_e, sm = beehive_sm, pg = beehive_pg, i, x, z, W = C.wood, B = A.map(function (p) { return [p[0] * 0.86, p[1] * 0.86 - 2]; }), cut = function (p) { return pg(beehive_clip(p, A)); };
  o.push([pg(A), C.rm[1]], [pg(beehive_above(B, 50)), C.rm[0]], [pg(beehive_below(A, 50)), C.flo[0]], [pg(beehive_below(A, 78)), C.flo[1]]);
  if (dk) o.push([e(48, -18, 38, 38), 'rgba(255,248,214,0.42)']);
  o.push([q(-78, -62, 92, 114), W[1]], [q(-73, -57, 82, 105), W[2]]);
  for (i = 0; i < 4; i++) { x = -72; var y = -32 + i * 27.4; for (z = 0; x < 4; z++) { var h0 = beehive_h(i * 17 + z * 3), bw = 6 + h0 * 5, bh = 15 + beehive_h(i * 7 + z) * 8; if (i === 1 && z === 4) { x += 12; continue; } if (x + bw > 9) break; o.push([i === 2 && z === 6 ? pg([[x + 6, y], [x + 12, y], [x + 4, y - 20], [x - 2, y - 18]]) : q(x, y - bh, bw - 0.8, bh), C.books[Math.floor(h0 * 5.99)]]); if (h0 > 0.55) o.push([q(x + 0.8, y - bh * 0.76, bw - 2.4, 2.4), C.paper[0]]); x += bw; } o.push([q(-74, y, 84, 3.6), W[0]]); }
  // the good armchair by a lamp made from a poppy, a book left open on the seat
  o.push([e(34, 66, 44, 7), C.rm[1]], ['M68 60Q72 6 48 -42', C.stem, 3.4], [sm([[47, -52], [62, -45], [69, -24], [48, -19], [27, -23], [33, -44]]), C.red[0]], [sm([[49, -52], [62, -45], [69, -24], [56, -20], [56, -40]]), C.red[1]], [e(48, -20.6, 12, 3.2), C.lamp]);
  o.push([sm([[3, 66], [2, 26], [13, 6], [44, 4], [58, 24], [61, 66]]), C.chair[1]], [sm([[11, 58], [10, 26], [20, 12], [40, 11], [50, 28], [51, 58]]), C.chair[0]], [sm([[12, 40], [12, 26], [21, 13], [36, 12], [24, 18], [17, 30]]), C.chair[2]], [q(8, 46, 46, 12), C.chair[2]], [q(8, 56, 46, 11), C.chair[1]], [rrect(-4, 34, 14, 33, 5), C.chair[0]], [rrect(52, 34, 14, 33, 5), C.chair[1]], [pg([[14, 47], [31, 42], [32, 48], [15, 53]]), C.paper[0]], [pg([[31, 42], [49, 46], [48, 52], [32, 48]]), C.paper[1]], [q(-2, 67, 6, 5) + q(58, 67, 6, 5), W[2]]);
  o.push([q(-52, 58, 27, 6.4), C.books[1]], [q(-49, 51.6, 23, 6.4), C.books[0]], [q(-47, 46, 18, 5.6), C.books[2]], [q(-50, 59.6, 23, 2.2) + q(-47, 53.2, 19, 2), C.paper[0]]);
  return beehive_at(o, c.x, c.y, k); }

// ---------- the meadow outside, in hundredths of the hole's radius, its middle at (0, 0). The sun is up on the left ----------
function beehive_poppy(C) { var R = C.red, sm = beehive_sm; return [[sm([[-17, -8], [-13, -25], [2, -30], [17, -25], [19, -8], [0, 0]]), R[1]], [sm([[-6, 2], [-26, -13], [-31, 0], [-20, 15], [-2, 15]]), R[0]], [sm([[6, 2], [26, -14], [32, 0], [21, 15], [2, 15]]), R[0]], [sm([[-28, -6], [-20, -11], [-10, -3], [-20, -3], [-27, 2]]), R[2]], [sm([[-20, 6], [-6, 0], [6, 0], [20, 6], [13, 20], [0, 23], [-13, 20]]), R[1]], [beehive_o(0, -1, 6.6), C.ink], [beehive_o(0, -1, 3), C.leaf[1]]]; }
function beehive_poppySide(C) { var R = C.red, sm = beehive_sm; return [[sm([[-20, -14], [-10, -26], [3, -27], [14, -25], [22, -13], [12, 6], [-10, 6]]), R[1]], [sm([[-24, -12], [-13, -17], [0, -10], [3, 4], [-6, 11], [-18, 5]]), R[0]], [sm([[24, -11], [13, -17], [1, -10], [-3, 4], [6, 11], [18, 5]]), R[0]], [sm([[-22, -10], [-14, -14], [-6, -9], [-14, -6], [-19, 1]]), R[2]], [beehive_e(0, 11, 4.6, 3.4), C.stem]]; }
function beehive_daisy(C) { var a = '', b = '', i, n = 14; for (i = 0; i < n; i++) { var t = i * 2 * Math.PI / n, c = Math.cos(t), s = Math.sin(t), d = beehive_sm([[c * 6 + s * 2.4, s * 6 - c * 2.4], [c * 19 + s * 3.8, s * 19 - c * 3.8], [c * 24, s * 24], [c * 19 - s * 3.8, s * 19 + c * 3.8], [c * 6 - s * 2.4, s * 6 + c * 2.4]]); if (i & 1) a += d; else b += d; } return [[a, C.daisy[1]], [b, C.daisy[0]], [beehive_o(0, 0, 8), C.eye[1]], [beehive_o(-0.8, -1, 6.6), C.eye[0]]]; }
function beehive_corn(C) { var o = [], i, f = function (t, r, q) { var c = Math.cos(t), s = Math.sin(t); return beehive_pg([[0, 0], [c * r + s * q, s * r - c * q], [c * r * 0.86 + s * q * 0.4, s * r * 0.86 - c * q * 0.4], [c * r * 1.08, s * r * 1.08], [c * r * 0.86 - s * q * 0.4, s * r * 0.86 + c * q * 0.4], [c * r - s * q, s * r + c * q]]); }, a = '', b = ''; for (i = 0; i < 7; i++) a += f(-Math.PI * (0.02 + i * 0.16), 22, 5.4); for (i = 0; i < 5; i++) b += f(-Math.PI * (0.18 + i * 0.16), 12, 3.4); return [[a, C.blue[0]], [b, C.blue[1]], [beehive_sm([[-6, 0], [6, 0], [5, 10], [0, 13], [-5, 10]]), C.stem]]; }
function beehive_bud(C) { return [[beehive_sm([[0, -15], [6, -9], [6, 0], [-6, 0], [-6, -9]]), C.red[0]], [beehive_sm([[0, -4], [6, -8], [9, 2], [6, 12], [0, 15], [-6, 12], [-9, 2], [-6, -8]]), C.leaf[1]], [beehive_sm([[0, -4], [6, -8], [9, 2], [6, 12], [0, 15], [3, 5]]), C.leaf[0]]]; }
// kind, x and y of the head, x of the foot, size, lean
var beehive_FL = [['c', -84, 45, -78, 0.42, -8], ['d', -73, 62, -72, 0.4, -6], ['p', -57, 38, -64, 0.62, -8], ['b', -42, 53, -48, 0.4, 14], ['d', -41, 70, -44, 0.46, 0], ['s', -27, 55, -32, 0.44, 8], ['c', -18, 76, -22, 0.38, 4], ['d', 41, 78, 40, 0.4, 0], ['s', 53, 62, 50, 0.42, -8], ['d', 66, 66, 64, 0.48, 6], ['p', 79, 40, 70, 0.72, 10]];
function beehive_flower(C, f) { return {p: beehive_poppy, s: beehive_poppySide, d: beehive_daisy, c: beehive_corn, b: beehive_bud}[f[0]](C); }
// a cloud, flat underneath, its far side in shade; b a longer one. x, y, size, long
var beehive_CL = [[18, -56, 1.05, 1], [-24, -76, 0.6, 0], [-86, -28, 0.62, 1]];
function beehive_cloud(C, x, y, s, b) { var e = beehive_e, o = beehive_o, r = beehive_r, t = function (v) { return e(x + v * s, y - 2 * s, 11 * s, 7 * s) + o(x + 9 * s + v * s, y - 9 * s, 10 * s) + o(x + 22 * s + v * s, y - 5 * s, 8.6 * s) + r(x + v * s, y - 6 * s, 24 * s, 7.4 * s) + (b ? o(x + 34 * s + v * s, y - 3 * s, 6.4 * s) + r(x + 22 * s + v * s, y - 4 * s, 13 * s, 7.4 * s) : ''); }; return [[t(1.4) + r(x - 8 * s, y + 0.6 * s, (b ? 47 : 37) * s, 2.8 * s), C.cl[1]], [t(-0.6), C.cl[0]]]; }
function beehive_meadow(C, dk, live) { var F = [], e = beehive_e, o = beehive_o, sm = beehive_sm, pg = beehive_pg, r = beehive_r, i, hy = function (y, a, f, p) { return function (x) { return y + Math.sin(x / 100 * f + p) * a; }; };
  var hill = function (fn) { var p = [], x; for (x = -104; x <= 104; x += 8) p.push([x, fn(x)]); return pg(p.concat([[104, 104], [-104, 104]])); }, h0 = hy(2, 6, 3.2, 0.6), h1 = hy(10, 5, 2.6, 3.6), h2 = hy(24, 6, 2.1, 0.4), h3 = hy(44, 6, 2.2, 3.4);
  F.push([o(-46, -52, 14.5), C.sun]);
  if (dk) { var st = ''; for (i = 0; i < 30; i++) { var a = beehive_h(i + 300) * 6.28, q = Math.sqrt(beehive_h(i + 400)) * 92, sx = Math.cos(a) * q, sy = Math.sin(a) * q; if (sy < -4 && !(sx > 30 && sy > -30) && Math.hypot(sx + 46, sy + 52) > 21) st += o(sx, sy, 0.6 + Math.round(beehive_h(i) * 3) * 0.2); } F.push([st, '#FFFFFF']); }
  if (!live) beehive_CL.forEach(function (q) { F.push.apply(F, beehive_cloud(C, q[0], q[1], q[2], q[3])); });
  F.push([hill(h0), C.far[0]], [hill(h1), C.far[1]]);
  var ft = ''; [-96, -90, -84, -62, -57, -30, -25, -19, 8, 14, 24, 70, 77, 83, 90].forEach(function (x, k) { var s = 2.6 + beehive_h(k + 50) * 2; ft += k % 4 === 1 ? e(x, h1(x) - s * 1.4, s * 0.7, s * 2) : o(x, h1(x) - s * 0.5, s); }); F.push([ft, C.fart], [hill(h2), C.hill[0]]);
  // a field in flower, the hedge with its gate, the farm
  F.push([pg([[-100, h2(-100) + 2], [-60, h2(-60) + 1], [-34, h2(-34) + 1], [-44, h2(-44) + 7], [-100, h2(-100) + 9]]), C.field]);
  var hx = -4, hh = h2(0) + 2, hed = '', heb = ''; for (i = 0; i < 24; i++) { var bx = -102 + i * 9, by = h2(bx) + 11 + i * 0.1, bs = 4 + beehive_h(i + 8) * 1.8; heb += o(bx + 1, by + 1.6, bs); hed += o(bx, by, bs); } F.push([heb, C.hedge[1]], [hed, C.hedge[0]]);
  F.push([r(hx - 14, hh - 13, 18, 14), C.house[0]], [r(hx + 4, hh - 10, 13, 11), C.house[1]], [pg([[hx - 16.4, hh - 12.4], [hx - 12, hh - 21.6], [hx + 3, hh - 21.6], [hx + 6.4, hh - 12.4]]), C.roof[0]], [pg([[hx + 4, hh - 9.6], [hx + 5.6, hh - 16], [hx + 15, hh - 16], [hx + 19, hh - 9.6]]), C.roof[1]], ['M' + PT(hx - 13.6, hh - 18.4) + 'H' + n1(hx + 4) + 'M' + PT(hx - 15, hh - 15.4) + 'H' + n1(hx + 5), C.roof[1], 0.7], [r(hx - 9, hh - 26, 3.6, 6), C.house[1]], [r(hx - 11, hh - 9, 3.4, 4) + r(hx - 0.6, hh - 9, 3.4, 4) + r(hx + 7.6, hh - 7, 3.4, 3.6), C.win], [r(hx - 5.8, hh - 7.6, 3.6, 8.6), C.door]);
  // the near field, the stream, the oak with its shadow
  F.push([hill(h3), C.hill[1]], ['M12 ' + n1(h3(12) - 0.4) + 'C30 50 -2 54 2 62C6 72 -14 76 -10 88C-9 94 -12 99 -16 106H36C34 96 30 92 28 86C26 76 38 70 30 62C26 56 34 52 24 ' + n1(h3(24) - 0.4) + 'Z', C.water[0]], ['M8 61H20M2 72H16M6 84H22M22 67H29', C.water[1], 1.3]);
  var ox = 62, oy = h3(62) + 5; F.push([e(ox + 14, oy + 1, 30, 3.6), C.hilB], [sm([[ox - 6, oy + 1.4], [ox - 3, oy - 6], [ox - 3.4, oy - 20], [ox - 11, oy - 32], [ox - 8, oy - 33], [ox - 1, oy - 25], [ox + 5, oy - 36], [ox + 8, oy - 35], [ox + 3.6, oy - 20], [ox + 4, oy - 6], [ox + 8, oy + 1.6]]), C.trunk[0]], [sm([[ox + 1, oy + 1.6], [ox + 1, oy - 16], [ox + 8, oy - 35], [ox + 3.6, oy - 20], [ox + 4, oy - 6], [ox + 8, oy + 1.6]]), C.trunk[1]]);
  F.push([sm([[ox - 27, oy - 32], [ox - 25, oy - 44], [ox - 16, oy - 50], [ox - 13, oy - 60], [ox, oy - 66], [ox + 13, oy - 61], [ox + 18, oy - 52], [ox + 28, oy - 46], [ox + 29, oy - 34], [ox + 20, oy - 27], [ox + 8, oy - 30], [ox - 2, oy - 26], [ox - 14, oy - 30]]), C.tree[0]], [sm([[ox - 26, oy - 34], [ox - 24, oy - 44], [ox - 15, oy - 50], [ox - 12, oy - 60], [ox, oy - 65], [ox + 9, oy - 61], [ox + 10, oy - 52], [ox + 18, oy - 46], [ox + 12, oy - 38], [ox, oy - 40], [ox - 8, oy - 34], [ox - 18, oy - 31]]), C.tree[1]], [sm([[ox - 23, oy - 40], [ox - 17, oy - 47], [ox - 8, oy - 46], [ox - 6, oy - 41], [ox - 14, oy - 38]]) + sm([[ox - 10, oy - 57], [ox - 2, oy - 63], [ox + 6, oy - 60], [ox + 5, oy - 54], [ox - 5, oy - 53]]) + sm([[ox + 2, oy - 47], [ox + 9, oy - 49], [ox + 13, oy - 45], [ox + 6, oy - 43]]), C.tree[2]]);
  // the two banks under the hole, long grass, then the flowers
  F.push(['M-104 66C-78 58 -46 64 -30 76C-20 84 -12 94 -10 106H-104ZM104 58C82 60 56 72 46 86C42 92 42 98 42 106H104Z', C.hill[2]]);
  var g = ['', '']; for (i = 0; i < 26; i++) { var gx = i < 16 ? -98 + i * 5.6 : 44 + (i - 16) * 6, gh = 14 + beehive_h(i + 60) * 16, gl = (beehive_h(i + 70) - 0.45) * 9; g[i & 1] += 'M' + PT(gx - 2.2, 106) + 'Q' + PT(gx - 1, 92) + ' ' + PT(gx + gl, 92 - gh) + 'Q' + PT(gx + 3, 94) + ' ' + PT(gx + 3.4, 106) + 'Z'; } F.push([g[0], C.leaf[0]], [g[1], C.leaf[1]]);
  return F; }
function beehive_stem(f, dx) { return 'M' + PT(f[3], 106) + 'Q' + PT(f[3] + (f[1] - f[3]) * 0.2, (f[2] + 106) / 2) + ' ' + PT(f[1] + (dx || 0), f[2] + (f[0] === 'b' ? -2 : 3)); }

// a run of honey from (x, y): width, length
function beehive_run(x, w, l, y) { var a = w / 2; return 'M' + PT(x - w * 1.6, y) + 'C' + PT(x - a * 1.4, y + 1) + ' ' + PT(x - a * 0.76, y + 8) + ' ' + PT(x - a * 0.72, y + l * 0.45) + 'L' + PT(x - a, y + l - a) + 'A' + PT(a, a) + ' 0 0 0 ' + PT(x + a, y + l - a) + 'L' + PT(x + a * 0.72, y + l * 0.45) + 'C' + PT(x + a * 0.76, y + 8) + ' ' + PT(x + a * 1.4, y + 1) + ' ' + PT(x + w * 1.6, y) + 'Z'; }
// the light from the hole lying on the honey, in strips: middle, height, half length, thickness
function beehive_strips(G) { var rw = G.ph ? 74 : 150; return [[0.15, 7, 1.12, -46], [0.36, 4.6, 0.34, 118], [0.61, 9, 0.6, -104]].map(function (q) { return [G.vx + q[3] * (G.ph ? 0.6 : 1), G.py + q[0] * (G.h - G.py), rw * q[2], q[1] * (G.ph ? 0.75 : 1)]; }); }
// the dance floor: its middle and the dancers' size
function beehive_floor(G) { return G.ph ? [G.vx - 14, G.vy + 206, 0.6] : [G.vx + 128, G.vy + 306, 0.8]; }
// the bees: [what, x, y, size, 1 right or -1 left, turn, wings]. The first two are on the wing: at night they are home
function beehive_bees(G, dk) { var x = G.vx, y = G.vy, R = G.R, w = G.w, h = G.h, f = beehive_floor(G), s = f[2], S = {view: 'side'}, T = {view: 'top'}, P = {view: 'side', pol: 1}, o = G.ph ?
  [dk ? [T, w * 0.12, y - 40, 0.5, 1, 70, 4] : [S, x + 14, y - 8, 0.3, 1, -10, 4], dk ? [T, w * 0.93, y + 96, 0.48, 1, -30, 4] : [P, w * 0.17, y + 52, 0.62, 1, -10, 6], [S, w * 0.74, G.pool(w * 0.74) - 22, 0.62, -1, -12, -46], [T, w * 0.2, 158, 0.5, 1, 118, 2]] :
  [dk ? [T, x - 318, 156, 0.72, 1, 64, 4] : [S, x - 6, y - 20, 0.42, 1, -10, 4], dk ? [T, x + 330, 300, 0.74, 1, -24, 4] : [P, x - 300, 214, 0.98, 1, -12, 6], [S, x + 330, G.pool(x + 330) - 30, 0.86, -1, -12, -46], [T, x + 372, 128, 0.72, 1, 204, 2], [T, 118, 452, 0.86, 1, 38, 2]];
  return o.concat([[T, f[0], f[1], s, 1, 12, dk ? 6 : -14], [T, f[0] - 84 * s, f[1] + 34 * s, s * 0.96, 1, 66, 3], [T, f[0] + 82 * s, f[1] + 50 * s, s * 0.92, 1, -48, 3]]); }
// small things are kept in steps of a tenth
function beehive_fine(l) { var k = beehive_K, r; beehive_K = 10; r = beehive_at(typeof l === 'function' ? l() : l, 0, 0, 1); beehive_K = k; return r; }
SCENES.beehive = function (W, H, dk, rnd) {
  var G = beehive_geo(W, H), C = beehive_C[dk ? 'D' : 'L'], ph = G.ph, w = G.w, h = G.h, vx = G.vx, vy = G.vy, R = G.R, live = !!ANIM, far = Lay(0), mid = Lay(0), near = Lay(0), M = [], N = [], sm = beehive_sm, pg = beehive_pg, at = beehive_at, id = 'beehive-' + (dk ? 'd' : 'l') + (ph ? 'p' : 'c');
  var open = '<g stroke-linecap="round" stroke-linejoin="round" transform="scale(' + Math.round(G.u * 10000 / beehive_K) / 10000 + ')">';
  // ---- the comb: which cell holds what
  var L = beehive_cells(G), take = function (kind, x, y, r0, r1) { var c = beehive_near(L, x, y, r0, r1); if (c) { c.kind = kind; c.lv = 1; } return c; }, o = {inn: [], rim: [], lip: []};
  var room = ph ? take('room', w * 0.16, h * 0.655, 50) : take('room', vx - 408, 606, 80), fl = beehive_floor(G);
  L.forEach(function (c) { if (!c.kind && Math.hypot((c.x - fl[0]) / (ph ? 104 : 168), (c.y - fl[1]) / (ph ? 62 : 84)) < 1) c.kind = 'cap'; });
  (ph ? [[0.24, 0.55], [0.9, 0.55]] : [[vx - 50, 570], [vx - 150, 540]]).forEach(function (q) { take('larva', ph ? q[0] * w : q[0], ph ? q[1] * h : q[1], ph ? 34 : 44, ph ? 72 : 76); });
  var shut = take('half', ph ? 0 : 20, ph ? h * 0.5 : 330, ph ? 40 : 90); if (ph) take('half', w * 0.9, 63, 30);
  (ph ? [[vx - 112, vy + 66, 3], [vx + 116, vy + 116, 0], [vx - 70, vy + 150, 1], [w * 0.68, 28, 2]] : [[vx - 304, vy + 106, 0], [vx + 268, vy + 178, 3], [vx - 236, vy + 150, 1], [vx - 290, 660, 3]]).forEach(function (q) { var c = take('pol', q[0], q[1], ph ? 24 : 40); if (c) c.pc = q[2]; });
  (ph ? [[70, vy - 96, 0.7], [50, vy + 20, 0.4], [w - 40, vy + 96, 0.86], [22, vy + 290, 0.55], [w * 0.3, h * 0.84, 0.72, 1], [w * 0.75, h * 0.82, 0.8, 1], [w * 0.44, 28, 0.62]] : [[vx - 350, 330, 0.62], [vx - 270, 70, 0.8], [vx + 214, 520, 0.7], [vx - 250, 250, 0.45], [vx + 300, 190, 0.55], [vx - 650, 600, 0.56, 1], [vx + 416, 606, 0.66, 1], [vx - 492, 420, 0.5], [vx - 140, 640, 0.6]]).forEach(function (q) { var c = take('honey', q[0], q[1], ph ? 24 : 40, q[3] ? 999 : ph ? 90 : 116); if (c) c.lv = q[2]; });
  L.forEach(function (c) { if (c.kind) return; var up = -Math.sin(c.a), q = beehive_h(c.z + 90), low = Math.hypot(c.x - (vx - (ph ? 0 : 150)), c.y - (vy + (ph ? 250 : 290))) / (ph ? 130 : 190);
    c.lv = 1; if (c.t > 0.62) c.kind = q > 0.5 ? 'cap' : 'honey'; else if (low < 1.15) c.kind = q > 0.6 ? 'pol' : q > 0.2 ? 'brood' : ''; else if (up > 0.05 && q > 0.46) c.kind = 'cap'; else if (q > 0.8) c.kind = 'cap'; else if (q > 0.42) c.kind = 'honey'; else if (q > 0.22) { c.kind = 'honey'; c.lv = 0.3 + 0.4 * beehive_h(c.z + 77); } });
  if (live && shut) shut.kind = 'cap';
  L.forEach(function (c) { beehive_draw(o, c, C); });
  var srt = function (l) { var m = {}, q = []; l.forEach(function (it) { var key = it[1] + (it[2] || 0); if (!m[key]) q.push(m[key] = [it[0], it[1], it[2]]); else m[key][0] += it[0]; }); return q; };
  M.push([beehive_r(-10, -10, w + 20, h + 20), C.wall]); o.inn.forEach(function (l) { M = M.concat(srt(l)); }); if (room) M.push(beehive_lib(room, C, dk)); M = M.concat(srt(o.lip), srt(o.rim));
  // light from the library's lamp on the wax round it
  if (dk && room) M.push('<radialGradient id="' + id + 'g"><stop offset=".5" stop-color="#FFC45E" stop-opacity=".36"/><stop offset="1" stop-color="#FFC45E" stop-opacity="0"/></radialGradient><path fill-rule="evenodd" d="' + circ(n1(room.x), n1(room.y), n1(room.r * 1.6)) + poly(room.P(beehive_M - 0.02)) + '" fill="url(#' + id + 'g)"/>');
  // ---- the knot hole: its shadow on the comb, the wood, then the meadow
  var O = beehive_o, RS = R / 100; M.push([O(vx + R * 0.03, vy + R * 0.05, R * 1.13), C.shade], [O(vx, vy, R * 1.125), C.lip[0]], [O(vx - R * 0.012, vy - R * 0.016, R * 1.1), C.lip[1]], [O(vx + R * 0.006, vy + R * 0.008, R * 1.085), C.lip[0]], [O(vx, vy, R * 1.035), C.lip[2]], [O(vx + R * 0.01, vy + R * 0.012, R * 1.018), C.lip[1]]);
  M.push('<defs><linearGradient id="' + id + 's" x2="0" y2="1"><stop stop-color="' + C.sky[0] + '"/><stop offset=".58" stop-color="' + C.sky[1] + '"/></linearGradient><clipPath id="' + id + 'o"><path d="' + circ(0, 0, 100) + '"/></clipPath></defs><g transform="translate(' + PT(vx, vy) + ') scale(' + Math.round(RS * 1000) / 1000 + ')"><g clip-path="url(#' + id + 'o)"><rect x="-101" y="-101" width="202" height="202" fill="url(#' + id + 's)"/>' + beehive_fine(function () { return beehive_meadow(C, dk, live).concat(live ? [] : beehive_FL.reduce(function (q, f) { q.push([beehive_stem(f), C.stem, 1.7], at(beehive_flower(C, f), f[1], f[2], f[4], 0, f[5])); return q; }, [])); }) + '</g></g>');
  // ---- the pool of honey on the floor, with the light from the hole lying on it
  var pt = [], i, x; for (i = 0; i <= 14; i++) { x = lerp(-20, w + 20, i / 14); pt.push([x, G.pool(x)]); }
  var foot = 'L' + PT(w + 20, h + 20) + 'L-20 ' + n1(h + 20) + 'Z';
  N.push('<defs><radialGradient id="' + id + 'p" gradientUnits="userSpaceOnUse" cx="' + n1(vx) + '" cy="' + n1(G.py) + '" r="' + n1(ph ? 260 : 620) + '"><stop stop-color="' + C.pool[0] + '"/><stop offset="1" stop-color="' + C.pool[1] + '"/></radialGradient></defs><path d="' + sm(pt, true) + foot + '" fill="url(#' + id + 'p)"/>');
  N.push([sm(pt.map(function (p) { return [p[0], p[1] + (h - G.py) * 0.62 + 7 * Math.sin(p[0] * 0.011)]; }), true) + foot, C.pool[2]]);
  if (!live) beehive_strips(G).forEach(function (q) { var c = q[0], y = q[1], a = q[2], t = q[3]; N.push([sm([[c - a, y], [c - a * 0.5, y - t / 2], [c + a * 0.5, y - t / 2], [c + a, y], [c + a * 0.5, y + t / 2], [c - a * 0.5, y + t / 2]]), C.poolA]); });
  N.push([sm(pt.map(function (p) { return [p[0], p[1] + 1]; }), true), C.poolA, 3]);
  // ---- honey running down from the comb overhead
  var D = ph ? [[62, 17, 84], [98, 10, 40]] : [[128, 30, 142], [190, 16, 66]], dr = '', dh = '';
  D.forEach(function (d) { dr += beehive_run(d[0], d[1], d[2], 4); dh += seg(d[0] - d[1] * 0.17, d[2] * 0.5, d[0] - d[1] * 0.24, d[2] - d[1] * 0.7); });
  var top = ph ? [[-10, -10], [-10, 14], [24, 10], [62, 13], [104, 8], [150, 3], [190, -10]] : [[-10, -10], [-10, 18], [60, 12], [128, 18], [230, 12], [320, 5], [400, -10]];
  var hang = [[sm(top) + dr, C.hon[1]], [dh, C.honA[0], ph ? 2.6 : 4]];
  if (live) { ANIM.D = D; ANIM.bees = beehive_bees(G, dk); ANIM.cells = L.map(function (c) { return [c.k, c.i, c === shut ? 'shut' : c.kind, c.lv, c.pc]; }); }
  else beehive_bees(G, dk).forEach(function (b) { if (b[3] > 0.45) N.push(at([[beehive_e(0, 0, b[0].view === 'top' ? 26 : 44, b[0].view === 'top' ? 50 : 15), C.shade]], b[1] + 9 * b[3], b[2] + (b[0].view === 'top' ? 12 : b[6] < -20 ? 27 : 44) * b[3], b[3], 0, b[0].view === 'top' ? b[5] : 0)); N.push(beehive_beeAt(C, b[0], b[1], b[2], b[3], b[4], b[5], b[6])); });
  N = N.concat(hang);
  mid.raw = open + beehive_svg(M) + '</g>'; near.raw = open + beehive_svg(N) + '</g>';
  return {sky: C.wall, far: far, bg: C.wall, mid: mid, near: near};
};
