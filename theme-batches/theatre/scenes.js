// -- batch theatre
// ---------- drawing helpers (every shape winds the same way, so shapes in one fill add up instead of cutting holes) ----------
function theatre_area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }
function theatre_pg(p) { return poly(theatre_area(p) < 0 ? p.slice().reverse() : p); }
function theatre_e(x, y, rx, ry) { if (rx <= 0 || ry <= 0) return ''; return 'M' + PT(x - rx, y) + 'a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(2 * rx) + ' 0a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(-2 * rx) + ' 0Z'; }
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
// a list of [path, colour, stroke width] in drawing order, painted into a layer; a path that comes twice in a row is written once and used again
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
// the hand: every point of a path pushed a little by a slow wave, so straight edges lean and corners aren't quite square; always the same way
function theatre_wob(d, a, s, dx, dy) { dx = dx || 0; dy = dy || 0; var X = 0, Y = 0, sx = 0, sy = 0, o = '', P = function (x, y) { return PT(x + dx + a * (Math.sin(y * 0.043 + s) + 0.6 * Math.sin(x * 0.071 + s * 2.3)), y + dy + a * (Math.sin(x * 0.039 + s * 1.7) + 0.6 * Math.sin(y * 0.083 + s))); };
  d.replace(/([MLHVQAZahvlz])([^MLHVQAZahvlz]*)/g, function (m, c, r) { var q = r.trim() ? r.trim().split(/[ ,]+/).map(Number) : [], i;
    if (c === 'M' || c === 'L') for (i = 0; i < q.length; i += 2) { X = q[i]; Y = q[i + 1]; o += (c === 'M' && !i ? 'M' : 'L') + P(X, Y); if (c === 'M' && !i) { sx = X; sy = Y; } }
    else if (c === 'l') for (i = 0; i < q.length; i += 2) { X += q[i]; Y += q[i + 1]; o += 'L' + P(X, Y); }
    else if (c === 'H' || c === 'h') { X = c === 'H' ? q[0] : X + q[0]; o += 'L' + P(X, Y); } else if (c === 'V' || c === 'v') { Y = c === 'V' ? q[0] : Y + q[0]; o += 'L' + P(X, Y); }
    else if (c === 'Q') for (i = 0; i < q.length; i += 4) { X = q[i + 2]; Y = q[i + 3]; o += 'Q' + P(q[i], q[i + 1]) + ' ' + P(X, Y); }
    else if (c === 'a' || c === 'A') for (i = 0; i < q.length; i += 7) { X = q[i + 5] + (c === 'a' ? X : 0); Y = q[i + 6] + (c === 'a' ? Y : 0); o += 'A' + n1(q[i]) + ' ' + n1(q[i + 1]) + ' 0 ' + q[i + 3] + ' ' + q[i + 4] + ' ' + P(X, Y); }
    else { o += 'Z'; X = sx; Y = sy; } return ''; }); return o; }
function theatre_hand(L, a, s) { return L.map(function (q) { return typeof q === 'string' || !q[0] ? q : [theatre_wob(q[0], a, s), q[1], q[2]]; }); }
// dry brush: a patch of thin broken strokes, w long and h high, that a stiff brush leaves
function theatre_dry(x, y, w, h, n, s, lean) { var o = '', i; for (i = 0; i < n; i++) { var v = (i + 0.5) / n, a = hash(s + i * 1.7), b = hash(s * 3 + i * 2.9), x0 = x + w * a * 0.3 + (lean || 0) * v, x1 = x + w * (1 - b * 0.34) + (lean || 0) * v, yy = y + h * v, br = lerp(x0, x1,0.55 + 0.3 * hash(s + i * 5)), k = h * 0.05 * (a - 0.5); o += 'M' + PT(x0, yy) + 'L' + PT(br, yy + k) + (b > 0.4 ? 'M' + PT(br + w * 0.05, yy + k) + 'L' + PT(x1, yy + k * 1.6) : ''); } return o; }

// six inks: velvet red, petrol, ochre, cream, umber and, in one or two places only, a clear blue
var theatre_C = {
  L: {sky: 'linear-gradient(180deg,#EED9B4,#F6E7C9)',
    wall: '#DDAF88', bayIn: '#8C4638', bay: '#AE6750', rail: '#F0D3A2', railSh: '#D3A56C', railLit: '#FBEBC8', gold: '#C98A28', goldD: '#8D591E', goldHi: '#F0CD85', col: '#EDCB9C',
    ceil: '#EBD0A6', dome: '#9DB3A6', lamp: '#FFF3D2', carpet: '#7F3631', seat: '#A9343A', seatD: '#6C2229', seat2: '#8D2A31', head: null, sheet: '#EFE3CB', sheetSh: '#CDB794',
    arch: '#D9A040', archHi: '#F3D28A', archD: '#8D591E', archSh: '#B97C2B',
    cBase: '#B8282F', cShade: '#8F1D28', cDeep: '#661421', cLight: '#C93F3C', cHi: '#DB6A56', fringe: '#D9992E', fringeD: '#94611F',
    fl: '#DFB379', flAlt: '#D5A468', flLn: '#A56D3D', pool: '#EFCF9A', shadow: 'rgba(92,48,26,0.3)',
    canvas: '#EBD8B2', canvasSh: '#D8BE90', wood: '#BF8C55', woodD: '#8C5D35', woodHi: '#DDB37C', stencil: '#6B4A33', wallB: '#BE8262', wallLn: '#96593F', blue: '#3F6FA8', blueLit: null,
    ply: '#B98650', raw: '#E9D7B0', pencil: '#8A7458', sail: '#F8EDD2', sailSh: '#DCC29B', stripe: '#C0392F', stripeSh: '#96282A', hull: '#A9632F', hullD: '#754020', hullHi: '#CB8A4A', navy: '#1D5059', navyD: '#143A43', trim: '#DDA23A', win: '#2B3A38', winF: '#F0DCA8', rope: '#7E5736', mast: '#8B5630', mastD: '#5D3820',
    w: [['#15464F', '#1C5A63'],['#1C6068', '#2B7A7E'],['#2B7E82', '#4B9C98']], foam: '#F4E9CC',
    moon: '#EBC062', moonSh: '#CF9836', cloud: '#F5EAD0', cloudSh: '#D2BC97', line: '#54351F',
    iron: '#3D3531', ironD: '#26201E', ironHi: '#7B6E65', lens: '#FFF3D2', gels: ['#E9B04A', '#C8503E', '#4B9C98'], cable: '#2A2320', bag: '#D3B483', bagSh: '#A98556', hemp: '#C59E66', hempD: '#8F693B',
    tab: '#F0E2C2', tabSh: '#D2B88C', tabD: '#A5835A', mir: '#A8BDB2', mirL: '#C6D5C8', bulb: '#FFF3D2', bulbR: '#F2C35E', dead: '#7B6E65',
    trunk: '#A0602F', trunkD: '#744020', trunkHi: '#BE7D45', strap: '#4B2E1D', inside: '#E3C79A', insideSh: '#BE9A68', chrome: '#D8D0C0', chromeD: '#958B7D', ink: '#2B1A13', leaf: '#57703F'},
  D: {sky: 'linear-gradient(180deg,#130C09,#2A1711 60%,#3D2217)',
    wall: '#4B2B1C', bayIn: '#190E0A', bay: '#2D1811', rail: '#6E4227', railSh: '#4C2C1B', railLit: '#D59A50', gold: '#A96F28', goldD: '#61391A', goldHi: '#E0AC58', col: '#5E3823',
    ceil: '#291812', dome: '#1D2826', lamp: '#FFE9B4', carpet: '#20100D', seat: '#571C1F', seatD: '#2B0F11', seat2: '#401518', head: ['#120A08', '#1F120D', '#4A2D1E'], sheet: '#8A7354', sheetSh: '#5F4A34',
    arch: '#8A5624', archHi: '#D29A48', archD: '#472813', archSh: '#673E1B',
    cBase: '#7D1A22', cShade: '#581219', cDeep: '#360B11', cLight: '#93262A', cHi: '#B1483C', fringe: '#BB822F', fringeD: '#66401A',
    fl: '#472A1D', flAlt: '#3F251A', flLn: '#28160F', pool: '#7C5232', shadow: 'rgba(14,7,4,0.5)',
    canvas: '#57402B', canvasSh: '#46321F', wood: '#744A2B', woodD: '#472B1A', woodHi: '#946339', stencil: '#2C1B12', wallB: '#35211A', wallLn: '#23140F', blue: '#4F86C6', blueLit: '#38485A',
    ply: '#6E4727', raw: '#BFA67C', pencil: '#6B553D', sail: '#F6E6C0', sailSh: '#B99572', stripe: '#C2403A', stripeSh: '#8A2A2C', hull: '#965429', hullD: '#532C18', hullHi: '#C07E3E', navy: '#17434C', navyD: '#0D2B32', trim: '#DB9C36', win: '#F2C766', winF: '#FFEBB8', rope: '#7A5637', mast: '#7E4D2B', mastD: '#48291A',
    w: [['#0B2C32', '#113A41'],['#10404A', '#1B565C'],['#195C62', '#2F7B7B']], foam: '#E5D8B0',
    moon: '#EDC468', moonSh: '#C48B34', cloud: '#CDBC95', cloudSh: '#96805F', line: '#54351F',
    iron: '#211A17', ironD: '#0F0B0A', ironHi: '#54463D', lens: '#FFF0C6', gels: ['#F0B64E', '#D2553F', '#4B9C98'], cable: '#0E0A09', bag: '#7B6143', bagSh: '#4E3A27', hemp: '#7E603D', hempD: '#4B3623',
    tab: '#8D7250', tabSh: '#64492F', tabD: '#3E2A1B', mir: '#26403D', mirL: '#3A5A54', bulb: '#FFF3CE', bulbR: '#F4BC50', dead: '#3B302A',
    trunk: '#6A4022', trunkD: '#422614', trunkHi: '#8A5932', strap: '#22140D', inside: '#6E5237', insideSh: '#4A3422', chrome: '#8D8172', chromeD: '#544A40', ink: '#150C08', leaf: '#3C5030'}
};

