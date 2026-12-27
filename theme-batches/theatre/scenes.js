// -- batch theatre
// ---------- drawing helpers (every shape winds the same way, so shapes in one fill add up instead of cutting holes) ----------
function theatre_area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }
function theatre_pg(p) { return poly(theatre_area(p) < 0 ? p.slice().reverse() : p); }
function theatre_e(x, y, rx, ry) { if (rx <= 0 || ry <= 0) return ''; rx = Math.round(rx * 10) / 10; ry = Math.round(ry * 10) / 10; return 'M' + PT(x - rx, y) + 'a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(2 * rx) + ' 0a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(-2 * rx) + ' 0Z'; }
function theatre_c(x, y, r) { return theatre_e(x, y, r, r); }
function theatre_r(x, y, w, h) { return w <= 0 || h <= 0 ? '' : 'M' + PT(x, y) + 'h' + n1(w) + 'v' + n1(h) + 'h' + n1(-w) + 'Z'; }
function theatre_rr(x, y, w, h, r) { return w <= 0 || h <= 0 ? '' : rrect(x, y, w, h, r); }
// a round dot, for a path that's stroked: its size is the stroke's width
function theatre_d(x, y) { return 'M' + PT(x, y) + 'h0'; }
function theatre_ln(p) { return 'M' + p.map(function (q) { return PT(q[0], q[1]); }).join('L'); }
function theatre_arc(cx, cy, rx, ry, a0, a1, n) { var o = []; for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; }
// the same path written shorter: every step from where the last one ended, to a tenth, without the spaces nobody needs
function theatre_min(d) { var X = 0, Y = 0, sx = 0, sy = 0, o = '', last = '', g = 1, f = function (v) { return Math.round(v * 10 / g) * g; }, w = function (v) { var s = String(v / 10); return s.replace(/^(-?)0\./, '$1.'); };
  var put = function (c, a) { var s = c === last && c !== 'm' && c !== 'z' ? '' : c; a.forEach(function (v, i) { var q = w(v); s += (i || !s ? (q.charAt(0) === '-' ? '' : ' ') : '') + q; }); o += s; last = c; };
  // big shapes go to the nearest whole pixel, small ones to a tenth
  d.split(/(?=M)/).forEach(function (e) { var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; e.replace(/([MLQ])([^A-Za-z]*)/g, function (m, c, r) { r.trim().split(/[ ,]+/).forEach(function (v, i) { v = +v; if (i % 2) { y0 = Math.min(y0, v); y1 = Math.max(y1, v); } else { x0 = Math.min(x0, v); x1 = Math.max(x1, v); } }); return ''; }); g = x1 - x0 > 26 && y1 - y0 > 26 && !/[a-z]/.test(e) ? 10 : 1;
  e.replace(/([MLHVQAZahvlz])([^MLHVQAZahvlz]*)/g, function (m, c, r) { var a = r.trim() ? r.trim().split(/[ ,]+/).map(Number) : [], i, x, y;
    if (c === 'M') { for (i = 0; i < a.length; i += 2) { x = f(a[i]); y = f(a[i + 1]); if (i) put('l', [x - X, y - Y]); else { put('M', [x, y]); sx = x; sy = y; } X = x; Y = y; } }
    else if (c === 'L') for (i = 0; i < a.length; i += 2) { x = f(a[i]); y = f(a[i + 1]); put('l', [x - X, y - Y]); X = x; Y = y; }
    else if (c === 'l') for (i = 0; i < a.length; i += 2) { x = f(a[i]); y = f(a[i + 1]); put('l', [x, y]); X += x; Y += y; }
    else if (c === 'H') { x = f(a[0]); put('h', [x - X]); X = x; } else if (c === 'V') { y = f(a[0]); put('v', [y - Y]); Y = y; }
    else if (c === 'h') { x = f(a[0]); put('h', [x]); X += x; } else if (c === 'v') { y = f(a[0]); put('v', [y]); Y += y; }
    else if (c === 'Q') { x = f(a[2]); y = f(a[3]); put('q', [f(a[0]) - X, f(a[1]) - Y, x - X, y - Y]); X = x; Y = y; }
    else if (c === 'a' || c === 'A') { for (i = 0; i < a.length; i += 7) { x = f(a[i + 5]) - (c === 'A' ? X : 0); y = f(a[i + 6]) - (c === 'A' ? Y : 0); o += 'a' + w(f(a[i])) + ' ' + w(f(a[i + 1])) + ' 0 ' + a[i + 3] + ' ' + a[i + 4] + (x < 0 ? '' : ' ') + w(x) + (y < 0 ? '' : ' ') + w(y); last = 'a'; X += x; Y += y; } }
    else { o += 'z'; last = 'z'; X = sx; Y = sy; } return ''; }); });
  return o; }
// a list of [path, color, stroke width] in drawing order, painted into a layer; a path that comes twice in a row is written once and used again
function theatre_key(s) { var h = 7, i; for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return 'th' + (h >>> 0).toString(36); }
function theatre_paint(L, list, defs) { var out = [], last = null;
  list.forEach(function (it) { if (typeof it === 'string') { last = null; out.push(it); return; } if (!it[0]) return; var w = it[2] || 0; if (last && last.c === it[1] && last.w === w && typeof w !== 'object' && !/^url/.test(it[1])) { last.d += it[0]; return; } last = {d: it[0], c: it[1], w: w}; out.push(last); });
  var att = function (f) { var o = typeof f.w === 'object' ? f.w : {w: f.w}; return !o.w ? 'fill="' + f.c + '"' : 'fill="none" stroke="' + f.c + '" stroke-width="' + n1(o.w) + '"' + (o.butt ? ' stroke-linecap="butt"' : '') + (o.da ? ' stroke-dasharray="' + o.da + '"' + (o.off ? ' stroke-dashoffset="' + o.off + '"' : '') : ''); };
  L.raw = (L.raw || '') + (defs ? '<defs>' + defs + '</defs>' : '') + '<g stroke-linecap="round" stroke-linejoin="round">' + out.map(function (f, i) { if (typeof f === 'string') return f; var pr = out[i - 1], nx = out[i + 1], d; if (pr && pr.d === f.d) return '<use href="#' + theatre_key(theatre_min(f.d)) + '" ' + att(f) + '/>';
    d = theatre_min(f.d); return nx && nx.d === f.d ? '<g ' + att(f) + '><path id="' + theatre_key(d) + '" d="' + d + '"/></g>' : '<path d="' + d + '" ' + att(f) + '/>'; }).join('') + '</g>'; }
// the same drawing in several places: written once, used again; at = [x, y, scale, turn]
function theatre_many(id, list, at) { var tr = function (p) { return 'translate(' + PT(p[0], p[1]) + ')' + (p[3] ? ' rotate(' + n1(p[3]) + ')' : '') + (p[2] && p[2] !== 1 ? ' scale(' + (Math.round(p[2] * 1000) / 1000) + ')' : ''); }, L = {}; theatre_paint(L, list);
  return at.map(function (p, i) { return i ? '<use href="#' + id + '" transform="' + tr(p) + '"/>' : '<g transform="' + tr(p) + '"><g id="' + id + '">' + L.raw + '</g></g>'; }).join(''); }