// where everything is, worked out from the size of the window. The opening sits right of the middle: a scenery flat stands on the left, the brick wall on the right
function theatre_geo(W, H) {
  var ph = H > W, k = ph ? H / 844 : H / 800, u = ph ? 0.78 * Math.min(k, W / 390) : k, cx = W * (ph ? 0.505 : 0.548), hw = ph ? W * 0.44 : Math.min(W * 0.304, H * 0.72), G = {ph: ph, k: k, u: u, W: W, H: H, cx: cx, hw: hw};
  G.hz = H * (ph ? 0.475 : 0.515); G.f = ph ? H * 0.4 : hw * 1.06; G.fl = H * (ph ? 0.735 : 0.75);
  G.tiers = ph ? [[0.1,0.26],[0.55,0.7],[1,1.14]] : [[0.1,0.235],[0.48,0.61],[0.86,0.98]]; G.ceil = ph ? 1.5 : 1.3;
  G.rig = H * (ph ? 0.1 : 0.03); G.val = [H * (ph ? 0.115 : 0.05), H * (ph ? 0.08 : 0.115)];
  // each half of the curtain: its outer edge, how far in it reaches at the top, where it's tied, how many folds
  G.cur = {yt: H * (ph ? 0.08 : 0.02), yb: H * (ph ? 0.775 : 0.865), '-1': {o: cx - (ph ? -34 : 196 * u), a: ph ? 0.74 : 0.52, w: ph ? 1.03 : 1.06, tie: ph ? 0.7 : 0.72, n: ph ? 5 : 6}, 1: {o: (ph ? W + 34 : W - 96 * u) - cx, a: ph ? 0.6 : 0.74, w: ph ? 1.02 : 1.09, tie: ph ? 0.6 : 0.57, n: ph ? 5 : 6}};
  var ww = ph ? W * 0.5 + 10 : hw + 22 * u;
  G.waves = [0,1,2].map(function (n) { return {y: H * (ph ? [0.655,0.688,0.722][n] : [0.7,0.748,0.797][n]), base: H * (ph ? [0.75,0.768,0.79][n] : [0.82,0.856,0.896][n]), x: ww - (2 - n) * 16 * u, P: (ph ? 104 : 124) * u * (0.92 + n * 0.14), A: (ph ? 31 : 40) * u * (0.9 + n * 0.12), n: n}; });
  G.ship = [cx - (ph ? 24 : 62) * u, H * (ph ? 0.672 : 0.708), ph ? u * 0.98 : u * 1.06];
  G.moon = ph ? [cx + W * 0.24, H * 0.275, u * 0.86] : [cx + hw * 0.63, H * 0.325, u * 1.02];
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
// its gold rope: tied neatly on the right, with a tassel; on the left somebody only knotted it
function theatre_tie(G, S, side, C) { var P = theatre_ln, N = theatre_sm; var x = S.tie[0], y = S.tie[1], u = G.u, w = (G.ph ? 26 : 66) * u, a = [[x - side * 3 * u, y + 3 * u],[x + side * w * 0.45, y + 7 * u],[x + side * w, y - 16 * u]], b = N(a), L = [[b, C.fringeD, 12 * u],[b, C.fringe, 8 * u]], tx = x + side * 8 * u, ty = y + 6 * u, s = u * 1.2;
  if (side > 0) return L.concat(theatre_hand([[P([[tx, ty],[tx + 2 * s, ty + 12 * s]]), C.fringeD, 3 * s],[theatre_pg([[tx - 4 * s, ty + 13 * s],[tx + 8 * s, ty + 12 * s],[tx + 13 * s, ty + 41 * s],[tx + 6 * s, ty + 38 * s],[tx + 2 * s, ty + 43 * s],[tx - 6 * s, ty + 39 * s]]), C.fringe],[P([[tx, ty + 18 * s],[tx - 1 * s, ty + 37 * s]]) + P([[tx + 5 * s, ty + 18 * s],[tx + 8 * s, ty + 35 * s]]), C.fringeD, 1.6 * s],[theatre_rr(tx - 5 * s, ty + 8 * s, 14 * s, 7 * s, 3 * s), C.fringeD]],1,2));
  return L.concat([[N([[tx, ty],[tx - 9 * s, ty + 18 * s],[tx - 3 * s, ty + 33 * s]]) + N([[tx, ty],[tx + 9 * s, ty + 12 * s],[tx + 8 * s, ty + 24 * s]]), C.fringeD, 6 * s],[N([[tx, ty],[tx - 9 * s, ty + 18 * s],[tx - 3 * s, ty + 33 * s]]) + N([[tx, ty],[tx + 9 * s, ty + 12 * s],[tx + 8 * s, ty + 24 * s]]), C.fringe, 3.6 * s],[theatre_e(tx, ty, 7 * s, 6 * s), C.fringeD],[theatre_e(tx - s, ty - s, 5 * s, 4 * s), C.fringe]]); }
// the swags along the top: none of them hangs like the next
function theatre_valance(G, C) { var P = theatre_sm;
  var W = G.W, u = G.u, y = G.val[0], d = G.val[1], F = G.ph ? [[-0.16,0.44,0.9,0.45],[0.4,1.1,1.06,0.6]] : [[0.13,0.36,0.92,0.42],[0.35,0.63,1.12,0.56],[0.62,0.83,0.86,0.5],[0.82,1.08,1.04,0.38]], L = [], k, o = '', sh = '', li = '', dp = '', fr = '', ed = '', fd = '';
  L.push([theatre_r(-10,-44, W + 20, y + 52), C.cBase]); for (k = 0; k < W / 34 / u; k++) { var xx = (k + 0.6 * hash(k + 4)) * 34 * u, wd = (4 + 9 * hash(k * 3 + 1)) * u; sh += theatre_pg([[xx, -44],[xx + wd, -44],[xx + wd * 0.8, y + 4],[xx + wd * 0.1, y + 4]]); } L.push([sh, C.cShade]); sh = '';
  L.at = []; F.forEach(function (f, n) { var x0 = f[0] * W, w = (f[1] - f[0]) * W, dd = d * f[2], arc = function (e, q, s0, s1) { var p = []; for (k = 0; k <= 6; k++) { var a = lerp(s0 || 0, s1 || 1, k / 6), m = Math.sin(Math.PI * Math.pow(a, Math.log(0.5) / Math.log(f[3]))); p.push([x0 + w * a, y + dd * (e - 0.1) * Math.pow(Math.max(0, m), 0.82) * 1.12 + (q || 0)]); } return p; };
    o += theatre_sp(arc(1), [[x0, y - 6 * u],[x0 + w, y - 6 * u]]);
    [[0.3,0.13,0.02,0.9],[0.55,0.12,0.1,1],[0.78,0.1,0,0.82]].forEach(function (e, j) { var a = e[0] + 0.05 * (hash(n * 5 + j) - 0.5), p = arc(a, 0, e[2], e[3]), r = arc(a, 0, e[2], e[3]).map(function (z, i) { return [z[0], z[1] + dd * e[1] * Math.sin(Math.PI * i / 6)]; }); sh += theatre_sp(p, r); if ((n + j) % 2) dp += P(p.slice(1,6)); if (j === (n % 3)) { p = arc(a + 0.17,0, e[2] + 0.1, e[3] - 0.12); li += theatre_sp(p, p.map(function (z, i) { return [z[0], z[1] + dd * 0.075 * Math.sin(Math.PI * i / 6)]; })); } });
    fr += P(arc(1,5 * u)); ed += P(arc(1,-2 * u)); if (n) L.at.push([x0 + w * 0.02, y - 3 * u, u * (G.ph ? 0.8 : [1,1,0.84,1.08][n]), [0,-2,3,-1][n]]); });
  L.push([o, C.cBase],[sh, C.cShade],[li, C.cLight],[dp, C.cDeep, {w: 2.6 * u, butt: 1}],[fr, C.fringeD, {w: 13 * u, butt: 1}],[fr, C.fringe, {w: 13 * u, butt: 1, da: [4,1.6,2.6,2.2,5,1.4,3,2].map(function (v) { return n1(v * u); }).join(' ')}],[ed, C.fringeD, 5.4 * u]);
  return L;
}
// the pleated tail that hangs where two swags meet
function theatre_jabot(C) { var P = theatre_pg, hem = theatre_ln([[-22,53],[-11,67],[-3,88],[5,85],[12,66],[22,50]]);
  return theatre_hand([[P([[-17,0],[17,0],[22,50],[12,66],[5,85],[-3,88],[-11,67],[-22,53]]), C.cBase],[P([[-17,0],[-9,0],[-11,66],[-22,53]]) + P([[4,0],[9,0],[12,66],[5,84]]), C.cShade],[P([[-3,0],[0,0],[0,86],[-3,88]]), C.cDeep],[hem, C.fringeD, 6],[hem, C.fringe, 3.4]],1.4,1); }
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
  var B = G.ph ? 7 : 11, bs = SM * 2 / B, cols = {}, heads = [{}, {}, {}], nb = 0;
  var openings = function (h0, h1) { var a = '', b = '', c = '', d = '', e = '', lit = '', lim = G.hw + 6 * u; for (i = 0; i < B; i++) { nb++; var s0 = -SM + i * bs + bs * 0.1 * (hash(nb) - 0.5), m = bs * (0.11 + 0.05 * hash(nb * 3)), x0 = s0 + m, x1 = s0 + bs - m, xm = (x0 + x1) / 2, sp = h0 + (h1 - h0) * 0.56, hb = h0 - 0.06, kind = hash(nb * 7.7);
      var A = [at(x0,1.1, hb), at(x0,1.1, sp), at(x0,1.1, h1), at(xm, 1.1, h1 - 0.01), at(x1,1.1, h1), at(x1,1.1, sp), at(x1,1.1, hb)], q = function (z) { return PT(z[0], z[1]); }; if (Math.min(Math.abs(A[0][0] - cx), Math.abs(A[6][0] - cx)) > lim) continue;
      var shp = function (z) { return 'M' + q(z[0]) + 'L' + q(z[1]) + 'Q' + q(z[2]) + ' ' + q(z[3]) + 'Q' + q(z[4]) + ' ' + q(z[5]) + 'L' + q(z[6]) + 'Z'; }, mb = [(A[0][0] + A[6][0]) / 2, A[0][1]], inn = shp(A.map(function (z) { return [lerp(z[0], mb[0],0.17), lerp(z[1], mb[1],0.13)]; })); a += shp(A);
      if (kind < 0.1) d += inn; else if (kind > 0.93) lit += inn; else b += inn;
      if (kind >= 0.1) [[A[0], A[1], A[2]],[A[6], A[5], A[4]]].forEach(function (z, n) { if (hash(nb * 5 + n) < 0.16) return; var lo = 0.45 + 0.3 * hash(nb * 9 + n * 4), w = A[3][0] - z[1][0], g = 'M' + q(z[0]) + 'L' + q(z[1]) + 'Q' + PT(z[2][0], z[2][1]) + ' ' + PT(z[1][0] + w * 0.94, lerp(z[2][1], A[3][1],0.8)) + 'Q' + PT(z[1][0] + w * 0.8, lerp(z[1][1], z[0][1], lo * 0.5)) + ' ' + PT(z[1][0] + w * 0.16, lerp(z[1][1], z[0][1], lo)) + 'L' + PT(z[0][0] + w * 0.24, z[0][1]) + 'Z'; if (n) d += g; else c += g; });
      if (i) { var c0 = at(s0,1.07, hb), c1 = at(s0,1.07, h1), cw = f * 0.044 / theatre_hs(s0,1.07)[1], wk = n1(Math.max(3, Math.round(cw))); cols[wk] = (cols[wk] || '') + S([[c0[0], c0[1]],[c1[0], c1[1]]]); e += D(c1[0] - cw * 0.85, c1[1], cw * 1.7, cw * 0.75); } }
    F.push([a, C.bayIn],[b, C.bay],[lit, dk ? C.goldHi : C.goldHi],[c, C.seat],[d, C.seat2]); for (var z in cols) F.push([cols[z], C.col, {w: +z, butt: 1}]); cols = {}; F.push([e, C.gold]); };
  var lamps = [];
  for (j = T.length - 1; j >= 0; j--) { var h0 = T[j][0], h1 = T[j][1], hn = j < T.length - 1 ? T[j + 1][0] : G.ceil; openings(h1, hn - 0.02);
    if (dk) { for (k = 0; k < (G.ph ? 22 : 46); k++) { if (hash(k * 0.23 + j * 3) < 0.24 || hash(k * 7 + j * 13) < 0.12) continue; var s = -SM + SM * 2 * (k + 0.5 + 0.8 * (hash(k + j * 50) - 0.5)) / (G.ph ? 22 : 46), z = theatre_hs(s, 1.04), hp = at(s, 1.04, h1 + 0.022 + 0.03 * hash(k * 3 + j)), wd = Math.round(f * (0.044 + 0.016 * hash(k * 11)) / z[1]), hh = heads[k % 3]; if (Math.abs(hp[0] - cx) > G.hw) continue; hh[wd] = (hh[wd] || '') + theatre_d(hp[0], hp[1]) + 'M' + PT(hp[0] - wd * 0.3, hp[1] + wd * 0.85) + 'h' + n1(wd * 0.6); } heads.forEach(function (hh, n) { for (var q in hh) F.push([hh[q], C.head[n], +q]); }); heads = [{}, {}, {}]; }
    F.push([theatre_sp(row(h0,1), row(h1,1)), C.rail],[theatre_sp(row(h0,1), row(h0 + (h1 - h0) * 0.34,1)), C.railSh]);
    // each little lamp lights its own patch of the balcony front, with an edge you can see
    var pa = ''; for (i = 1; i < B; i++) { var a0 = -SM + i * bs, bp = at(a0,0.99, lerp(h0, h1,0.62)), br = f * 0.02 / theatre_hs(a0,1)[1]; if (Math.abs(bp[0] - cx) > G.hw + 10 * u || hash(i * 3 + j * 11) < 0.1) continue; lamps.push([bp[0], bp[1], br]); var l0 = at(a0 - bs * 0.2,1, h0), l1 = at(a0 - bs * 0.13,1, h1), l2 = at(a0 + bs * 0.13,1, h1), l3 = at(a0 + bs * 0.24,1, h0); pa += 'M' + PT(l0[0], l0[1]) + 'Q' + PT(l1[0], lerp(l0[1], l1[1],0.9)) + ' ' + PT((l1[0] + l2[0]) / 2, (l1[1] + l2[1]) / 2 + 1) + 'Q' + PT(l2[0], lerp(l3[1], l2[1],0.9)) + ' ' + PT(l3[0], l3[1]) + 'Z'; }
    F.push([pa, C.railLit],[O(row(h0,1)), C.goldD, 4.6 * u],[O(row(h1,1)), C.goldD, 5.4 * u],[O(row(h1 + 0.006,1)), C.seat, 3.2 * u]); }
  // under the first tier: the back wall with doors, then the rows of seats
  openings(-0.17, T[0][0] - 0.01); F.push([theatre_sp(row(-0.29,1), row(-0.75,1)), C.carpet],[theatre_sp(row(-0.31,1), row(-0.17,1)), C.rail],[theatre_sp(row(-0.31,1), row(-0.262,1)), C.railSh],[O(row(-0.31,1)), C.goldD, 4 * u],[O(row(-0.17,1)), C.goldD, 5 * u]);
  var R = G.ph ? 7 : 8; for (i = 0; i < R; i++) { var Z = lerp(2.28,1.12, Math.pow(i / (R - 1), 0.9)), xm = Math.min(0.95 * Math.sqrt(Math.max(0.05,1 - Math.pow((Z - 1.05) / 1.44,2))), (G.hw + 30 * u) * Z / f), fh = -0.36 - 0.08 * i / (R - 1) * (G.ph ? 1.5 : 1), p3 = [], p4 = [], sh2 = 0.085 * f / Z, pr = 0.1 * f / Z;
    for (k = 0; k <= 6; k++) { var xx2 = xm * (k / 3 - 1), zz = Math.sqrt(Z * Z - xx2 * xx2 * 0.3); p3.push(theatre_pr(G, xx2, zz, fh)); p4.push(theatre_pr(G, xx2, zz, fh + 0.066)); }
    F.push([O(p3.map(function (z) { return [z[0], z[1] + sh2 * 0.5]; })), C.seatD, {w: sh2, butt: 1}]);
    F.push([O(p3), i % 3 === 1 ? C.seat2 : C.seat, {w: sh2 * 0.62, da: n1(pr * 0.38) + ' ' + n1(pr * 0.62)}]);
    if (dk) { var hw2 = pr * 0.46, gap = function (a, s) { var o = [], n; for (n = 0; n < 5; n++) o.push(a, n1(pr * (hash(i * 7 + n * 3 + s) < 0.3 ? 2 : 1) - a)); return o.join(' '); }; F.push([O(p4), C.head[0], {w: hw2, da: gap(0,1)}],[O(p3), C.head[1], {w: hw2 * 1.1, da: gap(n1(pr * 0.36), 1), off: n1(pr * 0.18)}],[O(p4), C.head[2], {w: hw2 * 0.9, da: '0 ' + n1(pr * 5), off: n1(-pr * (1 + i % 3))}]); } }
  // by day the back rows are still under their dust sheets; and the director's table stands across the seats, its lamp on
  var tb = theatre_pr(G, G.ph ? 0.3 : 0.62,1.5,-0.3), s = u * (G.ph ? 0.7 : 1), TB = [];
  if (!dk) { var d0 = theatre_pr(G, -0.98,1.5,-0.33), d1 = theatre_pr(G, -0.3,1.9,-0.31); F.push.apply(F, theatre_hand([[P([[d0[0], d0[1] - 6 * u],[d0[0] + (d1[0] - d0[0]) * 0.5, d1[1] - 12 * u],[d1[0], d1[1] - 8 * u],[d1[0] + 7 * u, d1[1] + 26 * u],[d0[0] + (d1[0] - d0[0]) * 0.62, d1[1] + 31 * u],[d0[0], d0[1] + 40 * u]]), C.sheet],[P([[d1[0] - 34 * u, d1[1] - 8 * u],[d1[0], d1[1] - 8 * u],[d1[0] + 7 * u, d1[1] + 26 * u],[d1[0] - 20 * u, d1[1] + 29 * u]]) + P([[d0[0], d0[1] + 14 * u],[d0[0] + 70 * u, d0[1] - 2 * u],[d0[0] + 52 * u, d0[1] + 34 * u],[d0[0], d0[1] + 40 * u]]), C.sheetSh]],2 * u, 4)); }
  TB = [[D(-42,0,88,7), C.wood],[D(-42,5,88,4), C.woodD],[P([[-30,9],[-25,9],[-27,30],[-32,30]]) + P([[34,9],[39,9],[42,30],[37,30]]), C.woodD],[P([[-34,-3],[-8,-4],[-6,1],[-36,1]]), C.sail],[S([[24,0],[22,-20],[8,-25]]), C.ironD, 2.6],[P([[-8,-4],[30,-4],[38,1],[-12,1]]), C.goldHi],[P([[2,-28],[13,-26],[15,-18],[-3,-21]]), C.stripe]]; F.push(theatre_group(theatre_hand(TB, 0.8,3), tb[0], tb[1], s));
  o = ''; var lb = {}; lamps.forEach(function (l) { var w = Math.max(3, Math.round(l[2] * 1.6)); lb[w] = (lb[w] || '') + theatre_d(l[0], l[1]); o += S([[l[0], l[1]],[l[0], l[1] + l[2] * 1.6]]); });
  F.push([o, C.goldD, 2.4 * u]); for (q in lb) F.push([lb[q], C.lamp, +q]);
  return {F: F, lamps: lamps};
}
// the chandelier, hanging from (0, 0); two of its candles are out
function theatre_chand(C) { var P = theatre_ln; var a = '', b = '', d = '', k; [[34,58,9],[20,36,6]].forEach(function (q, n) { for (k = 0; k <= q[2]; k++) { var x = -q[0] + 2 * q[0] * k / q[2], y = q[1] + Math.sqrt(Math.max(0,1 - x * x / q[0] / q[0])) * q[0] * 0.2; a += P([[0, n ? 6 : 22],[x * 0.5, q[1] - 8],[x, y]]); d += theatre_r(x - 1.5, y - 4,3,6); if (k !== 2 + n * 2) b += P([[x, y - 8],[x, y - 6]]); } });
  return [[P([[0,-60],[0,6]]), C.goldD, 2],[a, C.goldD, 1.2],[theatre_sm(theatre_arc(0,58,35,7.4, Math.PI, 0,6)), C.gold, 3.4],[theatre_sm(theatre_arc(0,36,21,4.6, Math.PI, 0,6)), C.gold, 2.6],[d, C.railLit],[theatre_pg([[-6,2],[6,2],[3,16],[-3,16]]) + theatre_pg([[-4,62],[4,62],[0,78]]), C.gold],[b, C.lamp, 4]]; }
// ---------- the painted set, cut out of plywood: the ship (waterline at y 0, sailing to the right), the moon, tin stars, clouds and rows of waves
// cut(L, S, a, s): the shapes in S again behind the list, in raw plywood and a little to the side: the thickness of the board
function theatre_cut(C, L, S, a, s, dx) { return [[S.map(function (d) { return theatre_wob(d, a, s, dx || 4, (dx || 4) * 0.8); }).join(''), C.ply]].concat(theatre_hand(L, a, s)); }
function theatre_sail(C, x, y0, y1, a0, a1, b, n, L, S, seed) { var N = theatre_ln;
  var P = function (q, v) { var h = lerp(a0, a1, v); return [x + (q * 2 - 1) * h + b * Math.sin(Math.PI * Math.min(1, v * 1.06) * 0.94), lerp(y0, y1, v) + Math.sin(Math.PI * q) * (y1 - y0) * (0.05 * (1 - v) - 0.1 * v)]; };
  var cell = function (q0, q1, v0, v1) { var p = [], r = [], t = [], m = [], i, n = v1 - v0 > 0.3 ? 5 : 1, w = q1 - q0 > 0.3 ? 4 : 1; for (i = 0; i <= n; i++) { p.push(P(q1, lerp(v0, v1, i / n))); r.unshift(P(q0, lerp(v0, v1, i / n))); } for (i = 0; i <= w; i++) { t.push(P(lerp(q0, q1, i / w), v0)); m.push(P(lerp(q1, q0, i / w), v1)); } return theatre_sm(t) + [p, m, r].map(function (a) { return 'L' + theatre_sm(a).slice(1); }).join('') + 'Z'; };
  var s = '', i, all = cell(0,1,0,1), dr = '', m; S.push(all); L.push([all, C.sail]);
  for (i = 1; i < n; i += 2) { var j = 0.035 * (hash(seed + i) - 0.5), k = 0.035 * (hash(seed + i * 3) - 0.5); s += cell(i / n + j, (i + 1) / n + k, 0.012 * hash(i + seed * 2), 1 - 0.03 * hash(i * 7 + seed)); } L.push([s, C.stripe]);
  L.push([cell(0,0.15,0,1), C.sailSh],[cell(1 / n + 0.02,1 / n + 0.09,0.1,0.97), C.stripeSh]); for (i = 0; i < 6; i++) { m = P(0.07 + 0.02 * i, 0.9 + 0.012 * i); var m2 = P(0.45 + 0.4 * hash(seed + i * 2), 0.88 + 0.018 * i); dr += N([m, m2]); } L.push([dr, C.sailSh, 1.5]);
  L.push([N([[x - a0 - 8, y0 + 2],[x + a0 + 6, y0 + 1]]), C.mastD, 6.4],[N([[x - a0 - 7, y0 - 0.4],[x + a0 + 3, y0 - 1]]), C.mast, 2.6]); return P; }