function theatre_lg(id, stops, x2, y2) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (x2 || 0) + '" y2="' + (y2 == null ? 1 : y2) + '">' + stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] == null ? '' : ' stop-opacity="' + s[2] + '"') + '/>'; }).join('') + '</linearGradient>'; }
function theatre_rgd(id, stops) { return theatre_lg(id, stops).replace(/^<linearGradient id="([^"]+)"[^>]*>/, '<radialGradient id="$1">').replace('</linearGradient>', '</radialGradient>'); }
function theatre_group(list, x, y, s, rot) { var L = {}; theatre_paint(L, list); return '<g transform="translate(' + PT(x, y) + ')' + (rot ? ' rotate(' + n1(rot) + ')' : '') + (s !== 1 ? ' scale(' + (Math.round(s * 1000) / 1000) + ')' : '') + '">' + L.raw + '</g>'; }
function theatre_ez(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
// a round line through points (quadratic, so it stays short)
function theatre_sm(p) { var o = 'M' + PT(p[0][0], p[0][1]); for (var i = 1; i < p.length - 1; i++) { var a = p[i], b = p[i + 1], l = i === p.length - 2; o += 'Q' + PT(a[0], a[1]) + ' ' + (l ? PT(b[0], b[1]) : PT((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)); } return o; }
// a shape between two open lines, both drawn round: one there, the other back
function theatre_sp(a, b) { var p = a.concat(b.slice().reverse()); if (theatre_area(p) < 0) { var c = a; a = b; b = c; } return theatre_sm(a) + 'L' + theatre_sm(b.slice().reverse()).slice(1) + 'Z'; }
// the same path moved by (dx, dy): what gives a flat its thickness
function theatre_wob(d, a, s, dx, dy) { a = 0; if (!dx && !dy) return d; dx = dx || 0; dy = dy || 0; var X = 0, Y = 0, sx = 0, sy = 0, o = '', P = function (x, y) { return PT(x + dx + a * (Math.sin(y * 0.043 + s) + 0.6 * Math.sin(x * 0.071 + s * 2.3)), y + dy + a * (Math.sin(x * 0.039 + s * 1.7) + 0.6 * Math.sin(y * 0.083 + s))); };
  d.replace(/([MLHVQAZahvlz])([^MLHVQAZahvlz]*)/g, function (m, c, r) { var q = r.trim() ? r.trim().split(/[ ,]+/).map(Number) : [], i;
    if (c === 'M' || c === 'L') for (i = 0; i < q.length; i += 2) { X = q[i]; Y = q[i + 1]; o += (c === 'M' && !i ? 'M' : 'L') + P(X, Y); if (c === 'M' && !i) { sx = X; sy = Y; } }
    else if (c === 'l') for (i = 0; i < q.length; i += 2) { X += q[i]; Y += q[i + 1]; o += 'L' + P(X, Y); }
    else if (c === 'H' || c === 'h') { X = c === 'H' ? q[0] : X + q[0]; o += 'L' + P(X, Y); } else if (c === 'V' || c === 'v') { Y = c === 'V' ? q[0] : Y + q[0]; o += 'L' + P(X, Y); }
    else if (c === 'Q') for (i = 0; i < q.length; i += 4) { X = q[i + 2]; Y = q[i + 3]; o += 'Q' + P(q[i], q[i + 1]) + ' ' + P(X, Y); }
    else if (c === 'a' || c === 'A') for (i = 0; i < q.length; i += 7) { X = q[i + 5] + (c === 'a' ? X : 0); Y = q[i + 6] + (c === 'a' ? Y : 0); o += 'A' + n1(q[i]) + ' ' + n1(q[i + 1]) + ' 0 ' + q[i + 3] + ' ' + q[i + 4] + ' ' + P(X, Y); }
    else { o += 'Z'; X = sx; Y = sy; } return ''; }); return o; }
function theatre_hand(L) { return L; }
// raspberry velvet, a clean aqua, gold, white and honey-colored wood
var theatre_C = {
  L: {house: {wall: '#C1E1E6', bayIn: '#ADD5DD', bay: '#BADDE3', rail: '#EEECE7', railSh: '#E9E3DD', railLit: '#F1F0EC', gold: '#E9D6AB', goldD: '#DFC69B', col: '#E7E4DD', ceil: '#D6EAEC', dome: '#BDDEE4', lamp: '#FFF3C4', carpet: '#E0A9B8', seat: '#E5B5C5', seatD: '#CC6A89', seat2: '#E2ACBC', stall: '#C25879', stallD: '#A03F66'},
    sky: 'linear-gradient(180deg,#8FD3DC,#C5E9EC)',
    wall: '#A9DCE2', bayIn: '#64B1C2', bay: '#86CAD6', rail: '#FDF6EC', railSh: '#EBD9C6', railLit: '#FFFFFF', gold: '#EDB544', goldD: '#C08428', goldHi: '#FFDF93', col: '#F6EADB',
    ceil: '#C9EAED', dome: '#8CCBD6', lamp: '#FFF6D6', carpet: '#AE2F57', seat: '#DC5F84', seatD: '#97264A', seat2: '#C9476E', head: null,
    arch: '#EDB544', archF: '#F7CE74', archHi: '#FFE6A6', archD: '#B87A22', archSh: '#D9982F',
    cBase: '#C62B57', cShade: '#B3224D', cDeep: '#A01D45', cLight: '#CF3963', cHi: '#D8537B', fringe: '#EFB845', fringeD: '#D8A03E',
    fl: '#EFCB9A', flAlt: '#EBC593', flLn: '#DDB27E', pool: '#FBE4BC', shadow: 'rgba(92,44,40,0.2)', wood: '#D59C60', woodD: '#9C6636', woodHi: '#EBC08A',
    ply: '#D9A76C', raw: '#F5E3C6', pencil: '#A98B66', sail: '#FFFBF3', sailSh: '#DEDCE3', seam: '#F1EAE4', stripe: '#D23A64', stripeSh: '#B92A54', hull: '#C57B43', hullD: '#94552C', hullHi: '#D8965C', navy: '#14798D', navyD: '#0E5C6D', trim: '#F2BC48', win: '#1F5563', winF: '#FFE9AE', rope: '#8C6440', mast: '#A8693A', mastD: '#754521',
    w: [['#2A93AA', '#3EA9BD'], ['#2FA6BB', '#52C1D0'], ['#69CDD9', '#82D9E1']], foam: '#FFFFFF',
    moon: '#FFDC84', moonHi: '#FFEDB8', moonSh: '#EDB850', cloud: '#FFFFFF', cloudSh: '#CBE6EC', line: '#4A2A2A',
    iron: '#4A5969', ironD: '#33404E', ironHi: '#8796A6', lens: '#FFF8E0', gels: ['#FFCB57', '#F0708F', '#6FD3DF'], cable: '#28333F', bag: '#E3C79B', bagSh: '#B99263', hemp: '#D9B47C', hempD: '#B28A58',
    trunk: '#1F7F93', trunkD: '#155F70', trunkHi: '#4FAFC0', strap: '#6E3F22', inside: '#F3DDBB', insideSh: '#D2AF80', chrome: '#EAF1F4', chromeD: '#93A5B2', ink: '#25303B', dress: '#F4BE48', dressSh: '#D6962F'},
  D: {house: {wall: '#18415C', bayIn: '#122D46', bay: '#153852', rail: '#28536D', railSh: '#204760', railLit: '#907E5C', gold: '#5C5748', goldD: '#484841', col: '#20455E', ceil: '#163B55', dome: '#1B4761', carpet: '#2B1434', seat: '#382B4C', seatD: '#271431', seat2: '#302848', head: ['#0C1D31', '#14293F', '#1F3A54'], stall: '#4A1C40', stallD: '#2A1130'},
    sky: 'linear-gradient(180deg,#0B1C33,#143350)',
    wall: '#14405A', bayIn: '#081A2E', bay: '#0F3049', rail: '#3E6F88', railSh: '#28536C', railLit: '#FFD98A', gold: '#C98F35', goldD: '#7E5620', goldHi: '#FFD27A', col: '#2F5E78',
    ceil: '#123850', dome: '#1D5570', lamp: '#FFF0BE', carpet: '#3A0E28', seat: '#7C1F45', seatD: '#360C24', seat2: '#651838', head: ['#0A1A2C', '#13283E', '#24425C'],
    arch: '#A87830', archF: '#93682B', archHi: '#D9A951', archD: '#4F3818', archSh: '#74521F',
    cBase: '#641334', cShade: '#54102C', cDeep: '#410B23', cLight: '#70193C', cHi: '#86294F', fringe: '#C08C38', fringeD: '#6E4D22',
    fl: '#263756', flAlt: '#22314D', flLn: '#1D2A42', pool: '#A98468', shadow: 'rgba(4,10,22,0.5)', wood: '#8A6048', woodD: '#553A30', woodHi: '#B98A66',
    ply: '#6F5A58', raw: '#C9B79C', pencil: '#6F6257', sail: '#C9D2E6', sailSh: '#8592B4', seam: '#B3BDD6', stripe: '#A02A50', stripeSh: '#7C1B40', hull: '#74432E', hullD: '#4E2D27', hullHi: '#A97048', navy: '#1A7288', navyD: '#0E4A5E', trim: '#EDB24A', win: '#FFD77E', winF: '#FFF2C6', rope: '#8E7058', mast: '#8A5A3E', mastD: '#51342A',
    w: [['#0A344B', '#0D4058'], ['#0D445C', '#125068'], ['#12556C', '#18637A']], foam: '#86BCCB',
    moon: '#F2D07E', moonHi: '#FFF0BE', moonSh: '#E0AA4C', cloud: '#7FA4BE', cloudSh: '#557C99', line: '#4A2A2A',
    iron: '#1E2B3E', ironD: '#0D1626', ironHi: '#52657E', lens: '#FFEFC2', gels: ['#FFCB57', '#F0708F', '#6FD3DF'], cable: '#0A1220', bag: '#54556A', bagSh: '#3A3B50', hemp: '#7C6F68', hempD: '#46404A',
    trunk: '#104A5C', trunkD: '#0B3A4A', trunkHi: '#22687B', strap: '#3A2424', inside: '#6A5F66', insideSh: '#443E4C', chrome: '#9DB0C4', chromeD: '#51657D', ink: '#0A1220', dress: '#B27F32', dressSh: '#80591F'}
};

// where everything is, worked out from the size of the window
function theatre_geo(W, H) {
  var ph = H > W, k = ph ? H / 844 : H / 800, u = ph ? 0.78 * Math.min(k, W / 390) : k, cx = W * (ph ? 0.505 : 0.49), hw = ph ? W * 0.44 : Math.min(W * 0.335, H * 0.62), G = {ph: ph, k: k, u: u, W: W, H: H, cx: cx, hw: hw};
  G.hz = H * (ph ? 0.475 : 0.515); G.f = ph ? H * 0.4 : hw * 0.98; G.fl = H * (ph ? 0.735 : 0.75);
  G.tiers = ph ? [[0.1,0.26],[0.55,0.7],[1,1.14]] : [[0.1,0.235],[0.48,0.61],[0.86,0.98]]; G.ceil = ph ? 1.5 : 1.3;
  G.rig = H * (ph ? 0.1 : 0.03); G.val = [H * (ph ? 0.115 : 0.05), H * (ph ? 0.08 : 0.115)];
  // each half of the curtain: its outer edge, how far in it reaches at the top, where it's tied, how many folds
  G.cur = {yt: H * (ph ? 0.08 : 0.02), yb: H * (ph ? 0.775 : 0.865), '-1': {o: cx + 34, a: ph ? 0.72 : 0.7, w: ph ? 1.03 : 1.06, tie: ph ? 0.66 : 0.66, n: ph ? 4 : 6}, 1: {o: W + 34 - cx, a: ph ? 0.66 : 0.72, w: ph ? 1.02 : 1.07, tie: ph ? 0.62 : 0.6, n: ph ? 4 : 6}};
  var ww = ph ? W * 0.5 + 10 : hw + 22 * u;
  G.waves = [0,1,2].map(function (n) { return {y: H * (ph ? [0.655,0.688,0.722][n] : [0.7,0.748,0.797][n]), base: H * (ph ? [0.75,0.768,0.79][n] : [0.82,0.856,0.896][n]), x: ww - (2 - n) * 16 * u, P: (ph ? 112 : 142) * u * (0.9 + n * 0.16), A: (ph ? 31 : 40) * u * (0.9 + n * 0.12), n: n}; });
  G.ship = [cx - (ph ? 12 : 34) * u, H * (ph ? 0.672 : 0.712), ph ? u * 0.98 : u * 1.12];
  G.moon = ph ? [cx + W * 0.24, H * 0.275, u * 0.86] : [cx + hw * 0.565, H * 0.285, u * 0.98];
  return G;
}

// ---------- the curtain: one half of it (side -1 left, 1 right), c = how far it's closed; everything comes back as strips of points
function theatre_curtain(G, side, c, t, amp) {
  var q = G.cur, e = q[side], n = e.n, V = 5, dO = e.o, hw = G.hw, S = {base: [], deep: [], shade: [], light: [], hi: []}, i, j;
  var dOpen = function (v) { var a = hw * e.a, w = hw * e.w, b = hw * (e.w - 0.07), p; if (v < e.tie) { p = v / e.tie; return a + (w - a) * Math.pow(p, 2.3); } p = (v - e.tie) / (1 - e.tie); return w + (b - w) * p * (2 - p); };
  var X = function (f, v) { var cv = theatre_ez(c * 1.35 - 0.35 * v), d = dOpen(v) * (1 - cv) - 5 * cv, r = Math.sin(t * 0.8 + f * n * 1.3 + v * 4 + side) * amp * v * (0.35 + f) + Math.sin(c * Math.PI) * Math.sin(v * 5 + f * 9 + t * 5) * 7 * v * G.u; return G.cx + side * (dO + (d - dO) * f + r); };
  var Y = function (v) { return q.yt + (q.yb - q.yt) * v; };
  var strip = function (a, b, w) { var p = [], r = []; for (j = 0; j <= V; j++) { var v = j / V, y = Y(v), m = w ? w(v) : 1; p.push([X(a, v), y]); r.push([X(a + (b - a) * m, v), y]); } return [p, r]; };
  S.base.push(strip(0,1));
  for (i = 0; i < n; i++) { var h = hash(i * 3.3 + side + 7), a = (i + 0.5 * (hash(i + 9 * side + 20) - 0.5)) / n, w = (0.3 + 0.36 * h) / n, big = i % 2 === (side > 0 ? 0 : 1);
    S.shade.push(strip(a, a + w, function (v) { return 0.55 + 0.45 * Math.sin(v * 3.4 + h * 5); })); if (h > 0.3) S.deep.push(strip(a, a)[0].slice(h > 0.65 ? 1 : 0)); if (big) S.light.push(strip(a + w + 0.16 / n, a + w + (0.34 + 0.2 * h) / n, function (v) { return 0.7 + 0.3 * Math.sin(v * 4 + h * 9); })); if (i === n - 2) S.hi.push(strip(a + w + 0.2 / n, 0)[0].slice(1,5)); }
  S.edge = []; for (j = 0; j <= V; j++) S.edge.push([X(1, j / V), Y(j / V)]);
  S.tie = [X(1, e.tie), Y(e.tie)]; return S;
}
// its gold rope and tassel
function theatre_tie(G, S, side, C) { var P = theatre_ln, N = theatre_sm; var x = S.tie[0], y = S.tie[1], u = G.u, w = (G.ph ? 26 : 66) * u, a = [[x - side * 3 * u, y + 3 * u],[x + side * w * 0.45, y + 7 * u],[x + side * w, y - 16 * u]], b = N(a), L = [[b, C.fringeD, 12 * u],[b, C.fringe, 8 * u]], tx = x + side * 8 * u, ty = y + 6 * u, s = u * 1.2;
  return L.concat(theatre_hand([[P([[tx, ty],[tx + 2 * s, ty + 12 * s]]), C.fringeD, 3 * s],[theatre_pg([[tx - 4 * s, ty + 13 * s],[tx + 8 * s, ty + 12 * s],[tx + 13 * s, ty + 41 * s],[tx + 6 * s, ty + 38 * s],[tx + 2 * s, ty + 43 * s],[tx - 6 * s, ty + 39 * s]]), C.fringe],[P([[tx, ty + 18 * s],[tx - 1 * s, ty + 37 * s]]) + P([[tx + 5 * s, ty + 18 * s],[tx + 8 * s, ty + 35 * s]]), C.fringeD, 1.6 * s],[theatre_rr(tx - 5 * s, ty + 8 * s, 14 * s, 7 * s, 3 * s), C.fringeD]],1,2));
}
// the swags along the top: none of them hangs like the next
function theatre_valance(G, C) { var P = theatre_sm;
  var W = G.W, u = G.u, y = G.val[0], d = G.val[1], F = G.ph ? [[-0.16,0.44,0.9,0.45],[0.4,1.1,1.06,0.6]] : [[0.13,0.36,0.92,0.42],[0.35,0.63,1.12,0.56],[0.62,0.83,0.86,0.5],[0.82,1.08,1.04,0.38]], L = [], k, o = '', sh = '', li = '', dp = '', fr = '', ed = '', fd = '';
  L.push([theatre_r(-10,-44, W + 20, y + 52), C.cBase]); for (k = 0; k < W / 34 / u; k++) { var xx = (k + 0.6 * hash(k + 4)) * 34 * u, wd = (4 + 9 * hash(k * 3 + 1)) * u; sh += theatre_pg([[xx, -44],[xx + wd, -44],[xx + wd * 0.8, y + 4],[xx + wd * 0.1, y + 4]]); } L.push([sh, C.cShade]); sh = '';
  L.at = []; F.forEach(function (f, n) { var x0 = f[0] * W, w = (f[1] - f[0]) * W, dd = d * f[2], arc = function (e, q, s0, s1) { var p = []; for (k = 0; k <= 6; k++) { var a = lerp(s0 || 0, s1 || 1, k / 6), m = Math.sin(Math.PI * Math.pow(a, Math.log(0.5) / Math.log(f[3]))); p.push([x0 + w * a, y + dd * (e - 0.1) * Math.pow(Math.max(0, m), 0.82) * 1.12 + (q || 0)]); } return p; };
    o += theatre_sp(arc(1), [[x0, y - 6 * u],[x0 + w, y - 6 * u]]);
    [[0.3,0.13,0.02,0.9],[0.55,0.12,0.1,1],[0.78,0.1,0,0.82]].forEach(function (e, j) { var a = e[0] + 0.05 * (hash(n * 5 + j) - 0.5), p = arc(a, 0, e[2], e[3]), r = arc(a, 0, e[2], e[3]).map(function (z, i) { return [z[0], z[1] + dd * e[1] * Math.sin(Math.PI * i / 6)]; }); sh += theatre_sp(p, r); if ((n + j) % 2) dp += P(p.slice(1,6)); if (j === (n % 3)) { p = arc(a + 0.17,0, e[2] + 0.1, e[3] - 0.12); li += theatre_sp(p, p.map(function (z, i) { return [z[0], z[1] + dd * 0.075 * Math.sin(Math.PI * i / 6)]; })); } });
    fr += P(arc(1,5 * u)); ed += P(arc(1,-2 * u)); if (n) L.at.push([x0 + w * 0.02, y - 10 * u, u * (G.ph ? 0.8 : [1,1,0.84,1.08][n]), [0,-2,3,-1][n]]); });
  L.push([o, C.cBase],[sh, C.cShade],[li, C.cLight],[dp, C.cDeep, {w: 2.6 * u, butt: 1}],[fr, C.fringeD, {w: 13 * u, butt: 1}],[fr, C.fringe, {w: 13 * u, butt: 1, da: [4,1.6,2.6,2.2,5,1.4,3,2].map(function (v) { return n1(v * u); }).join(' ')}],[ed, C.fringeD, 5.4 * u]);
  return L;
}
// the pleated tail that hangs where two swags meet
function theatre_jabot(C) { var P = theatre_pg, hem = theatre_ln([[-22,53],[-11,67],[-3,88],[5,85],[12,66],[22,50]]);
  return theatre_hand([[P([[17,4],[23,8],[28,53],[17,70],[10,89],[1,92],[12,66]]), C.cDeep],[P([[-17,0],[17,0],[22,50],[12,66],[5,85],[-3,88],[-11,67],[-22,53]]), C.cBase],[P([[-17,0],[-9,0],[-11,66],[-22,53]]) + P([[4,0],[9,0],[12,66],[5,84]]), C.cShade],[P([[-3,0],[0,0],[0,86],[-3,88]]), C.cDeep],[hem, C.fringeD, 6],[hem, C.fringe, 3.4]],1.4,1); }
// ---------- the house: a horseshoe of balconies seen from the stage, in true perspective (X across, Z away from us, h above the eye)
function theatre_pr(G, X, Z, h) { return [G.cx + G.f * X / Z, G.hz - G.f * h / Z]; }
function theatre_hs(s, r) { var m = Math.max(-1, Math.min(1, s)), e = Math.abs(s) - 1, th = m * Math.PI / 2; return e > 0 ? [(s < 0 ? -r : r), 1.05 - e * 0.9] : [Math.sin(th) * r, 1.05 + Math.cos(th) * (0.5 + r)]; }
function theatre_house(G, C, dk, X) { var P = theatre_pg, S = theatre_ln, O = theatre_sm, D = theatre_r;
  var F = [], T = G.tiers, f = G.f, hz = G.hz, cx = G.cx, u = G.u, i, j, k, o, q, N = 14, SM = G.ph ? 0.66 : 1.06, w = G.hw + 60 * u;
  var row = function (h, r, a, b, n) { var p = []; a = a == null ? -SM : a; b = b == null ? SM : b; n = n || N; for (k = 0; k <= n; k++) { var z = theatre_hs(a + (b - a) * k / n, r); p.push(theatre_pr(G, z[0], z[1], h)); } return p; };
  var at = function (s, r, h) { var z = theatre_hs(s, r); return theatre_pr(G, z[0], z[1], h); };
  F.push([D(cx - w, 0, w * 2, G.fl + 20 * u), C.wall],[P(row(G.ceil, 1.1).concat([[cx + w, 0],[cx - w, 0]])), C.ceil]);
  var dm = theatre_pr(G, 0,1.75, G.ceil + 0.12); [[0.55, C.gold],[0.5, C.ceil],[0.47, C.dome]].forEach(function (d) { F.push([theatre_e(dm[0], dm[1], f * d[0] / 1.75, f * d[0] / 1.75 * 0.3), d[1]]); });
  F.push([O(row(G.ceil + 0.03,1.1)), C.railSh, 9 * u],[O(row(G.ceil, 1.1)), C.gold, 3 * u]);
  // the boxes: an arch each, drapes hung as their keepers left them, one box shut, one with its lamp on
  var B = G.ph ? 7 : 9, bs = SM * 2 / B, cols = {}, heads = [{}, {}, {}], nb = 0;
  var openings = function (h0, h1) { var a = '', b = '', c = '', d = '', e = '', lit = '', lim = G.hw + 6 * u; for (i = 0; i < B; i++) { nb++; var s0 = -SM + i * bs, m = bs * 0.13, x0 = s0 + m, x1 = s0 + bs - m, xm = (x0 + x1) / 2, sp = h0 + (h1 - h0) * 0.56, hb = h0 - 0.06, kind = 0.2 + 0.79 * hash(nb * 7.7);
      var A = [at(x0,1.1, hb), at(x0,1.1, sp), at(x0,1.1, h1), at(xm, 1.1, h1 - 0.01), at(x1,1.1, h1), at(x1,1.1, sp), at(x1,1.1, hb)], q = function (z) { return PT(z[0], z[1]); }; if (Math.min(Math.abs(A[0][0] - cx), Math.abs(A[6][0] - cx)) > lim) continue;
      var shp = function (z) { return 'M' + q(z[0]) + 'L' + q(z[1]) + 'Q' + q(z[2]) + ' ' + q(z[3]) + 'Q' + q(z[4]) + ' ' + q(z[5]) + 'L' + q(z[6]) + 'Z'; }, mb = [(A[0][0] + A[6][0]) / 2, A[0][1]], inn = shp(A.map(function (z) { return [lerp(z[0], mb[0],0.17), lerp(z[1], mb[1],0.13)]; })); a += shp(A);
      if (kind < 0.1) d += inn; else if (kind > 0.93) lit += inn; else b += inn;
      if (kind >= 0.1) [[A[0], A[1], A[2]],[A[6], A[5], A[4]]].forEach(function (z, n) { var lo = 0.55 + 0.12 * hash(nb * 9 + n * 4), w = A[3][0] - z[1][0], g = 'M' + q(z[0]) + 'L' + q(z[1]) + 'Q' + PT(z[2][0], z[2][1]) + ' ' + PT(z[1][0] + w * 0.94, lerp(z[2][1], A[3][1],0.8)) + 'Q' + PT(z[1][0] + w * 0.8, lerp(z[1][1], z[0][1], lo * 0.5)) + ' ' + PT(z[1][0] + w * 0.16, lerp(z[1][1], z[0][1], lo)) + 'L' + PT(z[0][0] + w * 0.24, z[0][1]) + 'Z'; if (n) d += g; else c += g; });
      if (i) { var c0 = at(s0,1.07, hb), c1 = at(s0,1.07, h1), cw = f * 0.044 / theatre_hs(s0,1.07)[1], wk = n1(Math.max(3, Math.round(cw))); cols[wk] = (cols[wk] || '') + S([[c0[0], c0[1]],[c1[0], c1[1]]]); e += D(c1[0] - cw * 0.85, c1[1], cw * 1.7, cw * 0.75); } }
    F.push([a, C.bayIn],[b, C.bay],[lit, C.railLit],[c, C.seat],[d, C.seat2]); for (var z in cols) F.push([cols[z], C.col, {w: +z, butt: 1}]); cols = {}; F.push([e, C.gold]); };
  var lamps = [];
  for (j = T.length - 1; j >= 0; j--) { var h0 = T[j][0], h1 = T[j][1], hn = j < T.length - 1 ? T[j + 1][0] : G.ceil; openings(h1, hn - 0.02);
    if (dk) { for (k = 0; k < (G.ph ? 22 : 46); k++) { if (hash(k * 0.23 + j * 3) < 0.24 || hash(k * 7 + j * 13) < 0.12) continue; var s = -SM + SM * 2 * (k + 0.5 + 0.8 * (hash(k + j * 50) - 0.5)) / (G.ph ? 22 : 46), z = theatre_hs(s, 1.04), hp = at(s, 1.04, h1 + 0.022 + 0.03 * hash(k * 3 + j)), wd = Math.round(f * (0.044 + 0.016 * hash(k * 11)) / z[1]), hh = heads[k % 3]; if (Math.abs(hp[0] - cx) > G.hw) continue; hh[wd] = (hh[wd] || '') + theatre_d(hp[0], hp[1]) + 'M' + PT(hp[0] - wd * 0.3, hp[1] + wd * 0.85) + 'h' + n1(wd * 0.6); } heads.forEach(function (hh, n) { for (var q in hh) F.push([hh[q], C.head[n], +q]); }); heads = [{}, {}, {}]; }
    F.push([theatre_sp(row(h0,1), row(h1,1)), C.rail],[theatre_sp(row(h0,1), row(h0 + (h1 - h0) * 0.34,1)), C.railSh]);
    // each little lamp lights its own patch of the balcony front, with an edge you can see
    var pa = ''; for (i = 1; i < B; i++) { var a0 = -SM + i * bs, bp = at(a0,0.99, lerp(h0, h1,0.62)), br = f * 0.02 / theatre_hs(a0,1)[1]; if (Math.abs(bp[0] - cx) > G.hw + 10 * u) continue; lamps.push([bp[0], bp[1], br]); var l0 = at(a0 - bs * 0.2,1, h0), l1 = at(a0 - bs * 0.13,1, h1), l2 = at(a0 + bs * 0.13,1, h1), l3 = at(a0 + bs * 0.24,1, h0); pa += 'M' + PT(l0[0], l0[1]) + 'Q' + PT(l1[0], lerp(l0[1], l1[1],0.9)) + ' ' + PT((l1[0] + l2[0]) / 2, (l1[1] + l2[1]) / 2 + 1) + 'Q' + PT(l2[0], lerp(l3[1], l2[1],0.9)) + ' ' + PT(l3[0], l3[1]) + 'Z'; }
    F.push([pa, C.railLit],[O(row(h0,1)), C.goldD, 4.6 * u],[O(row(h1,1)), C.goldD, 5.4 * u],[O(row(h1 + 0.006,1)), C.seat, 3.2 * u]); }
  // under the first tier: the back wall with doors, then the rows of seats
  openings(-0.17, T[0][0] - 0.01); F.push([P(row(-0.29,1).concat([[cx + w, G.fl + 20 * u],[cx - w, G.fl + 20 * u]])), C.carpet],[theatre_sp(row(-0.31,1), row(-0.17,1)), C.rail],[theatre_sp(row(-0.31,1), row(-0.262,1)), C.railSh],[O(row(-0.31,1)), C.goldD, 4 * u],[O(row(-0.17,1)), C.goldD, 5 * u]);
  // the stalls: three curved rows of seats, each with a rounded top and a seam to the next, and the audience at night
  [[2, -0.355], [1.48, -0.36], [1.1, -0.36]].forEach(function (r, i) { var Z = r[0], sw = 0.108, n = Math.min([12, 17, 18][i], 2 * Math.ceil((G.hw + 20 * u) * Z / f / sw) + i % 2), s = '', hd = ['', ''], bd = ['', ''], bk = [], hw2 = Math.round(0.046 * f / Z);
    var at2 = function (x, h) { return theatre_pr(G, x, Math.sqrt(Z * Z - x * x * 0.3), h); };
    for (k = 0; k <= 8; k++) bk.push(at2((k / 4 - 1) * n * sw / 2, r[1] + 0.045)); F.push([O(bk), C.stallD, {w: 0.135 * f / Z, butt: 1}]);
    for (k = 0; k < n; k++) { var x = (k - n / 2) * sw, a = at2(x + 0.005, r[1] - 0.03), b = at2(x + sw - 0.005, r[1] - 0.03), c = at2(x + 0.005, r[1] + 0.1), d = at2(x + sw - 0.005, r[1] + 0.1), e = (d[0] - c[0]) * 0.36;
      s += 'M' + PT(a[0], a[1]) + 'L' + PT(c[0], c[1] + e) + 'Q' + PT(c[0], c[1]) + ' ' + PT(c[0] + e, c[1]) + 'L' + PT(d[0] - e, d[1]) + 'Q' + PT(d[0], d[1]) + ' ' + PT(d[0], d[1] + e) + 'L' + PT(b[0], b[1]) + 'Z';
      if (dk && hash(k * 5 + i * 3) > 0.24) { var hx = (c[0] + d[0]) / 2 + (hash(k + i * 9) - 0.5) * hw2 * 0.4, hy = c[1] + hw2 * (0.1 + 0.3 * hash(k * 3 + i)); hd[k % 2] += theatre_d(hx, hy); bd[k % 2] += 'M' + PT(hx - hw2 * 0.4, hy + hw2 * 1.2) + 'h' + n1(hw2 * 0.8); } }
    F.push([s, C.stall]); hd.forEach(function (q, j) { if (q) F.push([bd[j], C.head[j], n1(hw2 * 1.25)], [q, C.head[j], hw2]); }); });
  o = ''; var lb = {}; lamps.forEach(function (l) { var w = Math.max(3, Math.round(l[2] * 1.6)); lb[w] = (lb[w] || '') + theatre_d(l[0], l[1]); o += S([[l[0], l[1]],[l[0], l[1] + l[2] * 1.6]]); });
  F.push([o, C.goldD, 2.4 * u]); for (q in lb) F.push([lb[q], C.lamp, +q]);
  return {F: F, lamps: lamps};
}
// the chandelier, hanging from (0, 0)
function theatre_chand(C) { var P = theatre_ln; var a = '', b = '', d = '', k; [[34,58,9],[20,36,6]].forEach(function (q, n) { for (k = 0; k <= q[2]; k++) { var x = -q[0] + 2 * q[0] * k / q[2], y = q[1] + Math.sqrt(Math.max(0,1 - x * x / q[0] / q[0])) * q[0] * 0.2; a += P([[0, n ? 6 : 22],[x * 0.5, q[1] - 8],[x, y]]); d += theatre_r(x - 1.5, y - 4,3,6); b += P([[x, y - 8],[x, y - 6]]); } });
  return [[P([[0,-60],[0,6]]), C.goldD, 2],[a, C.goldD, 1.2],[theatre_sm(theatre_arc(0,58,35,7.4, Math.PI, 0,6)), C.gold, 3.4],[theatre_sm(theatre_arc(0,36,21,4.6, Math.PI, 0,6)), C.gold, 2.6],[d, C.railLit],[theatre_pg([[-6,2],[6,2],[3,16],[-3,16]]) + theatre_pg([[-4,62],[4,62],[0,78]]), C.gold],[b, C.lamp, 4]]; }
// ---------- the painted set, cut out of plywood: the ship (waterline at y 0, sailing to the right), the moon, tin stars, clouds and rows of waves
// cut(L, S, a, s): the shapes in S again behind the list, in raw plywood and a little to the side: the thickness of the board
function theatre_cut(C, L, S, a, s, dx) { return [[S.map(function (d) { return theatre_wob(d, a, s, dx || 4, (dx || 4) * 0.8); }).join(''), C.ply]].concat(theatre_hand(L, a, s)); }
function theatre_sail(C, x, y0, y1, a0, a1, b, n, L, S, seed) { var N = theatre_ln;
  var P = function (q, v) { var h = lerp(a0, a1, v); return [x + (q * 2 - 1) * h + b * Math.sin(Math.PI * Math.min(1, v * 1.06) * 0.94), lerp(y0, y1, v) + Math.sin(Math.PI * q) * (y1 - y0) * (0.05 * (1 - v) - 0.1 * v)]; };
  var cell = function (q0, q1, v0, v1) { var p = [], r = [], t = [], m = [], i, n = v1 - v0 > 0.3 ? 5 : 1, w = q1 - q0 > 0.3 ? 4 : 1; for (i = 0; i <= n; i++) { p.push(P(q1, lerp(v0, v1, i / n))); r.unshift(P(q0, lerp(v0, v1, i / n))); } for (i = 0; i <= w; i++) { t.push(P(lerp(q0, q1, i / w), v0)); m.push(P(lerp(q1, q0, i / w), v1)); } return theatre_sm(t) + [p, m, r].map(function (a) { return 'L' + theatre_sm(a).slice(1); }).join('') + 'Z'; };
  var s = '', i, all = cell(0,1,0,1), dr = '', m; S.push(all); L.push([all, C.sail]);
  for (i = 1; i < n; i += 2) { s += cell(i / n, (i + 1) / n, 0, 1); } L.push([s, C.stripe]);
  L.push([cell(0,0.15,0,1), C.sailSh],[cell(1 / n + 0.02,1 / n + 0.09,0.1,0.97), C.stripeSh]);
  // a seam between the cloths, the hem at the foot, a band of reef points
  for (i = 1; i < 5; i++) { m = []; for (var j = 0; j <= 4; j++) m.push(P(i / 5, 0.04 + j * 0.23)); if (n < 6 || i % 2) dr += theatre_sm(m); } L.push([dr, C.seam, 1.1]); m = []; for (i = 0; i <= 5; i++) m.push(P(0.05 + i * 0.176, 0.94)); L.push([theatre_sm(m), C.sailSh, 2.6]);
  if (y1 - y0 > 150) { dr = ''; for (i = 1; i < 9; i++) { m = P(0.02 + i * 0.1, 0.3); dr += N([[m[0], m[1] - 2],[m[0] - 1, m[1] + 9]]); } m = []; for (i = 0; i <= 5; i++) m.push(P(0.03 + i * 0.176, 0.3)); L.push([theatre_sm(m), C.sailSh, 1.6],[dr, C.rope, 1.5]); }
  L.push([N([[x - a0 - 8, y0 + 2],[x + a0 + 6, y0 + 1]]), C.mastD, 6.4],[N([[x - a0 - 7, y0 - 0.4],[x + a0 + 3, y0 - 1]]), C.mast, 2.6]); return P; }
function theatre_ship(C) { var P = theatre_pg, N = theatre_ln, R = theatre_sm;
  var L = [], S = [], hull = P([[-186,-134],[-120,-122],[-117,-92],[-66,-84],[-62,-52],[0,-44],[100,-54],[104,-78],[150,-84],[206,-94],[196,-58],[172,-8],[140,44],[-138,44],[-160,2],[-176,-60]]), k, o, x;
  // bowsprit, masts and ropes
  L.push([N([[-14,-376],[98,-306],[262,-118]]) + N([[-14,-376],[-108,-272],[-182,-136]]) + N([[-14,-262],[-108,-204]]) + N([[92,-214],[206,-92]]), C.rope, 1.8]);
  o = N([[170,-78],[266,-122]]); L.push([o, C.mastD, 8.6],[N([[172,-81],[262,-122]]), C.mast, 3.4]);
  [[-14,-40,-384,10],[92,-70,-318,8],[-110,-90,-282,7.4]].forEach(function (m) { L.push([N([[m[0], m[1]],[m[0] + 2, m[2]]]), C.mastD, m[3]],[N([[m[0] - 2, m[1]],[m[0] - 0.4, m[2] + 3]]), C.mast, m[3] * 0.4]); });
  // the jib in front
  o = 'M' + PT(100,-286) + 'Q' + PT(196,-206) + ' ' + PT(248,-124) + 'Q' + PT(188,-122) + ' ' + PT(138,-98) + 'Q' + PT(138,-200) + ' ' + PT(100,-286) + 'Z'; S.push(o); L.push([o, C.sail],['M' + PT(100,-286) + 'Q' + PT(146,-198) + ' ' + PT(154,-107) + 'L' + PT(138,-98) + 'Q' + PT(138,-200) + ' ' + PT(100,-286) + 'Z', C.sailSh],['M' + PT(164,-218) + 'Q' + PT(218,-168) + ' ' + PT(246,-126) + 'L' + PT(220,-121) + 'Q' + PT(202,-168) + ' ' + PT(164,-218) + 'Z', C.stripe]);
  theatre_sail(C, -112,-254,-148,32,43,14,5, L, S, 1);
  
  theatre_sail(C, 92,-292,-220,30,41,14,5, L, S, 5); theatre_sail(C, 92,-206,-96,45,53,20,7, L, S, 8);
  theatre_sail(C, -14,-352,-272,37,52,19,5, L, S, 13); L.push([P([[-33,-280],[6,-282],[1,-262],[-28,-261]]), C.mastD],[P([[-36,-286],[9,-287],[8,-280],[-35,-279]]), C.trim]);
  theatre_sail(C, -14,-250,-72,58,70,26,7, L, S, 21);
  // the hull: planks, gilded rails, windows
  S.push(hull); L.push([hull, C.hull],[P([[-174,-52],[-60,-14],[40,-8],[120,-20],[184,-34],[172,-8],[140,44],[-138,44],[-160,2]]), C.hullD],[P([[-181,-96],[-118,-72],[-60,-36],[30,-28],[110,-38],[199,-66],[193,-50],[112,-24],[30,-14],[-62,-22],[-120,-56],[-177,-78]]), C.navy],[P([[-178,-80],[-120,-58],[-62,-24],[30,-16],[111,-28],[196,-56],[193,-50],[112,-23],[30,-10],[-62,-18],[-120,-51],[-176,-72]]), C.navyD]);
  L.push([N([[-172,-40],[-96,-14],[-60,-5]]) + N([[-40,0],[44,4],[120,-6],[178,-22]]) + N([[-164,-14],[-100,6],[20,16]]) + N([[70,14],[128,6],[166,-6]]) + N([[-184,-118],[-148,-111]]) + N([[-116,-83],[-66,-72]]) + N([[140,-72],[203,-82]]), C.hullHi, 1.8]);
  o = N([[-182,-97],[-118,-73],[-60,-37],[30,-29],[110,-39],[200,-67]]); L.push([o, C.trim, 3.6]);
  o = N([[-190,-135],[-119,-123]]) + N([[-118,-93],[-65,-85]]) + N([[-63,-53],[0,-45],[101,-55]]) + N([[103,-79],[150,-85],[210,-95]]); L.push([o, C.goldD, 7.4],[o.replace(/M/g, 'M'), C.trim, 4]);
  var ra = '', rb = ''; [[-180,-136,-124,-126,5],[-112,-94,-70,-88,4],[-54,-54,94,-57,9],[108,-82,196,-94,6]].forEach(function (r, n) { for (k = 0; k <= r[4]; k++) { x = lerp(r[0], r[2], k / r[4]); var y = lerp(r[1], r[3], k / r[4]) + (r[4] > 8 ? Math.sin(Math.PI * k / r[4]) * 7 : 0); ra += N([[x, y],[x, y - 11]]); rb += (k ? 'L' : 'M') + PT(x, y - 12); } }); L.push([ra, C.mast, 2.8],[rb, C.trim, 3.6]);
  // round windows along the side, tall ones astern, the lantern, and a carved scroll at the bow
  [[-90,-31],[-41,-7],[8,1],[88,-10]].forEach(function (p, n) { L.push([theatre_c(p[0], p[1],10.6), C.trim],[theatre_c(p[0], p[1],7), C.win]); L.push([P([[p[0] - 6, p[1] + 1],[p[0] + 1, p[1] - 6.4],[p[0] + 5, p[1] - 4],[p[0] - 3, p[1] + 5]]), C.winF]); });
  [-164,-142].forEach(function (x, n) { var y = -72 + n * 9; L.push([theatre_rr(x - 7.4, y - 11,14.8,25,7), C.trim],[theatre_rr(x - 4.8, y - 8,9.6,19,4.6), n ? C.win : C.winF],[N([[x, y - 9],[x, y + 12]]), C.goldD, 1.6]); });
  o = P([[-208,-188],[-190,-187],[-186,-162],[-211,-164]]); S.push(o); L.push([N([[-186,-134],[-198,-160]]), C.mastD, 4],[o, C.goldD],[P([[-204,-183],[-194,-183],[-191,-167],[-207,-168]]), C.winF],[P([[-212,-187],[-187,-186],[-199,-200]]), C.trim]);
  L.push([R([[190,-84],[214,-92],[226,-106],[217,-118],[206,-112],[210,-103],[216,-106]]), C.goldD, 8],[R([[190,-84],[214,-92],[226,-106],[217,-118],[206,-112],[210,-103],[216,-106]]), C.trim, 4.6]);
  L.push([N([[152,-48],[153,-16]]) + R([[139,-26],[143,-13],[153,-14],[163,-13],[167,-26]]) + N([[145,-41],[160,-42]]), C.sail, 3]);
  return theatre_cut(C, L, S, 1.5,2.2,4.4); }
// the three pennants: where they fly from, and one of them as points
var theatre_FLAGS = [[-12,-384,64,16],[94,-318,40,12],[-108,-282,46,11]];
function theatre_flag(f, t) { var a = [], b = [], i; for (i = 0; i <= 8; i++) { var q = i / 8, y = f[1] + 7 + Math.sin(t * 4 - q * 5.4) * 5 * q - q * 3; a.push([f[0] - 4 - q * f[2], y - f[3] * 0.5 * (1 - q * 0.62)]); b.unshift([f[0] - 4 - q * f[2], y + f[3] * 0.5 * (1 - q * 0.62)]); } return a.concat([[a[8][0] + 11, (a[8][1] + b[0][1]) / 2]], b); }
// a paper moon, with a fold down its middle
function theatre_moon(C) { var P = theatre_pg, N = theatre_sm, S = theatre_arc; var m = P(S(0,0,60,60,-2.36,2.06,26).concat(S(-27,-6,47,47,1.86,-2.1,20))), L = [[m, C.moon],[P(S(0,0,60,60,0.1,2.06,14).concat(S(-11,-9,56,57,1.96,0.24,12))), C.moonSh]];
  L.push([N(S(-13,-3,53,53,-1.5,1.42,12)), C.moonHi, 2.4]); return theatre_cut(C, L, [m],1.4,0.7,4); }
// a tin star
function theatre_tin(C, r, s) { var P = theatre_pg; var p = [], i; for (i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5 + 0, q = (i % 2 ? r * 0.45 : r); p.push([Math.cos(a) * q, Math.sin(a) * q]); } return [[P(p.map(function (z) { return [z[0] + 2, z[1] + 2]; })), C.moonSh],[P(p), C.moon],[P([p[0], p[1],[0,0], p[9]]) + P([p[6], p[7],[0,0], p[5]]), C.moonSh]]; }
// two clouds, each drawn on its own
function theatre_cloud(C, k) { var d = k ? 'M-72 16Q-82 2 -62 -3Q-54 -18 -36 -13Q-20 -32 2 -20Q22 -30 34 -13Q56 -16 60 0Q78 4 70 16Z' : 'M-60 17Q-72 3 -52 -2Q-52 -20 -32 -19Q-22 -42 4 -35Q26 -31 27 -14Q46 -18 50 0Q68 4 60 17Z', s = k ? 'M-72 16Q-78 8 -72 3Q-50 10 -32 4Q-10 10 8 3Q28 10 44 4Q58 8 72 5Q75 10 70 16Z' : 'M-60 17Q-66 9 -59 3Q-42 10 -26 4Q-8 11 12 3Q30 10 58 5Q65 10 60 17Z';
  return theatre_cut(C, [[d, C.cloud],[s, C.cloudSh]],[d],1, k + 1,3.6); }
// one row of cut-out waves, drawn round (0, 0) on its middle; no two crests alike
function theatre_wave(C, w) { var x = -w.x, A = w.A, b = w.base - w.y, u = w.P / 124, c = C.w[w.n], L = [], cr = [], i = 0, end = w.x, d, fo = '', sh = '', li = '', un = -1e9, pen = '';
  while (x < end - w.P * 0.5) { var h = hash(i * 2.7 + w.n * 11 + 3), P = w.P * (0.72 + 0.56 * h), a = A * (0.7 + 0.52 * hash(i * 5.1 + w.n * 7 + 1)); if (x + P > end - w.P * 0.4) P = end - x; cr.push([x, P, a, hash(i * 9.3 + w.n) > 0.8 && i ? 1 : 0]); x += P; i++; }
  var q = function (r, m, n) { return PT(r[0] + m * r[1], n * r[2]); }, top = function (list) { return list.map(function (r) { return r[3] ? 'Q' + q(r, 0.3,-0.05) + ' ' + q(r, 0.46,-0.52) + 'Q' + q(r, 0.55,-0.72) + ' ' + q(r, 0.66,-0.46) + 'Q' + q(r, 0.8,0) + ' ' + q(r, 1,0) : 'Q' + q(r, 0.3,-0.02) + ' ' + q(r, 0.42,-0.55) + 'Q' + q(r, 0.5,-1.04) + ' ' + q(r, 0.72,-1.02) + 'Q' + q(r, 0.97,-0.98) + ' ' + q(r, 0.95,-0.6) + 'Q' + q(r, 0.88,-0.82) + ' ' + q(r, 0.76,-0.76) + 'Q' + q(r, 0.63,-0.66) + ' ' + q(r, 0.68,-0.34) + 'Q' + q(r, 0.76,0) + ' ' + q(r, 1,0); }).join(''); };
  var x0 = cr[0][0], e0 = w.P * 0.12; d = 'M' + PT(x0 - e0, b) + 'L' + PT(x0 - e0, A * 0.5) + 'Q' + PT(x0 - e0 * 0.8,0) + ' ' + PT(x0,0) + top(cr) + 'Q' + PT(end + e0 * 0.8,0) + ' ' + PT(end + e0, A * 0.6) + 'L' + PT(end + e0 * 0.7, b) + 'Z';
  var done = cr.filter(function (r) { return r[0] > un; }), dn = d; if (done.length < cr.length) { var xs = done[0][0], j, jag = ''; for (j = 0; j < 6; j++) { var ya = b * (1 - j / 6), le = (10 + 44 * hash(j * 3 + 5)) * u, hh = b / 6, g = (4 + 8 * hash(j + 60)) * u; jag += 'L' + PT(xs - le, ya - hh * 0.06) + 'L' + PT(xs - le - 5 * u, ya - hh * 0.45) + 'L' + PT(xs - le + 9 * u, ya - hh * 0.8) + 'L' + PT(xs + g, ya - hh * 0.86); } dn = 'M' + PT(xs, 0) + top(done) + 'Q' + PT(end + e0 * 0.8,0) + ' ' + PT(end + e0, A * 0.6) + 'L' + PT(end + e0 * 0.7, b) + jag + 'Z'; }
  cr.forEach(function (r, i) { var f = r[3] ? 'M' + q(r, 0.3,-0.12) + 'Q' + q(r, 0.38,-0.2) + ' ' + q(r, 0.46,-0.52) + 'Q' + q(r, 0.55,-0.72) + ' ' + q(r, 0.66,-0.46) + 'Q' + q(r, 0.54,-0.42) + ' ' + q(r, 0.3,-0.12) + 'Z' : 'M' + q(r, 0.24,-0.08) + 'Q' + q(r, 0.37,-0.24) + ' ' + q(r, 0.42,-0.55) + 'Q' + q(r, 0.5,-1.04) + ' ' + q(r, 0.72,-1.02) + 'Q' + q(r, 0.97,-0.98) + ' ' + q(r, 0.95,-0.6) + 'Q' + q(r, 0.88,-0.87) + ' ' + q(r, 0.72,-0.84) + 'Q' + q(r, 0.57,-0.8) + ' ' + q(r, 0.51,-0.42) + 'Q' + q(r, 0.44,-0.12) + ' ' + q(r, 0.24,-0.08) + 'Z';
    if (r[0] <= un) { pen += f.slice(0,-1); return; } fo += f; if (!r[3]) sh += 'M' + q(r, 0.72,-0.8) + 'Q' + q(r, 0.6,-0.68) + ' ' + q(r, 0.68,-0.34) + 'Q' + q(r, 0.76,0) + ' ' + q(r, 1,0.02) + 'Q' + q(r, 0.72,0.36) + ' ' + q(r, 0.58,-0.12) + 'Q' + q(r, 0.52,-0.62) + ' ' + q(r, 0.72,-0.8) + 'Z';
    li += 'M' + q(r, 0.06,0.3 + 0.2 * hash(i + 4)) + 'Q' + q(r, 0.34,0.3) + ' ' + q(r, 0.46,0.02 + 0.1 * hash(i)); });
  if (dn !== d) { L.push([d, C.raw],[pen + theatre_ln([[x0 + 8 * u, b * 0.55],[x0 + 60 * u, b * 0.5]]) , C.pencil, 1.8 * u]); }
  // the paint: two flat tones, a stiff brush where they meet, foam
  var lo = done[0][0], ww = end - lo; L.push([dn, c[1]],['M' + PT(lo + (dn === d ? -e0 : 24 * u), b * 0.72) + 'Q' + PT(lo + ww * 0.2, b * 0.46) + ' ' + PT(lo + ww * 0.42, b * 0.62) + 'Q' + PT(lo + ww * 0.7, b * 0.84) + ' ' + PT(end + e0 * 0.8, b * 0.5) + 'L' + PT(end + e0 * 0.7, b) + 'L' + PT(lo + (dn === d ? -e0 : 14 * u), b) + 'Z', c[0]],[sh, c[0]]);
  L.push([li, C.w[Math.min(2, w.n + 1)][1],2.6 * u],[fo, C.foam]);
  if (w.n === 2) { var F = function (fx, fy, s) { return 'M' + PT(fx + 17 * s, fy) + 'Q' + PT(fx + 6 * s, fy - 11 * u) + ' ' + PT(fx - 11 * s, fy - 1 * u) + 'L' + PT(fx - 23 * s, fy - 9 * u) + 'L' + PT(fx - 19 * s, fy + 1 * u) + 'L' + PT(fx - 24 * s, fy + 8 * u) + 'L' + PT(fx - 10 * s, fy + 2 * u) + 'Q' + PT(fx + 5 * s, fy + 10 * u) + ' ' + PT(fx + 17 * s, fy) + 'Z'; }; L.push([F(w.x * 0.12, b * 0.6, u), C.trim],[theatre_d(w.x * 0.12 + 8 * u, b * 0.57), C.navyD, 3 * u],[F(w.x * -0.56, b * 0.66, -u * 0.9), C.trim],[theatre_d(w.x * -0.56 - 8 * u, b * 0.63), C.navyD, 3 * u]); }
  L = theatre_hand(L, 1.3 * u, w.n + 1); return [[theatre_wob(d, 1.3 * u, w.n + 1,4 * u, 0), C.ply],[theatre_r(x0 - e0, b - 5 * u, end - x0 + e0 * 2 + 3 * u, 7 * u), C.ply]].concat(L, [[theatre_r(x0 - e0, b - 5 * u, end - x0 + e0 * 1.8,5 * u), C.woodD]]); }
// ---------- the wings: each thing stands on (0, 0)
// the stool, with the script left open on it
function theatre_stool(C) { var P = theatre_ln; return theatre_hand([[P([[-15,-50],[-26,-1]]) + P([[15,-50],[23,-1]]) + P([[2,-50],[1,-5]]), C.woodD, 6.4],[P([[-20,-22],[19,-25]]), C.woodD, 4],[P([[-17,-50],[-28,-2]]) + P([[13,-50],[21,-2]]), C.wood, 2.6],[theatre_e(0,-54,32,8.4), C.woodD],[theatre_e(0,-57,32,8), C.wood],[theatre_pg([[-25,-62],[-2,-57],[25,-64],[21,-70],[-1,-64],[-22,-68]]), C.sail],[theatre_pg([[-2,-57],[25,-64],[21,-70],[-1,-64]]), C.sailSh],[P([[-17,-65],[-7,-63]]) + P([[-18,-62.6],[-9,-60.6]]), C.stripe, 1.4],[P([[4,-62.6],[15,-65.6]]) + P([[5,-60.4],[12,-62.2]]), C.line, 1.2]],0.9,2); }
// the trunk of props, lid open: a sword, a horn, a red cloth, a scroll
function theatre_trunk(C) { var P = theatre_pg, N = theatre_ln, S = theatre_r;
  var L = [];
  L.push(['M-94 -76L-106 -156Q-107 -172 -88 -176L82 -182Q102 -181 104 -162L94 -76Z', C.trunkD],['M-84 -80L-95 -152Q-95 -164 -82 -167L78 -172Q92 -171 93 -158L84 -80Z', C.inside],['M-84 -80L-88 -106L86 -112L84 -80Z', C.insideSh],[P([[34,-158],[66,-161],[69,-126],[38,-122]]), C.sail],[P([[39,-153],[62,-155],[64,-138],[41,-135]]), C.navy],[N([[43,-129],[60,-132]]), C.line, 1.8]);
  L.push([N([[-52,-70],[-78,-164]]), C.chromeD, 9],[N([[-54,-70],[-80,-164]]), C.chrome, 4.6],[N([[-78,-164],[-86,-194]]), C.strap, 7],[theatre_d(-87,-198), C.trim, 11],[N([[-100,-157],[-57,-169]]), C.goldD, 8],[N([[-99,-158.6],[-59,-170]]), C.trim, 4.4]);
  L.push(['M-26 -76Q-14 -118 6 -138L20 -126Q0 -112 -8 -72Z', C.trim],['M-26 -76Q-14 -118 6 -138L10 -134Q-8 -114 -17 -74Z', C.goldHi],[P([[-8,-148],[22,-164],[36,-130],[12,-120]]), C.trim],[theatre_e(29,-147,6.6,18), C.goldD],['M-62 -76Q-54 -100 -36 -92Q-20 -104 -8 -92Q8 -98 14 -78Z', C.cBase],['M-40 -76Q-36 -92 -20 -90Q-28 -84 -26 -76Z', C.cShade]);
  L.push([S(-100,-82,200,80), C.trunk],[S(-100,-20,200,18), C.trunkD],[N([[-96,-58],[-70,-56]]) + N([[-40,-60],[30,-57]]) + N([[-34,-38],[20,-39]]) + N([[72,-52],[96,-54]]), C.trunkHi, 2],[S(-104,-90,208,12), C.trunkD],[S(-104,-91,208,6), C.trunkHi]);
  [-60,56].forEach(function (x, n) { L.push([S(x - 8,-78,16,76), C.strap],[S(x - 11,-58 + n * 5,22,17), C.trim],[S(x - 5,-53 + n * 5,10,7), C.strap]); });
  L.push([P([[-100,-82],[-78,-82],[-100,-62]]) + P([[100,-2],[80,-2],[100,-21]]) + P([[-100,-2],[-82,-2],[-100,-20]]), C.trim],[S(-13,-88,25,22), C.trim],[theatre_c(0,-79,3.2), C.ink],[N([[0,-78],[0,-71]]), C.ink, 2.6]);
  return theatre_hand(L, 1.6,1); }
// a list of shapes moved sideways
function theatre_shift() { var a = [].slice.call(arguments), x = a.pop(); return a.map(function (q) { return [theatre_wob(q[0], 0, 0, x, 0), q[1], q[2]]; }); }
// the costume rail: a sea captain's coat, a red dress, a striped shirt, two empty hangers and a plumed hat
function theatre_rail(C) { var P = theatre_pg, N = theatre_ln, S = theatre_d;
  var L = [], k, Y = -262, both = function (x, a) { return P(a.map(function (p) { return [x + p[0], p[1]]; })) + P(a.map(function (p) { return [x - p[0], p[1]]; })); };
  L.push([N([[-104,-8],[-102,-276]]) + N([[112,-8],[112,-276]]) + N([[-104,-20],[112,-20]]), C.chromeD, 6.4],[N([[-105.6,-10],[-103.6,-274]]) + N([[110.4,-10],[110.4,-274]]), C.chrome, 2.6],[N([[-118,-9],[-90,-9]]) + N([[98,-9],[126,-9]]), C.chromeD, 6],[S(-115,-4) + S(-93,-4) + S(101,-4) + S(123,-4), C.ink, 9]);
  var hang = function (x, t) { L.push([theatre_sm([[x - 5, Y - 8],[x, Y - 16],[x + 5, Y - 8],[x, Y + 1],[x, Y + 7]]), C.chromeD, 2.4],[N([[x - 22, Y + 20 + (t || 0)],[x, Y + 7],[x + 22, Y + 20 - (t || 0)]]), C.woodD, 4.6]); };
  hang(88,-4); hang(76,5);
  hang(24); L.push([both(24,[[0, Y + 36],[10, Y + 24],[17, Y + 24],[15, Y + 44],[12, Y + 92],[0, Y + 96]]), C.dress], '', ['M12 -172Q-2 -120 -24 -84L-12 -76L2 -84L16 -74L30 -84L46 -76L72 -88Q50 -122 36 -172Z', C.dress],['M24 -170L18 -82L30 -84L32 -168Z', C.dressSh],['M36 -170Q46 -126 60 -84L72 -88Q50 -122 36 -172Z', C.dressSh],[N([[13,-172],[35,-172]]), C.sail, 5]);
  hang(-66); L.push([both(-66,[[0, Y + 14],[15, Y + 11],[30, Y + 24],[37,-138],[23,-136],[21, Y + 62],[31,-62],[0,-60]]), C.navy],[P([[-66, Y + 24],[-62, Y + 26],[-60,-60],[-66,-60]]), C.navyD],[both(-66,[[1, Y + 18],[12, Y + 12],[15, Y + 60],[3, Y + 98]]), C.trim],[both(-66,[[23,-152],[38,-154],[38,-138],[22,-137]]), C.trim],[[0,1,2,3].map(function (n) { return S(-74,-150 + n * 20) + (n === 2 ? '' : S(-58,-150 + n * 20)); }).join(''), C.trim, 5.4],[N([[-88,-110],[-90,-70]]) + N([[-48,-120],[-46,-74]]), C.navyD, 2.4]);
  hang(-16,3); L.push([both(-16,[[0, Y + 14],[14, Y + 11],[29, Y + 24],[34,-186],[22,-185],[19, Y + 50],[20,-100],[0,-98]]), C.sail]); var st = ''; for (k = 0; k < 6; k++) st += P([[-36, Y + 36 + k * 21],[4, Y + 34 + k * 21],[4, Y + 42 + k * 21],[-36, Y + 45 + k * 21]]); L.push([st, C.stripe],[P([[-6, Y + 40],[4, Y + 40],[4,-100],[-4,-99]]), C.shadow]);
  L.push([N([[-103, Y - 12],[112, Y - 14]]), C.chromeD, 6.6],[N([[-102, Y - 13.6],[111, Y - 15.6]]), C.chrome, 2.8]);
  // the hat on the end post
  L.push.apply(L, theatre_shift(['M88 -276Q92 -304 114 -304Q136 -302 137 -276Q112 -268 88 -276Z', C.navy],['M74 -276Q82 -288 100 -278Q120 -272 146 -284Q150 -274 138 -266Q112 -254 86 -264Q74 -268 74 -276Z', C.navyD],['M128 -290Q146 -322 172 -318Q168 -306 158 -304Q162 -296 150 -294Q148 -286 134 -284Z', C.sail],[theatre_sm([[132,-286],[148,-306],[166,-315]]), C.sailSh, 2], -34));
  return theatre_hand(L, 1.7,4); }
// a stage lamp hanging from (0, 0), pointing straight down: k 0 short with barn doors, 1 a long one
function theatre_lamp(C, col, k) { var P = theatre_pg, N = theatre_ln; var y = k ? 88 : 56, L = [[N([[0,-9],[0,8]]), C.ironD, 6],[N([[-17,34],[-17,12],[-9,7],[10,7],[17,13],[17,34]]), C.ironHi, 3.4], k ? [P([[-13,14],[13,14],[13,44],[10,48],[12,88],[-12,88],[-10,48],[-13,44]]), C.iron] : [P([[-12,13],[12,12],[16,27],[16,56],[-15,56],[-15,26]]), C.iron],[k ? P([[6,14],[13,14],[13,44],[10,48],[12,88],[5,88]]) : P([[6,13],[12,12],[16,27],[16,56],[8,56],[8,26]]), C.ironD],[N([[-9,21],[3,21]]) + N([[-9,27],[3,27]]) + N([[-9,33],[3,33]]), C.ironHi, 1.8],[theatre_d(-17,36) + theatre_d(17,36), C.ironHi, 6.4]];
  if (!k) L.push([P([[-17,56],[-31,76],[-23,79],[-11,58]]) + P([[17,56],[28,80],[20,82],[11,58]]), C.ironD]); L.push([theatre_e(0, y, 14,4.6), col],[theatre_e(1, y, 8,2.6), C.lens]); return theatre_hand(L, 0.8,2 + k); }
// a sandbag on its rope: tied neck at (0, 0)
function theatre_bag(C) { return theatre_hand([['M-7 4Q-27 18 -26 42Q-25 60 2 61Q27 61 24 39Q24 16 7 4Z', C.bag],['M4 4Q12 24 8 40Q4 54 -14 58Q-6 61 2 61Q27 61 24 39Q24 16 7 4Z', C.bagSh],[theatre_sm([[-22,30],[0,36],[22,29]]), C.bagSh, 2],['M-9 4Q-13 -8 -6 -10L6 -9Q13 -8 9 4Z', C.bag],[theatre_ln([[-8,3],[8,2]]), C.hempD, 5]],1.2,1); }

SCENES.theatre = function (W, H, dk, rnd) { var P = theatre_pg, S = theatre_ln, R = theatre_sm, O = theatre_r, E = theatre_group, Y = theatre_wob;
  var G = theatre_geo(W, H), ph = G.ph, u = G.u, C = Object.assign({}, theatre_C[dk ? 'D' : 'L']), far = Lay(0), mid = Lay(0), near = Lay(0), i, k, o, X = 'th' + (dk ? 'd' : 'l') + Math.round(W), cx = G.cx, hw = G.hw, defs = '';
  // ---- the house beyond the stage, and the golden arch round it
  var CH = Object.assign({}, C, C.house), hs = theatre_house(G, CH, dk, X), F = hs.F, ch = theatre_pr(G, 0,1.6, ph ? 1.16 : 0.98); F.push(E(theatre_chand(C), ph ? cx + 30 * u : cx + 16 * u, ch[1] - 30 * u, u * (ph ? 0.9 : 0.92)));
  var ax = hw * 0.99, aw = (ph ? 17 : 34) * u, ay = G.val[0] + G.val[1] * 0.62, ar = H * (ph ? 0.16 : 0.24), ring = function (a, b) { var q = ax - a, v = ax - b, yy = ay + ar, f = G.fl + 30 * u, A = function (e, d, z, x) { return 'A' + n1(e - 0.05) + ' ' + n1(ar - d) + ' 0 0 ' + z + ' ' + PT(x, yy); }; return 'M' + PT(cx - q, f) + 'L' + PT(cx - q, yy) + A(q, a, 1, cx + q) + 'L' + PT(cx + q, f) + 'L' + PT(cx + v, f) + 'L' + PT(cx + v, yy) + A(v, b, 0, cx - v) + 'L' + PT(cx - v, f) + 'Z'; };
  F = F.concat(theatre_hand([[ring(-60 * u, aw), C.archSh],[ring(aw * 0.1, aw * 0.26), C.archHi],[ring(aw * 0.36, aw * 0.8), C.archF],[ring(aw * 0.86, aw), C.archD]],1.2 * u, 2));
  theatre_paint(far, F, '');

  // ---- the stage: boards running away from us, a pool of light with an edge, tape where the actors stand
  var M = [], fl = G.fl, vy = H * 0.3, fx = function (x, y) { return cx + (x - cx) * (y - vy) / (H - vy); }, bw = (ph ? 62 : 80) * u, nb = Math.ceil((W / 2 + 160) / (bw * (fl - vy) / (H - vy))) + 1, o2 = '', o3 = '';
  M.push([O(-50, fl, W + 100, H - fl + 50), C.fl]); o = '';
  for (i = -nb; i <= nb; i++) { var xb = cx + (i + 0.22 * (hash(i + 90) - 0.5)) * bw; if ((fx(xb, H) < -90 && fx(xb, fl) < -90) || (fx(xb, H) > W + 90 && fx(xb, fl) > W + 90)) continue; var y0 = fl; o += S([[fx(xb, y0), y0],[fx(xb, H + 40), H + 40]]); if (hash(i + 40) < 0.34) o2 += P([[fx(xb, fl), fl],[fx(xb + bw, fl), fl],[fx(xb + bw, H + 40), H + 40],[fx(xb, H + 40), H + 40]]); if (hash(i * 3 + 2) < 0.6) { var yj = lerp(fl, H, 0.3 + 0.6 * hash(i * 3)); o3 += S([[fx(xb, yj), yj],[fx(xb + bw, yj), yj]]); } }
  M.push([o2, C.flAlt]); var py = H * (ph ? 0.84 : 0.945), pw = G.waves[2].x * (ph ? 0.72 : 0.6);
  M.push([o, C.flLn, 1.5 * u],[o3, C.flLn, 1.7 * u],[theatre_e(cx - 20 * u, py, pw * 1.12, H * (ph ? 0.056 : 0.062)), 'url(#' + X + 'pl)'], '');
  M.push([P([[cx - G.waves[2].x - 70 * u, H * (ph ? 0.8 : 0.915)],[cx - G.waves[2].x, G.waves[2].base - 4 * u],[cx + G.waves[2].x, G.waves[2].base - 4 * u],[cx + G.waves[2].x - 30 * u, H * (ph ? 0.8 : 0.915)]]), C.shadow]);
  if (!ANIM) M = M.concat(theatre_set(G, C, X, 0));
  theatre_paint(mid, M, theatre_rgd(X + 'pl', [[0, C.pool, dk ? 0.85 : 0.95],[0.6, C.pool, dk ? 0.5 : 0.7],[1, C.pool, 0]]) + theatre_lg(X + 'e0', [[0, C.cDeep, 0.6],[1, C.cDeep, 0]], 1, 0) + theatre_lg(X + 'e1', [[0, C.cDeep, 0],[1, C.cDeep, 0.6]], 1, 0));

  // ---- in the wings: the rail of costumes, the trunk of props, a stool with the script on it
  var N = [], T = ph ? [[W - 60, H * 0.925,0.6 * G.k],[W - 76, H * 0.845,0.54 * G.k],[46, H * 0.9,0.66 * G.k]] : [[W - 292 * u, H * 0.97,0.9 * u],[W - 138 * u, H * 0.93,0.98 * u],[238 * u, H * 0.962,1.06 * u]], cast = function (x, y, w, h) { return P([[x - w, y - 5 * u],[x + w, y - 5 * u],[x + w - 8 * u, y + 6 * u],[x - w - h, y + 13 * u],[x - w - h * 0.8, y + 3 * u]]); };
  N.push([cast(T[1][0], T[1][1],112 * T[1][2], 40 * u), C.shadow], E(theatre_rail(C), T[1][0], T[1][1], T[1][2]),[cast(T[0][0], T[0][1],98 * T[0][2],34 * u) + cast(T[2][0], T[2][1],25 * T[2][2], 24 * u), C.shadow], E(theatre_trunk(C), T[0][0], T[0][1], T[0][2]), E(theatre_stool(C), T[2][0], T[2][1], T[2][2]));
  // one pipe across the top, its cable looped between the lamps, no two aimed alike
  var ry = G.rig, lm = (ph ? [[0.17,-22,0,0],[0.41,-7,1,1],[0.68,11,2,0],[0.9,25,0,1]] : [[0.13,-27,0,0],[0.275,-17,1,1],[0.425,-6,2,0],[0.57,7,0,1],[0.715,17,1,0],[0.865,27,2,0]]).map(function (l) { return [l[0] * W, ry + 4 * u, l[1], l[2], l[3]]; }), ls = u * (ph ? 0.78 : 0.94), rs = G.bags = ph ? [[14, H * 0.33,0.62],[W - 17, H * 0.41,0.56]] : [[58 * u, H * 0.4,1],[126 * u, H * 0.27,0.84],[W - 66 * u, H * 0.24,0.9]];
  o = ''; for (i = 0; i < lm.length - 1; i++) { var x0 = lm[i][0] + 10 * u, x1 = lm[i + 1][0] - 10 * u, sg = (10 + 22 * hash(i * 3 + 5)) * u; o += R([[x0, ry + 3 * u],[lerp(x0, x1,0.3), ry + sg],[lerp(x0, x1,0.7), ry + sg * 0.7],[x1, ry + 3 * u]]); } 
  N.push([S([[-20, ry],[W + 20, ry + 2 * u]]), C.ironD, 9 * u],[S([[-20, ry - 2.4 * u],[W + 20, ry - 0.4 * u]]), C.ironHi, 2.6 * u],[o, C.cable, 3 * u]);
  G.spots = ph ? [0,3] : [0,5]; lm.forEach(function (l, n) { if (!ANIM || G.spots.indexOf(n) < 0) N.push(E(theatre_lamp(C, C.gels[l[3]], l[4]), l[0], l[1], ls, l[2])); });
  if (!ANIM) { rs.forEach(function (r) { var l = S([[r[0],-10],[r[0], r[1]]]); N.push([l, C.hempD, 5 * u],[l, C.hemp, 2.2 * u], E(theatre_bag(C), r[0], r[1] + 8 * u, r[2] * u)); });
  }
  if (dk) { defs = theatre_rgd(X + 'lp', [[0, '#FFE9B0', 0.75],[0.4, '#FFC766', 0.28],[1, '#FFC766', 0]]); N.push('<g fill="url(#' + X + 'lp)">' + lm.map(function (l, n) { if (ANIM && G.spots.indexOf(n) >= 0) return ''; var a = l[2] * Math.PI / 180, y = (l[4] ? 90 : 58) * ls; return '<circle cx="' + n1(l[0] - Math.sin(a) * y) + '" cy="' + n1(l[1] + Math.cos(a) * y) + '" r="' + n1(46 * ls) + '"/>'; }).join('') + '</g>'); }
  theatre_paint(near, N, defs);
  if (ANIM) { ANIM.G = G; ANIM.T = T; ANIM.lm = lm; ANIM.ls = ls; ANIM.lamps = hs.lamps; ANIM.pool = [cx - 20 * u, py]; }
  return {sky: C.sky, far: far, mid: mid, near: near};
};
function theatre_rt(p, x, y, r) { var c = Math.cos(r), s = Math.sin(r); return p.map(function (q) { return [x + q[0] * c - q[1] * s, y + (q[0] * s + q[1] * c) * 0.55]; }); }
// the curtains, the swags and the painted set, at rest: for the picture without motion
function theatre_set(G, C, X, t) { var N = theatre_group;
  var L = [], u = G.u, P = function (a) { return a.map(function (p) { return theatre_sp(p[0], p[1]); }).join(''); }, Q = function (a) { return a.map(theatre_sm).join(''); };
  [-1,1].forEach(function (s) { var c = theatre_curtain(G, s, 0,0,5 * u), e = c.edge; L.push([P(c.base), C.cBase],[P(c.shade), C.cShade],[Q(c.deep), C.cDeep, 3.4 * u],[P(c.light), C.cLight],[Q(c.hi), C.cHi, 3 * u],[theatre_sm(e), C.fringeD, 8 * u],[theatre_sm(e), C.fringe, 4.6 * u]); var w = (G.ph ? 66 : 200) * u, x = s < 0 ? 0 : G.W - w; L.push([theatre_r(x, 0, w, G.cur.yb), 'url(#' + X + (s < 0 ? 'e0' : 'e1') + ')']); L = L.concat(theatre_tie(G, c, s, C)); });
  var va = theatre_valance(G, C); L = L.concat(va); L.push(theatre_many(X + 'jb', theatre_jabot(C), va.at));
  theatre_sky(G).forEach(function (q) { L.push([q.r0.map(function (r) { return theatre_ln([[q.x + r[0] * q.s, -10],[q.x + r[0] * q.s, q.y + r[1] * q.s]]); }).join(''), C.hempD, 2.4 * u], N(theatre_piece(C, q), q.x, q.y, q.s, q.a)); });
  L.push(N(theatre_wave(C, G.waves[0]), G.cx, G.waves[0].y, 1));
  var sh = theatre_ship(C); theatre_FLAGS.forEach(function (f, n) { sh.push([theatre_pg(theatre_flag(f, 0.6 + n)), n === 1 ? C.trim : C.stripe]); }); L.push(N(sh, G.ship[0], G.ship[1], G.ship[2],-1.5));
  L.push(N(theatre_wave(C, G.waves[1]), G.cx - 16 * u, G.waves[1].y, 1), N(theatre_wave(C, G.waves[2]), G.cx + 12 * u, G.waves[2].y, 1)); return L; }
// what hangs over the ship, with the points its ropes hold
function theatre_piece(C, q) { return q.k === 'moon' ? theatre_moon(C) : q.k === 'star' ? theatre_tin(C, q.r, q.n) : theatre_cloud(C, q.r); }
function theatre_sky(G) { var u = G.u, H = G.H, cx = G.cx, hw = G.hw, m = G.moon, ph = G.ph, o = [{k: 'moon', x: m[0], y: m[1], s: m[2], a: 4, r0: [[2,-59],[38,-45]], n: 1}];
  (ph ? [[-0.42,0.262,10],[-0.06,0.3,8]] : [[0.27,0.235,12],[0.8,0.42,11],[-0.74,0.375,11]]).forEach(function (q, n) { o.push({k: 'star', x: cx + hw * q[0], y: H * q[1], s: u, r: q[2] * 1.2, a: [8,-14,5][n], r0: [[0,-q[2]]], n: 2 + n}); });
  (ph ? [[0.62,0.5,0,0.56]] : [[0.7,0.565,0,0.9],[-0.5,0.285,1,0.72]]).forEach(function (q, n) { o.push({k: 'cloud', x: cx + hw * q[0], y: H * q[1], s: u * q[3], r: q[2], a: n ? 2 : -3, r0: q[2] ? [[-34,-12],[32,-8]] : [[-28,-15],[26,-12]], n: 7 + n}); }); return o; }