function theatre_ship(C) { var P = theatre_pg, N = theatre_ln, R = theatre_sm;
  var L = [], S = [], hull = P([[-186,-134],[-120,-122],[-117,-92],[-66,-84],[-62,-52],[0,-44],[100,-54],[104,-78],[150,-84],[206,-94],[196,-58],[172,-8],[140,44],[-138,44],[-160,2],[-176,-60]]), k, o, x;
  // bowsprit, masts and ropes
  L.push([N([[-14,-376],[98,-306],[262,-118]]) + N([[-14,-376],[-108,-272],[-182,-136]]) + N([[-14,-262],[-108,-204]]) + N([[92,-214],[206,-92]]), C.rope, 1.8]);
  o = N([[170,-78],[266,-122]]); L.push([o, C.mastD, 8.6],[N([[172,-81],[262,-122]]), C.mast, 3.4]);
  [[-14,-40,-384,10],[92,-70,-318,8],[-110,-90,-282,7.4]].forEach(function (m) { L.push([N([[m[0], m[1]],[m[0] + 2, m[2]]]), C.mastD, m[3]],[N([[m[0] - 2, m[1]],[m[0] - 0.4, m[2] + 3]]), C.mast, m[3] * 0.4]); });
  // the jib in front
  o = 'M' + PT(100,-286) + 'Q' + PT(196,-206) + ' ' + PT(248,-124) + 'Q' + PT(188,-122) + ' ' + PT(138,-98) + 'Q' + PT(138,-200) + ' ' + PT(100,-286) + 'Z'; S.push(o); L.push([o, C.sail],['M' + PT(100,-286) + 'Q' + PT(146,-198) + ' ' + PT(154,-107) + 'L' + PT(138,-98) + 'Q' + PT(138,-200) + ' ' + PT(100,-286) + 'Z', C.sailSh],['M' + PT(164,-218) + 'Q' + PT(218,-168) + ' ' + PT(246,-126) + 'L' + PT(220,-121) + 'Q' + PT(202,-168) + ' ' + PT(164,-218) + 'Z', C.stripe]);
  var Pm = theatre_sail(C, -112,-254,-148,32,43,14,5, L, S, 1), m = Pm(0.62,0.62);
  L.push([P([[m[0] - 12, m[1] - 10],[m[0] + 9, m[1] - 12],[m[0] + 11, m[1] + 9],[m[0] - 9, m[1] + 11]]), C.trim],[N([[m[0] - 14, m[1] - 4],[m[0] - 8, m[1] - 4]]) + N([[m[0] - 12, m[1] + 5],[m[0] - 6, m[1] + 5]]) + N([[m[0] + 7, m[1] - 5],[m[0] + 13, m[1] - 6]]) + N([[m[0] + 7, m[1] + 4],[m[0] + 14, m[1] + 3]]) + N([[m[0] - 3, m[1] - 14],[m[0] - 3, m[1] - 8]]) + N([[m[0] + 2, m[1] + 7],[m[0] + 2, m[1] + 13]]), C.line, 1.6]);
  theatre_sail(C, 92,-292,-220,30,41,14,5, L, S, 5); theatre_sail(C, 92,-206,-96,45,53,20,7, L, S, 8);
  theatre_sail(C, -14,-352,-272,37,52,19,5, L, S, 13); L.push([P([[-33,-280],[6,-282],[1,-262],[-28,-261]]), C.mastD],[P([[-36,-286],[9,-287],[8,-280],[-35,-279]]), C.trim]);
  theatre_sail(C, -14,-250,-72,58,70,26,7, L, S, 21);
  // a whale, painted on the mainsail by hand
  L.push(['M-18 -188Q12 -196 34 -180Q50 -160 42 -138Q26 -120 0 -124Q-26 -130 -30 -154Q-32 -176 -18 -188Z', C.trim],['M-19 -153Q-18 -168 0 -168Q17 -167 22 -157Q27 -159 25 -168L31 -163L38 -167Q38 -154 27 -149Q16 -141 -3 -142Q-19 -143 -19 -153Z', C.navyD],['M-18 -150Q-8 -144 6 -147Q0 -142 -6 -142Q-17 -143 -18 -150Z', C.sail],[theatre_d(-10,-156), C.sail, 3],[R([[-2,-170],[-5,-178],[-12,-178]]) + R([[-2,-170],[1,-179],[7,-177]]), C.navyD, 2.4]);
  // the hull: planks, gilded rails, windows
  S.push(hull); L.push([hull, C.hull],[P([[-174,-52],[-60,-14],[40,-8],[120,-20],[184,-34],[172,-8],[140,44],[-138,44],[-160,2]]), C.hullD],[P([[-181,-96],[-118,-72],[-60,-36],[30,-28],[110,-38],[199,-66],[193,-50],[112,-24],[30,-14],[-62,-22],[-120,-56],[-177,-78]]), C.navy],[P([[-178,-80],[-120,-58],[-62,-24],[30,-16],[30,-10],[-62,-18],[-120,-51],[-176,-72]]), C.navyD]);
  L.push([N([[-172,-40],[-96,-14],[-60,-5]]) + N([[-40,0],[44,4],[120,-6],[178,-22]]) + N([[-164,-14],[-100,6],[20,16]]) + N([[70,14],[128,6],[166,-6]]) + N([[-184,-118],[-148,-111]]) + N([[-116,-83],[-66,-72]]) + N([[140,-72],[203,-82]]), C.hullHi, 1.8]);
  o = N([[-182,-97],[-118,-73],[-60,-37],[30,-29],[110,-39],[200,-67]]); L.push([o, C.trim, 3.6]);
  o = N([[-190,-135],[-119,-123]]) + N([[-118,-93],[-65,-85]]) + N([[-63,-53],[0,-45],[101,-55]]) + N([[103,-79],[150,-85],[210,-95]]); L.push([o, C.goldD, 7.4],[o.replace(/M/g, 'M'), C.trim, 4]);
  var ra = '', rb = ''; [[-180,-136,-124,-126,5],[-112,-94,-70,-88,4],[-54,-54,94,-57,9],[108,-82,196,-94,6]].forEach(function (r, n) { for (k = 0; k <= r[4]; k++) { x = lerp(r[0], r[2], k / r[4]) + (hash(k * 3 + n) - 0.5) * 4; var y = lerp(r[1], r[3], k / r[4]) + (r[4] > 8 ? Math.sin(Math.PI * k / r[4]) * 7 : 0); if (n !== 2 || k !== 6) ra += N([[x, y],[x + (hash(k + n * 9) - 0.5) * 3, y - 11]]); rb += (k ? 'L' : 'M') + PT(x, y - 12); } }); L.push([ra, C.mast, 2.8],[rb, C.trim, 3.6]);
  // round windows along the side (one has lost its glass), tall ones astern, the lantern, and a carved scroll at the bow
  [[-90,-31],[-41,-7],[8,1],[88,-10]].forEach(function (p, n) { L.push([theatre_c(p[0], p[1],10.6), C.trim],[theatre_c(p[0], p[1],7), n === 2 ? C.navyD : C.win]); if (n !== 2) L.push([P([[p[0] - 6, p[1] + 1],[p[0] + 1, p[1] - 6.4],[p[0] + 5, p[1] - 4],[p[0] - 3, p[1] + 5]]), C.winF]); });
  [-164,-142].forEach(function (x, n) { var y = -72 + n * 9; L.push([theatre_rr(x - 7.4, y - 11,14.8,25,7), C.trim],[theatre_rr(x - 4.8, y - 8,9.6,19,4.6), n ? C.win : C.winF],[N([[x, y - 9],[x, y + 12]]), C.goldD, 1.6]); });
  o = P([[-208,-188],[-190,-187],[-186,-162],[-211,-164]]); S.push(o); L.push([N([[-186,-134],[-198,-160]]), C.mastD, 4],[o, C.goldD],[P([[-204,-183],[-194,-183],[-191,-167],[-207,-168]]), C.winF],[P([[-212,-187],[-187,-186],[-199,-200]]), C.trim]);
  L.push([R([[190,-84],[214,-92],[226,-106],[217,-118],[206,-112],[210,-103],[216,-106]]), C.goldD, 8],[R([[190,-84],[214,-92],[226,-106],[217,-118],[206,-112],[210,-103],[216,-106]]), C.trim, 4.6]);
  L.push([N([[152,-48],[153,-16]]) + R([[139,-26],[143,-13],[153,-14],[163,-13],[167,-26]]) + N([[145,-41],[160,-42]]), C.sail, 3]);
  return theatre_cut(C, L, S, 1.5,2.2,4.4); }
// the three pennants: where they fly from, and one of them as points
var theatre_FLAGS = [[-12,-384,64,16],[94,-318,40,12],[-108,-282,46,11]];
function theatre_flag(f, t) { var a = [], b = [], i; for (i = 0; i <= 8; i++) { var q = i / 8, y = f[1] + 7 + Math.sin(t * 4 - q * 5.4) * 5 * q - q * 3; a.push([f[0] - 4 - q * f[2], y - f[3] * 0.5 * (1 - q * 0.62)]); b.unshift([f[0] - 4 - q * f[2], y + f[3] * 0.5 * (1 - q * 0.62)]); } return a.concat([[a[8][0] + 11, (a[8][1] + b[0][1]) / 2]], b); }
// a sleepy crescent moon; its lower horn broke off once and has been taped back on
function theatre_moon(C) { var P = theatre_pg, N = theatre_sm, S = theatre_arc; var m = P(S(0,0,60,60,-2.36,2.06,26).concat(S(-27,-6,47,47,1.86,-2.1,20))), L = [[m, C.moon],[P(S(0,0,60,60,0.1,2.06,14).concat(S(-11,-9,56,57,1.96,0.24,12))), C.moonSh]];
  L.push([theatre_dry(26,-48,26,22,5,4,8), C.sail, 1.6],[N([[22,-15],[28,-9],[35,-10],[41,-17]]), C.line, 3],[N([[21,3],[13,7],[21,12]]), C.line, 2.6],[N([[20,22],[27,26],[34,20]]), C.line, 2.8]);
  L.push([P([[-3,38],[8,34],[17,60],[6,65]]), C.sheet],[theatre_ln([[-1,42],[10,38]]), C.sheetSh, 1.6]); return theatre_cut(C, L, [m],1.4,0.7,4); }
// a star cut from tin with hand shears
function theatre_tin(C, r, s) { var P = theatre_pg; var p = [], i; for (i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5 + (hash(s + i) - 0.5) * 0.16, q = (i % 2 ? r * 0.45 : r) * (0.88 + 0.26 * hash(s * 2 + i)); p.push([Math.cos(a) * q, Math.sin(a) * q]); } return [[P(p.map(function (z) { return [z[0] + 2, z[1] + 2]; })), C.moonSh],[P(p), C.moon],[P([p[0], p[1],[0,0], p[9]]) + P([p[6], p[7],[0,0], p[5]]), C.moonSh]]; }
// two clouds, each drawn on its own
function theatre_cloud(C, k) { var d = k ? 'M-74 9Q-70 -4 -42 -3Q-36 -19 -14 -15Q0 -30 18 -14Q24 -8 30 -11Q48 -17 54 -2L78 3Q82 12 62 13L22 14L13 20L-8 15L-46 18Z' : 'M-60 15Q-66 2 -47 0Q-49 -18 -30 -17Q-22 -40 4 -33Q26 -29 25 -12Q43 -18 47 -2L62 4Q66 16 50 16L12 18L3 13L-14 20Z', s = k ? 'M-74 9Q-52 1 -32 6Q-8 9 6 2Q20 6 34 2Q46 9 78 3Q82 12 62 13L22 14L13 20L-8 15L-46 18Z' : 'M-60 15Q-44 4 -26 8Q-8 14 8 2Q20 -2 27 5Q42 9 62 4Q66 16 50 16L12 18L3 13L-14 20Z';
  return theatre_cut(C, [[d, C.cloud],[s, C.cloudSh],[k ? theatre_dry(-30,-10,44,12,4,3,0) : theatre_dry(-24,-28,34,18,5,9,0), C.cloudSh, 1.6]],[d],1, k + 1,3.6); }
// one row of cut-out waves, drawn round (0, 0) on its middle; no two crests alike. The front row isn't finished: its left end is still bare board and pencil
function theatre_wave(C, w) { var x = -w.x, A = w.A, b = w.base - w.y, u = w.P / 124, c = C.w[w.n], L = [], cr = [], i = 0, end = w.x, d, fo = '', sh = '', li = '', un = w.n === 2 ? -w.x * 0.5 : -1e9, pen = '';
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
  var dr = ''; for (i = 0; i < (w.n === 2 ? 5 : 3); i++) dr += theatre_dry(lo + ww * (0.03 + 0.2 * i + 0.06 * hash(i * 3 + w.n)), b * (0.3 + 0.36 * hash(i * 7 + w.n)), ww * 0.13,11 * u, 5, i * 4 + w.n, 7 * u); L.push([dr, c[0],2 * u],[theatre_dry(lo + ww * 0.52, b * 0.22, ww * 0.12,10 * u, 4,31 + w.n, 0) + li, C.w[Math.min(2, w.n + 1)][1],2.6 * u],[fo, C.foam]);
  if (w.n === 2) { var F = function (fx, fy, s) { return 'M' + PT(fx + 17 * s, fy) + 'Q' + PT(fx + 6 * s, fy - 11 * u) + ' ' + PT(fx - 11 * s, fy - 1 * u) + 'L' + PT(fx - 23 * s, fy - 9 * u) + 'L' + PT(fx - 19 * s, fy + 1 * u) + 'L' + PT(fx - 24 * s, fy + 8 * u) + 'L' + PT(fx - 10 * s, fy + 2 * u) + 'Q' + PT(fx + 5 * s, fy + 10 * u) + ' ' + PT(fx + 17 * s, fy) + 'Z'; }; L.push([F(w.x * 0.12, b * 0.6, u), C.trim],[theatre_d(w.x * 0.12 + 8 * u, b * 0.57), C.navyD, 3 * u],[F(w.x * -0.72, b * 0.62, u * 0.95), C.pencil, 1.8 * u]); }
  L = theatre_hand(L, 1.3 * u, w.n + 1); return [[theatre_wob(d, 1.3 * u, w.n + 1,4 * u, 0), C.ply],[theatre_r(x0 - e0, b - 5 * u, end - x0 + e0 * 2 + 3 * u, 7 * u), C.ply]].concat(L, [[theatre_r(x0 - e0, b - 5 * u, end - x0 + e0 * 1.8,5 * u), C.woodD]]); }
// a leaping dolphin, cut out of wood, on its stick
function theatre_fish(C) { var b = 'M-34 14Q-20 -16 10 -14Q28 -13 36 0L46 4L34 9Q18 12 4 6Q-14 2 -24 20L-22 32L-34 24L-48 26L-40 16Z', f = 'M4 -13Q-3 -26 -13 -26Q-8 -18 -11 -9Z'; return theatre_cut(C, [[f, C.navyD],[b, C.w[1][1]],['M-26 20Q-10 0 8 7Q22 12 34 8L44 5L34 9Q18 13 4 7Q-14 3 -24 21Z', C.foam],[theatre_dry(-18,-8,40,10,4,6,4), C.w[0][1],1.8],[theatre_d(26,-3), C.ink, 4.6]],[b, f],0.8,1,3.4); }
// ---------- the wings: each thing stands on (0, 0)
// the back of a scenery flat: canvas on a timber frame, its number stencilled on, the paint from the other side showing through
function theatre_flat(C, w, h) { var P = theatre_pg, N = theatre_ln, S = theatre_r, R = theatre_dry; var L = [], o, k, st = [[w - 24,-h, 24, h]], rl = [[-30,-30, w + 6,30],[-30,-262, w + 6,24],[-30,-h * 0.735, w + 6,22]];
  L.push([S(-30,-h, w + 30, h), C.canvas],['M-30 -640Q20 -680 70 -640Q120 -620 128 -540Q90 -520 40 -532Q-10 -520 -30 -550Z', C.canvasSh],[P([[w - 24,-h],[w - 36,-h],[w - 33,-h * 0.4],[w - 40,0],[w - 24,0]]), C.canvasSh],[R(150,-690,70,40,8,5,-8) + R(20,-236,90,24,6,12,0) + R(96,-h * 0.83,80,20,5,7,6), C.canvasSh, 2.4]);
  // ACT 2, cut through a stencil
  o = N([[56,-430],[70,-474],[84,-430]]) + N([[62,-444],[78,-444]]) + N([[122,-466],[112,-474],[102,-468],[98,-452],[102,-436],[112,-430],[122,-438]]) + N([[132,-473],[162,-473]]) + N([[147,-473],[147,-430]]) + N([[182,-464],[190,-474],[202,-472],[206,-460],[198,-448],[182,-431],[208,-431]]); L.push([o, C.stencil, {w: 7.4, butt: 1}],[N([[70,-478],[70,-470]]) + N([[112,-478],[112,-470]]) + N([[112,-435],[112,-426]]) + N([[195,-446],[189,-454]]), C.canvas, {w: 3, butt: 1}]);
  rl.forEach(function (r) { L.push([S(r[0], r[1], r[2], r[3]), C.wood],[S(r[0], r[1] + r[3] - 5, r[2],5), C.woodD]); }); st.forEach(function (r) { L.push([S(r[0], r[1], r[2], r[3]), C.wood],[S(r[0] + r[2] - 6, r[1],6, r[3]), C.woodD],[N([[r[0] + 7,-h * 0.9],[r[0] + 8,-h * 0.6],[r[0] + 6,-h * 0.5]]) + N([[r[0] + 11,-300],[r[0] + 10,-120]]), C.woodD, 1.4]); });
  // plywood plates over the joints, each nailed on by eye, and the cord the flats are laced together with
  o = ''; var nl = ''; [[-30 + w - 2,-4,-1],[-30 + w, -h * 0.735 + 28,-1],[w - 6,-234,0]].forEach(function (p, n) { var s = 46 + n * 5; o += n < 2 ? P([[p[0] + 26, p[1]],[p[0] - s + 26, p[1] + 1],[p[0] + 27, p[1] - s]]) : P([[p[0] - 48, p[1] - 30],[p[0] + 2, p[1] - 33],[p[0] + 3, p[1] + 3],[p[0] - 47, p[1] + 1]]); for (k = 0; k < 4; k++) nl += theatre_d(p[0] + (n < 2 ? 18 - k * 9 : -40 + k * 12), p[1] - (n < 2 ? 5 + (k % 2) * 6 : 6 + (k % 2) * 17)); }); L.push([o, C.ply],[nl, C.stencil, 2.6]);
  o = theatre_sm([[w - 12,-h],[w - 6,-h * 0.78],[w - 15,-h * 0.62],[w - 8,-h * 0.5],[w - 14,-330],[w - 9,-200],[w + 3,-150],[w - 2,-118]]); L.push([o, C.hempD, 4],[o, C.hemp, 2]); return theatre_hand(L, 1.8,3); }
// the bulbs round the mirror: one is burnt out, one has gone missing
var theatre_BULBS = (function () { var b = [], i; for (i = 0; i < 5; i++) b.push([-81,-170 - i * 42]); for (i = 0; i < 4; i++) b.push([-54 + i * 36,-372]); for (i = 0; i < 5; i++) b.push([81,-338 + i * 42]); return b; })(), theatre_DEAD = 11, theatre_GONE = 3;
function theatre_table(C) { var P = theatre_pg, N = theatre_ln, S = theatre_sm, R = theatre_r;
  var L = [], k, o = '';
  [-1,1].forEach(function (s) { o += P([[s * 104,-60],[s * 86,-60],[s * 92,0],[s * 101,0]]); }); L.push([o, C.tabD]);
  L.push([R(-108,-112,216,56), C.tab],[R(-108,-66,216,10), C.tabSh],['M-46 -112L46 -112L46 -74Q0 -56 -46 -74Z', C.tabD]);
  [[-78,0],[78,9]].forEach(function (p) { var x = p[0]; if (p[1]) L.push([R(x - 25,-100,50,40), C.tabD]); L.push([R(x - 25,-104 + p[1],50,35), C.tabSh],[R(x - 22,-101 + p[1],44,26), C.tab],[theatre_c(x, -87 + p[1],4), C.trim]); });
  L.push([R(-118,-127,236,15), C.tabSh],[R(-118,-128,236,8), C.tab]);
  // paint worn off where hands and hips rub it
  L.push([P([[40,-128],[92,-128],[84,-124.6],[52,-125]]) + P([[104,-112],[108,-112],[108,-84],[105,-94]]) + P([[92,-30],[97,-31],[98,-4],[94,-2]]) + P([[-20,-128],[2,-128],[-6,-125.4]]), C.woodHi]);
  // the mirror
  L.push([P([[-36,-127],[38,-127],[30,-146],[-30,-146]]), C.tabD],['M-97 -146L-97 -372Q-96 -392 -74 -393Q-34 -397 -20 -410Q0 -422 22 -409Q40 -396 76 -393Q97 -390 97 -370L96 -146Z', C.tab],['M80 -392Q97 -389 97 -370L96 -146L88 -146L89 -368Q90 -384 80 -392Z', C.tabSh],[S([[-26,-400],[-10,-409],[2,-402],[-4,-395],[-10,-400]]) + S([[8,-402],[20,-404],[32,-396]]), C.trim, 4],[R(-69,-358,138,196), C.trim],[R(-62,-352,124,184), C.mir]);
  // in the glass: the edge of the curtain, somebody's coat on a hook
  L.push([P([[-62,-352],[-26,-352],[-42,-260],[-50,-168],[-62,-168]]), C.cBase],[P([[-52,-352],[-42,-352],[-52,-250],[-57,-168],[-62,-168],[-62,-240]]), C.cShade],[P([[62,-300],[30,-306],[-8,-168],[62,-168]]), C.mirL],[P([[33,-318],[43,-318],[54,-308],[62,-262],[62,-240],[54,-240],[52,-212],[22,-214],[21,-238],[12,-240],[20,-306]]), C.mast],[P([[33,-318],[38,-300],[37,-213],[22,-214],[24,-290],[21,-240],[12,-240],[20,-306]]), C.mastD],[P([[32,-320],[44,-320],[41,-302],[38,-298],[34,-304]]), C.stripe],[N([[38,-330],[38,-320]]), C.trim, 3.4]);
  // cards tucked into the frame
  L.push([P([[30,-206],[64,-213],[70,-180],[36,-172]]), C.sail],[N([[38,-198],[58,-202]]) + N([[40,-190],[62,-194]]) + N([[41,-182],[52,-184]]), C.line, 1.6],[P([[-70,-270],[-42,-262],[-48,-238],[-75,-246]]), C.trim],[P([[-66,-265],[-46,-259],[-50,-243],[-70,-249]]), C.navy]);
  o = ''; var o3 = '', ds = ''; theatre_BULBS.forEach(function (b, i) { if (i === theatre_GONE) { ds += theatre_d(b[0], b[1]); return; } if (i === theatre_DEAD) { L.push([theatre_c(b[0], b[1],8.4), C.dead],[S([[b[0] - 3, b[1] + 3],[b[0], b[1] - 3],[b[0] + 3, b[1] + 3]]), C.ink, 1.2]); return; } o += theatre_d(b[0], b[1]); o3 += theatre_d(b[0] - 1.6, b[1] - 2); }); L.push([ds, C.tabD, 13],[ds, C.ink, 6],[o, C.bulbR, 17.6],[o3, C.bulb, 11]);
  // on the table: a wig on its block, brushes in a mug, tulips in a jam jar
  L.push([P([[28,-128],[66,-128],[58,-138],[36,-138]]), C.woodD],[P([[42,-138],[52,-138],[51,-152],[43,-152]]), C.wood],['M24 -152Q14 -172 22 -190Q30 -212 50 -211Q70 -209 73 -188Q80 -172 70 -152Q74 -144 66 -141Q58 -141 60 -152Q50 -160 47 -152Q38 -160 34 -151Q36 -141 27 -140Q19 -143 24 -152Z', C.sail],['M60 -206Q72 -200 73 -188Q80 -172 70 -152Q74 -144 66 -141Q62 -141 60 -146Q66 -176 60 -206Z', C.sailSh],[S([[27,-176],[35,-184],[44,-178]]) + S([[25,-163],[32,-170],[41,-165]]) + S([[36,-198],[46,-203],[56,-196]]) + S([[49,-184],[57,-188],[64,-181]]) + S([[52,-170],[59,-174],[66,-167]]), C.sailSh, 2.4]);
  L.push([N([[84,-150],[78,-186]]) + N([[90,-150],[93,-190]]) + N([[95,-150],[106,-178]]), C.wood, 3.2],[N([[78,-187],[77,-194]]), C.stripe, 8],[N([[93,-190],[94,-200]]), C.ink, 9],[N([[106,-179],[109,-186]]), C.sail, 7],[P([[74,-156],[104,-156],[102,-127],[76,-127]]), C.stripe],[P([[96,-156],[104,-156],[102,-127],[95,-127]]), C.stripeSh],[P([[78,-146],[98,-147],[97,-139],[79,-138]]), C.sail]);
  return theatre_hand(L, 1.5,5); }
// the stool, with the script left open on it
function theatre_stool(C) { var P = theatre_ln; return theatre_hand([[P([[-15,-50],[-26,-1]]) + P([[15,-50],[23,-1]]) + P([[2,-50],[1,-5]]), C.woodD, 6.4],[P([[-20,-22],[19,-25]]), C.woodD, 4],[P([[-17,-50],[-28,-2]]) + P([[13,-50],[21,-2]]), C.wood, 2.6],[theatre_e(0,-54,32,8.4), C.woodD],[theatre_e(0,-57,32,8), C.wood],[theatre_pg([[-25,-62],[-2,-57],[25,-64],[21,-70],[-1,-64],[-22,-68]]), C.sail],[theatre_pg([[-2,-57],[25,-64],[21,-70],[-1,-64]]), C.sailSh],[P([[-17,-65],[-7,-63]]) + P([[-18,-62.6],[-9,-60.6]]), C.stripe, 1.4],[P([[4,-62.6],[15,-65.6]]) + P([[5,-60.4],[12,-62.2]]), C.line, 1.2]],0.9,2); }
// the trunk of props, lid open: a sword, a horn, a red cloth and a rubber chicken trying to leave
function theatre_trunk(C) { var P = theatre_pg, N = theatre_ln, S = theatre_r;
  var L = [];
  L.push(['M-94 -76L-106 -156Q-107 -172 -88 -176L82 -182Q102 -181 104 -162L94 -76Z', C.trunkD],['M-84 -80L-95 -152Q-95 -164 -82 -167L78 -172Q92 -171 93 -158L84 -80Z', C.inside],['M-84 -80L-88 -106L86 -112L84 -80Z', C.insideSh],[P([[34,-158],[66,-161],[69,-126],[38,-122]]), C.sail],[P([[39,-153],[62,-155],[64,-138],[41,-135]]), C.navy],[N([[43,-129],[60,-132]]), C.line, 1.8]);
  L.push([N([[-52,-70],[-78,-164]]), C.chromeD, 9],[N([[-54,-70],[-80,-164]]), C.chrome, 4.6],[N([[-78,-164],[-86,-194]]), C.strap, 7],[theatre_d(-87,-198), C.trim, 11],[N([[-100,-157],[-57,-169]]), C.goldD, 8],[N([[-99,-158.6],[-59,-170]]), C.trim, 4.4]);
  L.push(['M-26 -76Q-14 -118 6 -138L20 -126Q0 -112 -8 -72Z', C.trim],['M-26 -76Q-14 -118 6 -138L10 -134Q-8 -114 -17 -74Z', C.goldHi],[P([[-8,-148],[22,-164],[36,-130],[12,-120]]), C.trim],[theatre_e(29,-147,6.6,18), C.goldD],['M-62 -76Q-54 -100 -36 -92Q-20 -104 -8 -92Q8 -98 14 -78Z', C.cBase],['M-40 -76Q-36 -92 -20 -90Q-28 -84 -26 -76Z', C.cShade]);
  L.push([S(-100,-82,200,80), C.trunk],[S(-100,-20,200,18), C.trunkD],[N([[-96,-58],[-70,-56]]) + N([[-40,-60],[30,-57]]) + N([[-34,-38],[20,-39]]) + N([[72,-52],[96,-54]]), C.trunkHi, 2],[S(-104,-90,208,12), C.trunkD],[S(-104,-91,208,6), C.trunkHi]);
  [-60,56].forEach(function (x, n) { L.push([S(x - 8,-78,16,76), C.strap],[S(x - 11,-58 + n * 5,22,17), C.trim],[S(x - 5,-53 + n * 5,10,7), C.strap]); });
  L.push([P([[-100,-82],[-78,-82],[-100,-62]]) + P([[100,-2],[80,-2],[100,-21]]) + P([[-100,-2],[-82,-2],[-100,-20]]), C.trim],[S(-13,-88,25,22), C.trim],[theatre_c(0,-79,3.2), C.ink],[N([[0,-78],[0,-71]]), C.ink, 2.6]);
  L.push([P([[-34,-56],[2,-60],[6,-38],[-10,-33],[-14,-37],[-29,-34]]), C.sail],[P([[-29,-51],[-3,-54],[-1,-46],[-27,-42]]), C.stripe],[P([[14,-34],[36,-30],[32,-12],[10,-16]]), C.navy]);
  // the chicken, over the edge
  L.push(['M72 -18Q70 -8 78 -9Q80 0 88 -5Q96 -1 97 -12L92 -22Z', C.stripe],['M60 -92Q70 -104 84 -96Q92 -84 91 -60Q104 -50 101 -32Q96 -14 80 -15Q66 -18 67 -34Q70 -46 76 -52Q76 -70 66 -82Z', C.goldHi],['M84 -96Q92 -84 91 -60Q104 -50 101 -32Q96 -14 80 -15Q92 -22 91 -36Q88 -50 82 -56Q86 -78 78 -98Z', C.moonSh],[P([[99,-44],[124,-41],[100,-33]]), C.gold],[P([[100,-33],[117,-27],[96,-25]]), C.goldD],['M96 -46Q100 -58 107 -53Q110 -46 101 -43Z', C.stripe],[theatre_d(88,-36), C.sail, 11],[theatre_d(90,-35), C.ink, 5],[N([[79,-80],[88,-78]]) + N([[80,-73],[88,-71]]), C.moonSh, 1.8]);
  return theatre_hand(L, 1.6,1); }
// the costume rail: a sea captain's coat, a red dress, a striped shirt and two empty hangers
function theatre_rail(C) { var P = theatre_pg, N = theatre_ln, S = theatre_d;
  var L = [], k, Y = -262, both = function (x, a) { return P(a.map(function (p) { return [x + p[0], p[1]]; })) + P(a.map(function (p) { return [x - p[0], p[1]]; })); };
  L.push([N([[-104,-8],[-102,-276]]) + N([[112,-8],[112,-276]]) + N([[-104,-20],[112,-20]]), C.chromeD, 6.4],[N([[-105.6,-10],[-103.6,-274]]) + N([[110.4,-10],[110.4,-274]]), C.chrome, 2.6],[N([[-118,-9],[-90,-9]]) + N([[98,-9],[126,-9]]), C.chromeD, 6],[S(-115,-4) + S(-93,-4) + S(101,-4) + S(123,-4), C.ink, 9]);
  var hang = function (x, t) { L.push([theatre_sm([[x - 5, Y - 8],[x, Y - 16],[x + 5, Y - 8],[x, Y + 1],[x, Y + 7]]), C.chromeD, 2.4],[N([[x - 22, Y + 20 + (t || 0)],[x, Y + 7],[x + 22, Y + 20 - (t || 0)]]), C.woodD, 4.6]); };
  hang(88,-4); hang(76,5);
  hang(24); L.push([both(24,[[0, Y + 36],[10, Y + 24],[17, Y + 24],[15, Y + 44],[12, Y + 92],[0, Y + 96]]), C.cBase], '', ['M12 -172Q-2 -120 -24 -84L-12 -76L2 -84L16 -74L30 -84L46 -76L72 -88Q50 -122 36 -172Z', C.cBase],['M24 -170L18 -82L30 -84L32 -168Z', C.cShade],['M36 -170Q46 -126 60 -84L72 -88Q50 -122 36 -172Z', C.cShade],[N([[13,-172],[35,-172]]), C.trim, 5]);
  hang(-66); L.push([both(-66,[[0, Y + 14],[15, Y + 11],[30, Y + 24],[37,-138],[23,-136],[21, Y + 62],[31,-62],[0,-60]]), C.navy],[P([[-66, Y + 24],[-62, Y + 26],[-60,-60],[-66,-60]]), C.navyD],[both(-66,[[1, Y + 18],[12, Y + 12],[15, Y + 60],[3, Y + 98]]), C.trim],[both(-66,[[23,-152],[38,-154],[38,-138],[22,-137]]), C.trim],[[0,1,2,3].map(function (n) { return S(-74,-150 + n * 20) + (n === 2 ? '' : S(-58,-150 + n * 20)); }).join(''), C.trim, 5.4],[N([[-88,-110],[-90,-70]]) + N([[-48,-120],[-46,-74]]), C.navyD, 2.4]);
  hang(-16,3); L.push([both(-16,[[0, Y + 14],[14, Y + 11],[29, Y + 24],[34,-186],[22,-185],[19, Y + 50],[20,-100],[0,-98]]), C.sail]); var st = ''; for (k = 0; k < 6; k++) st += P([[-36, Y + 36 + k * 21],[4, Y + 34 + k * 21],[4, Y + 42 + k * 21],[-36, Y + 45 + k * 21]]); L.push([st, C.stripe],[P([[-6, Y + 40],[4, Y + 40],[4,-100],[-4,-99]]), C.shadow]);
  L.push([N([[-103, Y - 12],[112, Y - 14]]), C.chromeD, 6.6],[N([[-102, Y - 13.6],[111, Y - 15.6]]), C.chrome, 2.8]);
  // a plumed hat hung on the end post, a paper label on the captain's coat
  L.push(['M88 -276Q92 -304 114 -304Q136 -302 137 -276Q112 -268 88 -276Z', C.navy],['M74 -276Q82 -288 100 -278Q120 -272 146 -284Q150 -274 138 -266Q112 -254 86 -264Q74 -268 74 -276Z', C.navyD],['M128 -290Q146 -322 172 -318Q168 -306 158 -304Q162 -296 150 -294Q148 -286 134 -284Z', C.sail],[theatre_sm([[132,-286],[148,-306],[166,-315]]), C.sailSh, 2],[P([[-52, Y - 4],[-40, Y - 8],[-33, Y + 10],[-45, Y + 15]]), C.sail],[N([[-46, Y],[-39, Y - 2]]) + N([[-44, Y + 6],[-37, Y + 4]]), C.line, 1.4]);
  return theatre_hand(L, 1.7,4); }
// the paint for the waves: a kettle with its brush across, drips down the side
function theatre_pot(C) { var P = theatre_pg; return theatre_hand([[P([[-19,-34],[19,-34],[16,0],[-16,0]]), C.chrome],[P([[7,-34],[19,-34],[16,0],[6,0]]), C.chromeD],[theatre_e(0,-34,19,5), C.w[1][1]],['M-19 -34L-6 -30L-7 -12Q-9 -8 -11 -12L-12 -22Q-14 -20 -15 -22Z', C.w[1][1]],[theatre_sm([[-19,-32],[-26,-56],[2,-66],[24,-54],[19,-32]]), C.chromeD, 2],[theatre_ln([[-6,-40],[44,-47]]), C.woodD, 5],[P([[-32,-40],[-10,-44],[-8,-35],[-30,-31]]), C.w[1][1]],[P([[-10,-44],[0,-44],[1,-36],[-8,-35]]), C.chromeD]],0.8,1); }
// a stage lamp hanging from (0, 0), pointing straight down: k 0 short with barn doors, 1 a long one
function theatre_lamp(C, col, k) { var P = theatre_pg, N = theatre_ln; var y = k ? 88 : 56, L = [[N([[0,-9],[0,8]]), C.ironD, 6],[N([[-17,34],[-17,12],[-9,7],[10,7],[17,13],[17,34]]), C.ironHi, 3.4], k ? [P([[-13,14],[13,14],[13,44],[10,48],[12,88],[-12,88],[-10,48],[-13,44]]), C.iron] : [P([[-12,13],[12,12],[16,27],[16,56],[-15,56],[-15,26]]), C.iron],[k ? P([[6,14],[13,14],[13,44],[10,48],[12,88],[5,88]]) : P([[6,13],[12,12],[16,27],[16,56],[8,56],[8,26]]), C.ironD],[N([[-9,21],[3,21]]) + N([[-9,27],[3,27]]) + N([[-9,33],[3,33]]), C.ironHi, 1.8],[theatre_d(-17,36) + theatre_d(17,36), C.ironHi, 6.4]];
  if (!k) L.push([P([[-17,56],[-31,76],[-23,79],[-11,58]]) + P([[17,56],[28,80],[20,82],[11,58]]), C.ironD]); L.push([theatre_e(0, y, 14,4.6), col],[theatre_e(1, y, 8,2.6), C.lens]); return theatre_hand(L, 0.8,2 + k); }
// a sandbag on its rope: tied neck at (0, 0); one corner is taped
function theatre_bag(C) { return theatre_hand([['M-7 4Q-27 18 -26 42Q-25 60 2 61Q27 61 24 39Q24 16 7 4Z', C.bag],['M4 4Q12 24 8 40Q4 54 -14 58Q-6 61 2 61Q27 61 24 39Q24 16 7 4Z', C.bagSh],[theatre_pg([[-22,40],[-6,36],[-3,47],[-19,52]]), C.sheet],['M-9 4Q-13 -8 -6 -10L6 -9Q13 -8 9 4Z', C.bag],[theatre_ln([[-8,3],[8,2]]), C.hempD, 5]],1.2,1); }

SCENES.theatre = function (W, H, dk, rnd) { var P = theatre_pg, S = theatre_ln, R = theatre_sm, O = theatre_r, E = theatre_group, Y = theatre_wob;
  var G = theatre_geo(W, H), ph = G.ph, u = G.u, C = Object.assign({}, theatre_C[dk ? 'D' : 'L']), far = Lay(0), mid = Lay(0), near = Lay(0), i, k, o, X = 'th' + (dk ? 'd' : 'l') + Math.round(W), cx = G.cx, hw = G.hw, defs = '';
  // ---- the house beyond the stage, and the golden arch round it
  var hs = theatre_house(G, C, dk, X), F = hs.F, ch = theatre_pr(G, 0,1.6, ph ? 1.16 : 0.98); F.push(E(theatre_chand(C), ph ? cx + 30 * u : cx + 16 * u, ch[1] - 30 * u, u * (ph ? 0.9 : 0.92)));
  var ax = hw * 0.99, aw = (ph ? 17 : 34) * u, ay = G.val[0] + G.val[1] * 0.62, ar = H * (ph ? 0.16 : 0.24), arch = function (d) { var q = ax - d, p = [[cx - q, G.fl + 30 * u],[cx - q, ay + ar]]; return p.concat(theatre_arc(cx, ay + ar, q, ar - d, -Math.PI, 0,14), [[cx + q, G.fl + 30 * u]]); }, ring = function (a, b) { return P(arch(a).concat(arch(b).reverse())); };
  F = F.concat(theatre_hand([[ring(-60 * u, aw), C.archSh],[ring(aw * 0.1, aw * 0.26), C.archHi],[ring(aw * 0.36, aw * 0.8), C.arch],[ring(aw * 0.86, aw), C.archD]],1.2 * u, 2));
  theatre_paint(far, F, '');

  // ---- the stage: boards running away from us, a pool of light with an edge, tape where the actors stand
  var M = [], fl = G.fl, vy = H * 0.3, fx = function (x, y) { return cx + (x - cx) * (y - vy) / (H - vy); }, bw = (ph ? 62 : 80) * u, nb = Math.ceil((W / 2 + 160) / (bw * (fl - vy) / (H - vy))) + 1, o2 = '', o3 = '';
  M.push([O(-50, fl, W + 100, H - fl + 50), C.fl]); o = '';
  for (i = -nb; i <= nb; i++) { var xb = cx + (i + 0.22 * (hash(i + 90) - 0.5)) * bw; if ((fx(xb, H) < -90 && fx(xb, fl) < -90) || (fx(xb, H) > W + 90 && fx(xb, fl) > W + 90)) continue; var y0 = hash(i + 7) < 0.3 ? lerp(fl, H, 0.3) : fl; o += S([[fx(xb, y0), y0],[fx(xb, H + 40), H + 40]]); if (hash(i + 40) < 0.34) o2 += P([[fx(xb, fl), fl],[fx(xb + bw, fl), fl],[fx(xb + bw, H + 40), H + 40],[fx(xb, H + 40), H + 40]]); if (hash(i * 3 + 2) < 0.6) { var yj = lerp(fl, H, 0.3 + 0.6 * hash(i * 3)); o3 += S([[fx(xb, yj), yj],[fx(xb + bw, yj), yj]]); } }
  M.push([o2, C.flAlt]); var py = H * (ph ? 0.84 : 0.945), pw = G.waves[2].x * (ph ? 0.72 : 0.6);
  M.push([Y(theatre_e(cx - 20 * u, py, pw, H * (ph ? 0.045 : 0.05)), 2 * u, 3), C.pool],[o, C.flLn, 1.5 * u],[o3, C.flLn, 1.7 * u]);
  M.push([P([[cx - G.waves[2].x - 70 * u, H * (ph ? 0.8 : 0.915)],[cx - G.waves[2].x, G.waves[2].base - 4 * u],[cx + G.waves[2].x, G.waves[2].base - 4 * u],[cx + G.waves[2].x - 30 * u, H * (ph ? 0.8 : 0.915)]]), C.shadow]);
  var tp = function (x, y, s, r, col) { return [P(theatre_rt([[-s, -s * 0.16],[s, -s * 0.2],[s * 1.06, s * 0.16],[-s * 0.96, s * 0.18]], x, y, r + 0.72)) + P(theatre_rt([[-s * 1.04,-s * 0.2],[s * 0.92,-s * 0.16],[s, s * 0.2],[-s, s * 0.16]], x, y, r - 0.66)), col]; };
  M.push(tp(cx + 74 * u, py + 6 * u, 13 * u, 0.1, C.blue), tp(cx - (ph ? 36 : 128) * u, py - 4 * u, 11 * u, -0.2, C.trim)); if (!ph) M.push([P([[cx + 176 * u, py + 18 * u],[cx + 214 * u, py + 16 * u],[cx + 215 * u, py + 21 * u],[cx + 198 * u, py + 22 * u],[cx + 200 * u, py + 34 * u],[cx + 194 * u, py + 34 * u],[cx + 192 * u, py + 22 * u],[cx + 176 * u, py + 23 * u]]), C.sail]);
  if (!ANIM) M = M.concat(theatre_set(G, C, X, 0));
  theatre_paint(mid, M, '');

  // ---- the wings: the flat on the left, the brick wall with its rope rail on the right, and what's been left lying about
  var N = [], T = ph ? [[40, H * 0.94,0.56 * G.k],[W - 62, H * 0.93,0.56 * G.k]] : [[88 * u, H * 0.962,0.95 * u],[W - 262 * u, H * 0.972,0.94 * u],[W - 112 * u, H * 0.93,0.97 * u]], cast = function (x, y, w, h) { return Y(P([[x - w, y - 4 * u],[x + w, y - 4 * u],[x + w - 10 * u, y + 5 * u],[x - w - h, y + 12 * u],[x - w - h * 0.8, y + 3 * u]]), 1.5 * u, 1); };
  if (!ph) { var wx = W - 98 * u, br = ''; N.push([O(wx, -10, W - wx + 20, G.fl + 10 + 14 * u), C.wallB]); if (dk) N.push([Y('M' + PT(W + 10, H * 0.1) + 'L' + PT(wx, H * 0.165) + 'L' + PT(wx, H * 0.4) + 'Q' + PT(wx + 40 * u, H * 0.47) + ' ' + PT(W + 10, H * 0.45) + 'Z', 2,1), C.blueLit]);
    for (i = 0; i < 21; i++) { var bx = wx + (8 + 64 * hash(i * 3 + 1)) * u, by = (Math.floor(hash(i * 7 + 2) * 27) + 1) * 20 * u; br += 'M' + PT(bx, by + 14 * u) + 'L' + PT(bx, by) + 'L' + PT(bx + (20 + 12 * hash(i)) * u, by) + (hash(i * 5) < 0.4 ? 'L' + PT(bx + 30 * u, by + 14 * u) : ''); } N.push([br, C.wallLn, 1.7 * u],[O(wx - 3 * u, -10,9 * u, G.fl + 22 * u), C.wallLn]);
    // ropes made fast round their pins, the spare hung in coils; the third has been left loose
    var py2 = H * 0.4, rp = '', co = '', pins = ''; [18,40,60,84].forEach(function (p, n) { var x = wx + p * u; pins += S([[x, py2 - 12 * u],[x, py2 + 22 * u]]); rp += S([[x + (n - 1.5) * 1.5 * u, -10],[x, py2 - 4 * u]]); if (n !== 2) co += R([[x - 1 * u, py2],[x - 9 * u, py2 + (26 + n * 7) * u],[x, py2 + (48 + n * 9) * u],[x + 9 * u, py2 + (24 + n * 6) * u],[x + 1 * u, py2 + 2 * u]]) + R([[x, py2 + 2 * u],[x - 5 * u, py2 + 24 * u],[x + 1 * u, py2 + (40 + n * 8) * u],[x + 5 * u, py2 + 22 * u],[x, py2]]); else co += R([[x, py2],[x + 5 * u, py2 + 60 * u],[x - 6 * u, py2 + 130 * u],[x + 9 * u, py2 + 190 * u]]); });
    N.push([rp, C.hempD, 4.4 * u],[rp, C.hemp, 2 * u],[pins, C.woodHi, 5 * u],[Y(O(wx - 2 * u, py2, W - wx + 20,15 * u), 1.2,2), C.wood],[Y(O(wx - 2 * u, py2 + 11 * u, W - wx + 20,5 * u), 1.2,2), C.woodD],[co, C.hempD, 4.2 * u],[co, C.hemp, 2 * u]);
    var lx0 = W - 30 * u, ly = H * 0.135; N.push([S([[lx0,-10],[lx0, ly - 16 * u]]), C.cable, 2.6 * u],[P([[lx0 - 10 * u, ly - 18 * u],[lx0 + 10 * u, ly - 18 * u],[lx0 + 12 * u, ly - 8 * u],[lx0 - 12 * u, ly - 8 * u]]), C.iron],[theatre_e(lx0, ly + 4 * u, 8.6 * u, 12 * u), dk ? '#BFD9F2' : C.blue],[S([[lx0 - 10 * u, ly - 8 * u],[lx0 - 10 * u, ly + 12 * u],[lx0, ly + 20 * u],[lx0 + 10 * u, ly + 12 * u],[lx0 + 10 * u, ly - 8 * u]]) + S([[lx0 - 10 * u, ly + 3 * u],[lx0 + 10 * u, ly + 3 * u]]), C.iron, 2 * u]);
    var FW = 262, FH = 800; N.push([cast(130 * u, H * 0.945,130 * u, 0), C.shadow], E(theatre_flat(C, FW, FH), 0, H * 0.94, u)); N.push([cast(T[2][0], T[2][1],112 * u, 40 * u), C.shadow], E(theatre_rail(C), T[2][0], T[2][1], T[2][2])); }
  N.push([cast(T[0][0], T[0][1],96 * T[0][2],30 * u) + cast(T[1][0], T[1][1],98 * T[1][2],34 * u), C.shadow], E(theatre_table(C), T[0][0], T[0][1], T[0][2]), E(theatre_trunk(C), T[1][0], T[1][1], T[1][2]));
  if (!ph) N.push([cast(268 * u, H * 0.982,24 * u, 26 * u), C.shadow], E(theatre_stool(C), 268 * u, H * 0.982,0.98 * u)); var px = ph ? cx - 48 * u : cx - G.waves[2].x * 0.52; N.push([cast(px, H * (ph ? 0.835 : 0.946), 16 * u, 22 * u), C.shadow],[theatre_d(px + 34 * u, H * (ph ? 0.838 : 0.95)) + theatre_d(px + 44 * u, H * (ph ? 0.842 : 0.957)), C.w[1][1],4 * u],[theatre_d(px - 32 * u, H * (ph ? 0.845 : 0.962)), C.w[1][1],7 * u], E(theatre_pot(C), px, H * (ph ? 0.835 : 0.946), u * (ph ? 0.8 : 0.95)));
  // one pipe across the top, its cable taped on by the yard, and the lamps: no two aimed alike
  var ry = G.rig, lm = (ph ? [[0.17,-22,0,0],[0.41,-7,1,1],[0.68,11,2,0],[0.9,25,0,1]] : [[0.3,-20,0,0],[0.425,-9,1,1],[0.625,8,2,0],[0.7,-58,1,0],[0.86,26,0,1]]).map(function (l) { return [l[0] * W, ry + 4 * u, l[1], l[2], l[3]]; }), ls = u * (ph ? 0.78 : 0.94), rs = G.bags = ph ? [[14, H * 0.33,0.62],[W - 17, H * 0.41,0.56]] : [[292 * u, H * 0.225,0.8],[W - 132 * u, H * 0.33,1]];
  o = ''; for (i = 0; i < lm.length - 1; i++) { var x0 = lm[i][0] + 10 * u, x1 = lm[i + 1][0] - 10 * u, sg = (10 + 22 * hash(i * 3 + 5)) * u; o += R([[x0, ry + 3 * u],[lerp(x0, x1,0.3), ry + sg],[lerp(x0, x1,0.7), ry + sg * 0.7],[x1, ry + 3 * u]]); } o3 = ''; for (i = 0; i < W / 120 / u; i++) o3 += S([[(i + 0.7 * hash(i + 3)) * 130 * u, ry - 4 * u],[(i + 0.7 * hash(i + 3)) * 130 * u + 2 * u, ry + 4.4 * u]]);
  N.push([S([[-20, ry],[W + 20, ry + 2 * u]]), C.ironD, 9 * u],[S([[-20, ry - 2.4 * u],[W + 20, ry - 0.4 * u]]), C.ironHi, 2.6 * u],[o3, C.sheet, {w: 7 * u, butt: 1}],[o, C.cable, 3 * u]);
  G.spots = ph ? [0,3] : [1,4]; lm.forEach(function (l, n) { if (!(ANIM && G.spots.indexOf(n) >= 0)) N.push(E(theatre_lamp(C, C.gels[l[3]], l[4]), l[0], l[1], ls, l[2])); });
  if (!ANIM) { rs.forEach(function (r) { var l = S([[r[0],-10],[r[0], r[1]]]); N.push([l, C.hempD, 5 * u],[l, C.hemp, 2.2 * u], E(theatre_bag(C), r[0], r[1] + 8 * u, r[2] * u)); });
    G.spots.forEach(function (n) { var l = lm[n], a = l[2] * Math.PI / 180, L = H * 0.74, y = (l[4] ? 90 : 58) * ls; N.push('<g transform="translate(' + PT(l[0] - Math.sin(a) * y, l[1] + Math.cos(a) * y) + ') rotate(' + n1(l[2]) + ')"><path d="' + theatre_min(P([[-12 * ls, 0],[12 * ls, 0],[L * 0.14, L],[-L * 0.14, L]])) + '" fill="url(#' + X + 'bm)"/></g>'); }); defs = theatre_lg(X + 'bm', [[0, C.lens, 0.34],[0.6, C.lens, dk ? 0.16 : 0.12],[1, C.lens, 0]]);
    if (dk) { defs += theatre_rgd(X + 'lp', [[0, '#FFE3A0', 0.8],[0.35, '#F0A63E', 0.34],[1, '#C8741E', 0]]); N.push('<g fill="url(#' + X + 'lp)">' + theatre_BULBS.map(function (b, i) { return i === theatre_DEAD || i === theatre_GONE ? '' : '<circle cx="' + n1(T[0][0] + b[0] * T[0][2]) + '" cy="' + n1(T[0][1] + b[1] * T[0][2]) + '" r="' + n1(40 * T[0][2]) + '"/>'; }).join('') + '</g>'); } }
  theatre_paint(near, N, defs);
  if (ANIM) { ANIM.G = G; ANIM.T = T; ANIM.lm = lm; ANIM.ls = ls; ANIM.lamps = hs.lamps; ANIM.pool = [cx - 20 * u, py]; }
  return {sky: C.sky, far: far, mid: mid, near: near};
};
function theatre_rt(p, x, y, r) { var c = Math.cos(r), s = Math.sin(r); return p.map(function (q) { return [x + q[0] * c - q[1] * s, y + (q[0] * s + q[1] * c) * 0.55]; }); }
// the curtains, the swags and the painted set, at rest: for the picture without motion
function theatre_set(G, C, X, t) { var N = theatre_group;
  var L = [], u = G.u, P = function (a) { return a.map(function (p) { return theatre_sp(p[0], p[1]); }).join(''); }, Q = function (a) { return a.map(theatre_sm).join(''); };
  [-1,1].forEach(function (s) { var c = theatre_curtain(G, s, 0,0,5 * u), e = c.edge; L.push([P(c.base), C.cBase],[P(c.shade), C.cShade],[Q(c.deep), C.cDeep, 3.4 * u],[P(c.light), C.cLight],[Q(c.hi), C.cHi, 3 * u],[theatre_sm(e), C.fringeD, 8 * u],[theatre_sm(e), C.fringe, 4.6 * u]); L = L.concat(theatre_tie(G, c, s, C)); });
  var va = theatre_valance(G, C); L = L.concat(va); L.push(theatre_many(X + 'jb', theatre_jabot(C), va.at));
  theatre_sky(G).forEach(function (q) { L.push([q.r0.map(function (r) { return theatre_ln([[q.x + r[0] * q.s, -10],[q.x + r[0] * q.s, q.y + r[1] * q.s]]); }).join(''), C.hempD, 2.4 * u], N(theatre_piece(C, q), q.x, q.y, q.s, q.a)); });
  L.push(N(theatre_wave(C, G.waves[0]), G.cx, G.waves[0].y, 1));
  var sh = theatre_ship(C); theatre_FLAGS.forEach(function (f, n) { sh.push([theatre_pg(theatre_flag(f, 0.6 + n)), n === 1 ? C.trim : C.stripe]); }); L.push(N(sh, G.ship[0], G.ship[1], G.ship[2],-1.5));
  L.push(N(theatre_wave(C, G.waves[1]), G.cx - 16 * u, G.waves[1].y, 1), N(theatre_wave(C, G.waves[2]), G.cx + 12 * u, G.waves[2].y, 1)); return L; }
// what hangs over the ship, with the points its ropes hold
function theatre_piece(C, q) { return q.k === 'moon' ? theatre_moon(C) : q.k === 'star' ? theatre_tin(C, q.r, q.n) : theatre_cloud(C, q.r); }
function theatre_sky(G) { var u = G.u, H = G.H, cx = G.cx, hw = G.hw, m = G.moon, ph = G.ph, o = [{k: 'moon', x: m[0], y: m[1], s: m[2], a: 4, r0: [[2,-59],[38,-45]], n: 1}];
  (ph ? [[-0.42,0.262,10],[-0.06,0.3,8]] : [[0.3,0.255,13],[0.45,0.435,10],[-0.6,0.27,12]]).forEach(function (q, n) { o.push({k: 'star', x: cx + hw * q[0], y: H * q[1], s: u, r: q[2] * 1.2, a: [8,-14,5][n], r0: [[0,-q[2]]], n: 2 + n}); });
  (ph ? [[0.62,0.5,0,0.56]] : [[0.68,0.565,0,0.9],[-0.7,0.45,1,0.74]]).forEach(function (q, n) { o.push({k: 'cloud', x: cx + hw * q[0], y: H * q[1], s: u * q[3], r: q[2], a: n ? 2 : -3, r0: q[2] ? [[-34,-12],[32,-8]] : [[-28,-15],[26,-12]], n: 7 + n}); }); return o; }
