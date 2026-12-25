// -- batch aviation
// ---------- drawing helpers (every shape winds the same way, so shapes in one fill add up instead of cutting holes) ----------
function aviation_area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }
function aviation_pg(p) { return poly(aviation_area(p) < 0 ? p.slice().reverse() : p); }
function aviation_e(x, y, rx, ry) { if (rx <= 0 || ry <= 0) return ''; return 'M' + PT(x - rx, y) + 'a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(2 * rx) + ' 0a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(-2 * rx) + ' 0Z'; }
function aviation_c(x, y, r) { return aviation_e(x, y, r, r); }
function aviation_r(x, y, w, h) { return w <= 0 || h <= 0 ? '' : 'M' + PT(x, y) + 'h' + n1(w) + 'v' + n1(h) + 'h' + n1(-w) + 'Z'; }
function aviation_rr(x, y, w, h, r) { return w <= 0 || h <= 0 ? '' : rrect(x, y, w, h, r); }
// a round dot, for a path that's stroked: its size is the stroke's width
function aviation_d(x, y) { return 'M' + PT(x, y) + 'h0'; }
function aviation_ln(p) { return 'M' + p.map(function (q) { return PT(q[0], q[1]); }).join('L'); }
function aviation_arc(cx, cy, rx, ry, a0, a1, n) { var o = []; for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; }
// a polygon with its corners rounded by r (one number, or one for each corner)
function aviation_rp(p, r) { p = aviation_area(p) < 0 ? p.slice().reverse() : p; var n = p.length, o = '';
  for (var i = 0; i < n; i++) { var a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, q = Math.min(r, la / 2, lc / 2);
    o += (i ? 'L' : 'M') + PT(b[0] + (a[0] - b[0]) / la * q, b[1] + (a[1] - b[1]) / la * q) + 'Q' + PT(b[0], b[1]) + ' ' + PT(b[0] + (c[0] - b[0]) / lc * q, b[1] + (c[1] - b[1]) / lc * q); }
  return o + 'Z'; }
// a convex polygon pushed out by d on every side
function aviation_grow(p, d) { p = aviation_area(p) < 0 ? p.slice().reverse() : p; var n = p.length, L = p.map(function (a, i) { var b = p[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [a[0] + dy / l * d, a[1] - dx / l * d, dx, dy]; });
  return p.map(function (q, i) { var a = L[(i + n - 1) % n], b = L[i], k = a[2] * b[3] - a[3] * b[2]; if (Math.abs(k) < 1e-6) return [b[0], b[1]]; var t = ((b[0] - a[0]) * b[3] - (b[1] - a[1]) * b[2]) / k; return [a[0] + a[2] * t, a[1] + a[3] * t]; }); }
// the same path written shorter: every step from where the last one ended, to a tenth, without the spaces nobody needs
function aviation_min(d) { var X = 0, Y = 0, sx = 0, sy = 0, o = '', last = '', f = function (v) { return Math.round(v * 10); }, w = function (v) { var s = String(v / 10); return s.replace(/^(-?)0\./, '$1.'); };
  var put = function (c, a) { var s = c === last && c !== 'm' && c !== 'z' ? '' : c; a.forEach(function (v, i) { var q = w(v); s += (i || !s ? (q.charAt(0) === '-' ? '' : ' ') : '') + q; }); o += s; last = c; };
  d.replace(/([MLHVQCAZahvlz])([^MLHVQCAZahvlz]*)/g, function (m, c, r) { var a = r.trim() ? r.trim().split(/[ ,]+/).map(Number) : [], i, x, y;
    if (c === 'M') { for (i = 0; i < a.length; i += 2) { x = f(a[i]); y = f(a[i + 1]); if (i) put('l', [x - X, y - Y]); else { put('M', [x, y]); sx = x; sy = y; } X = x; Y = y; } }
    else if (c === 'L') for (i = 0; i < a.length; i += 2) { x = f(a[i]); y = f(a[i + 1]); put('l', [x - X, y - Y]); X = x; Y = y; }
    else if (c === 'l') for (i = 0; i < a.length; i += 2) { x = f(a[i]); y = f(a[i + 1]); put('l', [x, y]); X += x; Y += y; }
    else if (c === 'H') { x = f(a[0]); put('h', [x - X]); X = x; } else if (c === 'V') { y = f(a[0]); put('v', [y - Y]); Y = y; }
    else if (c === 'h') { x = f(a[0]); put('h', [x]); X += x; } else if (c === 'v') { y = f(a[0]); put('v', [y]); Y += y; }
    else if (c === 'Q') { x = f(a[2]); y = f(a[3]); put('q', [f(a[0]) - X, f(a[1]) - Y, x - X, y - Y]); X = x; Y = y; }
    else if (c === 'C') for (i = 0; i < a.length; i += 6) { x = f(a[i + 4]); y = f(a[i + 5]); put('c', [f(a[i]) - X, f(a[i + 1]) - Y, f(a[i + 2]) - X, f(a[i + 3]) - Y, x - X, y - Y]); X = x; Y = y; }
    else if (c === 'a' || c === 'A') { for (i = 0; i < a.length; i += 7) { x = f(a[i + 5]) - (c === 'A' ? X : 0); y = f(a[i + 6]) - (c === 'A' ? Y : 0); o += 'a' + w(f(a[i])) + ' ' + w(f(a[i + 1])) + ' 0 ' + a[i + 3] + ' ' + a[i + 4] + (x < 0 ? '' : ' ') + w(x) + (y < 0 ? '' : ' ') + w(y); last = 'a'; X += x; Y += y; } }
    else { o += 'z'; last = 'z'; X = sx; Y = sy; } return ''; });
  return o; }
// a list of [path, colour, stroke width] in drawing order, painted into a layer; {o: 1} as the third item fills even-odd (for rings and holes)
function aviation_paint(L, list, defs) { var out = [], last = null;
  list.forEach(function (it) { if (typeof it === 'string') { last = null; out.push(it); return; } if (!it[0]) return; var w = it[2] || 0; if (last && last.c === it[1] && last.w === w && typeof w !== 'object' && !/^url/.test(it[1])) { last.d += it[0]; return; } last = {d: it[0], c: it[1], w: w}; out.push(last); });
  L.raw = (L.raw || '') + (defs ? '<defs>' + defs + '</defs>' : '') + out.map(function (f) { if (typeof f === 'string') return f; var o = typeof f.w === 'object' ? f.w : {w: f.w}, d = '<path d="' + aviation_min(f.d) + '" ';
    if (!o.w) return d + 'fill="' + f.c + '"' + (o.eo ? ' fill-rule="evenodd"' : '') + '/>';
    return d + 'fill="none" stroke="' + f.c + '" stroke-width="' + n1(o.w) + '"' + (o.butt ? '' : ' stroke-linecap="round" stroke-linejoin="round"') + (o.da ? ' pathLength="' + o.n + '" stroke-dasharray="' + o.da + '" stroke-dashoffset="' + (o.off || 0) + '"' : '') + '/>'; }).join(''); }
function aviation_lg(id, stops, x2, y2) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (x2 || 0) + '" y2="' + (y2 == null ? 1 : y2) + '">' + stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] == null ? '' : ' stop-opacity="' + s[2] + '"') + '/>'; }).join('') + '</linearGradient>'; }
function aviation_rgd(id, stops) { return aviation_lg(id, stops).replace(/^<linearGradient id="([^"]+)"[^>]*>/, '<radialGradient id="$1">').replace('</linearGradient>', '</radialGradient>'); }
// numbers and the few letters the dials need, on a 4 x 6 grid, drawn as lines
var aviation_F = {0: 'M1.2 0H2.8L4 1.2V4.8L2.8 6H1.2L0 4.8V1.2Z', 1: 'M0.8 1.2L2.2 0V6', 2: 'M0 0.9L1 0H3L4 1V2.2L0 6H4', 3: 'M0 0H4L1.9 2.4H2.8L4 3.6V4.8L2.8 6H1L0 5.1', 4: 'M3 6V0L0 4.2H4', 5: 'M4 0H0.4L0 2.8H2.8L4 3.8V4.9L2.8 6H0', 6: 'M3.6 0H1.4L0 1.6V4.8L1.2 6H2.8L4 4.8V3.6L2.8 2.6H0', 7: 'M0 0H4L1.6 6', 8: 'M1.2 0H2.8L4 1V2L2.8 2.9H1.2L0 2V1ZM1.2 2.9L0 3.9V5L1.2 6H2.8L4 5V3.9L2.8 2.9', 9: 'M0.4 6H2.6L4 4.4V1.2L2.8 0H1.2L0 1.2V2.4L1.2 3.4H4',
  N: 'M0 6V0L4 6V0', E: 'M4 0H0V6H4M0 3H3', S: 'M4 0.8L3 0H1L0 1V2.1L1 3H3L4 3.9V5L3 6H1L0 5.2', W: 'M0 0L1 6L2 2.4L3 6L4 0', '.': 'M1.8 5.7V6',
  F: 'M4 0H0V6M0 3H3', I: 'M2 0V6', K: 'M0 0V6M4 0L0 3.4L4 6', L: 'M0 0V6H4', M: 'M0 6V0L2 3L4 0V6', O: 'M1.2 0H2.8L4 1.2V4.8L2.8 6H1.2L0 4.8V1.2Z', P: 'M0 6V0H3L4 1V2.2L3 3.2H0', R: 'M0 6V0H3L4 1V2.2L3 3.2H0M2 3.2L4 6', T: 'M0 0H4M2 0V6', U: 'M0 0V4.8L1.2 6H2.8L4 4.8V0', C: 'M4 0.9L3 0H1.2L0 1.2V4.8L1.2 6H3L4 5.1', H: 'M0 0V6M4 0V6M0 3H4'};
// a word centred on (x, y), h tall, as one path to stroke
function aviation_tx(s, x, y, h) { var u = h / 6, w = s.length * 5.4 * u - 1.4 * u, cx = x - w / 2, o = '';
  String(s).split('').forEach(function (ch) { var X = cx, Y = y - h / 2, px = 0, py = 0; o += (aviation_F[ch] || '').replace(/([MLHVZ])([^MLHVZ]*)/g, function (m, c, a) { if (c === 'Z') return 'Z'; var v = a.trim().split(/[ ,]+/).map(Number); if (c === 'H') px = v[0]; else if (c === 'V') py = v[0]; else { px = v[0]; py = v[1]; } return (c === 'M' ? 'M' : 'L') + PT(X + px * u, Y + py * u); }); cx += 5.4 * u; });
  return o; }

// ---------- the colours: sage cockpit paint, bone, black, orange and leather; the night is ink with amber dials ----------
var aviation_C = {
  L: {sky: 'linear-gradient(180deg,#5E9BC2 0%,#8DBBD0 13%,#C3D6CF 23%,#F1DDB2 31%,#F2C68C 36%,#EFBE86 100%)', sunC: '#FFF1C4', cirrus: '#DCE6DC', star: '#FFFFFF', haze: '#F3D3A2',
    clF: ['#FBE4BC', '#E9C496'], clM: ['#FFF3DA', '#D9C9B4', '#B9B4A8'], clN: ['#FFF9EA', '#C3CDCB', '#93A7AC'],
    land: '#98A361', fields: ['#8B9B5A', '#A7AD68', '#C4B672', '#D6BF80', '#7B8F58', '#B99B62', '#9CA766'], hedge: '#5F7748', wood: '#4F6B45', river: '#86AFB4', bldg: '#F4ECD8', bldgSh: '#BDB7A2', roof: '#B9573A', twr: '#E6E0CC', glass: '#2F5660', shadow: 'rgba(50,72,58,0.3)', grass: '#A5AE66',
    rwy: '#5D615D', rwyEdge: '#F7F0DC', mark: '#F7F0DC', taxi: '#8E9085', lampW: '#FFFDF2', lampG: '#3E9E6A', lampR: '#C8412E', blueL: '#3F72A8', street: '#E9B45E',
    shell: '#CCD0C0', shellHi: '#E3E4D6', shellSh: '#AAB3A5', shellDk: '#7B897F', seal: '#232B2A', rivet: '#8E9A8F',
    ovh: '#6E8680', ovhHi: '#8CA199', ovhIn: '#2C3B3B', ovhDk: '#1A2525', sw: '#EFE6CF', swSh: '#B5A685', knob: '#1B2324', led: '#E9A23A', ledG: '#5FAF77', ledR: '#C8412E', ledOff: '#48595A', tag: '#C9D0C0', guard: '#C8412E', guardSh: '#8E2A20',
    visor: 'rgba(66,96,72,0.5)', visorEd: '#3A4B42',
    glare: '#2A302E', glareHi: '#4A524D', glareDk: '#191E1D', stitch: '#8D8A72', mcp: '#8A9A92', mcpHi: '#B2BDB2', mcpDk: '#5D6E68', lcd: '#15191A', lcdTx: '#F2A73E',
    panel: '#7C958D', panelHi: '#9BB0A7', panelSh: '#627B74', panelDk: '#465B57', sub: '#8CA39A', screw: '#C2CABD', screwDk: '#4F645F', wear: '#C4C8BC', wearDk: '#9AA39A', tape: '#F1E7C9', tapeSh: '#D3C49B', pen: '#2B3A52',
    bez: '#EDE3CA', bezSh: '#AC9D7C', bezIn: '#7A6F55', face: '#151A1B', tick: '#F6EFDB', num: '#F6EFDB', needle: '#F0742A', needleB: '#F6EFDB', hub: '#3A4342', gGreen: '#5FAF77', gYel: '#E9B93C', gRed: '#D2452F', adSky: '#5B9DC0', adGnd: '#8C5C33', adLn: '#F6EFDB', ac: '#F2A73E',
    scr: '#101616', scrFr: '#262E2E', scrLn: '#3B4A48', green: '#6CC08A', mag: '#D9569C', white: '#EEF1E6', amber: '#F2A73E', land2: '#2C4B3C',
    ped: '#546A65', pedHi: '#748A83', pedDk: '#394C49', slot: '#12191A', chrome: '#D3D6CC', chromeDk: '#878E86', thr: '#EFE6CF', thrSh: '#BDAF8E', thrTop: '#F0742A', levR: '#C8412E', levB: '#3C6C98',
    yoke: '#262C2D', yokeHi: '#4B5452', yokeDk: '#141818', grip: '#A66C3A', gripHi: '#C98F58', gripDk: '#74471F', cap: '#F0742A', board: '#8A6238', boardSh: '#65441F', paper: '#FBF4DF',
    dino: '#7E9A4E', dinoSh: '#5B7436', dinoLt: '#A3B56A', ink: '#1E2524', gold: '#D9A441', shade: 'rgba(24,36,34,0.2)',
    body: '#EE7329', bodyHi: '#F79A5C', bodySh: '#C2521B', wing: '#FBF1D9', wingSh: '#D8C6A0', stripe: '#2F5A73', strut: '#65452B', cowl: '#2F5A73', cowlHi: '#5B859A', skin: '#E8B88C', scarf: '#FBF6E8', cap2: '#6E4426', lens: '#BBD6DA'},
  D: {sky: 'linear-gradient(180deg,#05080E 0%,#0A121B 12%,#122029 23%,#22333A 31%,#39443F 36%,#1A2428 100%)', sunC: '#F3E8C8', cirrus: '#1B2A34', star: '#E9E4D2', haze: '#38423E',
    clF: ['#3C4C52', '#2B3A40'], clM: ['#53656D', '#2B3B45', '#1E2C35'], clN: ['#6C7E87', '#2F404A', '#1B2832'],
    land: '#0E181D', fields: ['#0D171B', '#111D20', '#152122', '#182424', '#0B1519', '#131F22', '#101B1E'], hedge: '#091115', wood: '#081013', river: '#2E4450', bldg: '#33403F', bldgSh: '#1E2A2C', roof: '#3A2B26', twr: '#46524F', glass: '#FFD27A', shadow: 'rgba(3,6,8,0.5)', grass: '#14211F',
    rwy: '#090E11', rwyEdge: '#A7AFA6', mark: '#A7AFA6', taxi: '#121B1E', lampW: '#FFF0C4', lampG: '#6FDC9A', lampR: '#FF6A4C', blueL: '#5B8FD0', street: '#F2A846',
    shell: '#192126', shellHi: '#29343A', shellSh: '#12191D', shellDk: '#0B1013', seal: '#040608', rivet: '#33404A',
    ovh: '#1C262B', ovhHi: '#36444A', ovhIn: '#0C1114', ovhDk: '#06090B', sw: '#B7AE98', swSh: '#655E50', knob: '#080B0D', led: '#FFAE42', ledG: '#58B57E', ledR: '#F2553C', ledOff: '#263136', tag: '#E09A45', guard: '#99352A', guardSh: '#5E1F1A',
    visor: 'rgba(14,24,24,0.62)', visorEd: '#0A1012',
    glare: '#0C1012', glareHi: '#2B3336', glareDk: '#050708', stitch: '#4A4A40', mcp: '#20292D', mcpHi: '#3B474B', mcpDk: '#0F1518', lcd: '#050708', lcdTx: '#FFAE42',
    panel: '#182024', panelHi: '#2C373C', panelSh: '#10171A', panelDk: '#090D10', sub: '#1E282C', screw: '#46525A', screwDk: '#0B1013', wear: '#3A464B', wearDk: '#2A3439', tape: '#A79C80', tapeSh: '#7B7159', pen: '#1C2430',
    bez: '#4A4B46', bezSh: '#262825', bezIn: '#14171A', face: '#060809', tick: '#FFC97C', num: '#FFB650', needle: '#FF8B3A', needleB: '#FFE4B4', hub: '#2C3538', gGreen: '#4E9C6C', gYel: '#D9A534', gRed: '#D94C36', adSky: '#2D607E', adGnd: '#5C3A1F', adLn: '#FFE4B4', ac: '#FFB650',
    scr: '#050809', scrFr: '#0D1316', scrLn: '#27343A', green: '#6CD096', mag: '#E060A6', white: '#EEE9D8', amber: '#FFAE42', land2: '#173027',
    ped: '#171F23', pedHi: '#2E3A3F', pedDk: '#0D1316', slot: '#050708', chrome: '#8B928E', chromeDk: '#474F50', thr: '#BFB59C', thrSh: '#7A7260', thrTop: '#D2662A', levR: '#A83A2C', levB: '#315E88',
    yoke: '#0F1417', yokeHi: '#333D41', yokeDk: '#07090B', grip: '#6B4629', gripHi: '#8E6440', gripDk: '#432914', cap: '#D2662A', board: '#4E3820', boardSh: '#322211', paper: '#B9AE92',
    dino: '#56693C', dinoSh: '#38472A', dinoLt: '#76875A', ink: '#0A0D0E', gold: '#B5873A', shade: 'rgba(0,0,0,0.4)',
    body: '#CF6428', bodyHi: '#E58850', bodySh: '#8C3D18', wing: '#BDB49C', wingSh: '#7E775F', stripe: '#284B60', strut: '#3F2D1E', cowl: '#284B60', cowlHi: '#4C7084', skin: '#B08763', scarf: '#D9D2BE', cap2: '#452B18', lens: '#8FA9AC'}
};

// ---------- clouds: five silhouettes drawn by hand, [dx, dy, how far the line swells], lit from the right ----------
// s = the outline from the lower left corner clockwise (the last m lines are its underside); k lines of it and then n make the shaded part; d = a second cut of shade; h = chalk strokes [x, y, long]
var aviation_CL = {
  A: {m: 4, k: 4, s: [[-13, -10, 0.4], [1, -29, 0.32], [-6, -7, 0.6], [11, -30, 0.27], [14, -3, 0.5], [4, -14, 0.5], [37, -18, 0.3], [29, 12, 0.34], [3, 7, 0.6], [17, 4, 0.36], [7, 33, 0.26], [17, 3, 0.5], [12, 22, 0.34], [-6, 10, 0.45], [-30, 7, 0.08], [-13, -4, 0.25], [-52, 8, 0.07], [-32, 9, 0.12]],
    n: [[7, 19, -0.3], [31, 1, -0.26], [6, 17, -0.42], [16, 3, -0.3], [41, 13, -0.2], [33, 3, -0.2]], d: [34, -96, [[3, 14, -0.35], [27, 6, -0.34], [-22, 8, 0.2], [-16, -13, 0.3], [8, -15, 0.12]]], h: [[70, -58, 30], [80, -53, 13]]},
  B: {m: 5, k: 2, s: [[-14, -9, 0.42], [7, -23, 0.4], [33, -18, 0.34], [9, -1, 0.7], [47, -13, 0.26], [33, 13, 0.4], [5, 6, 0.7], [60, 4, 0.2], [14, 8, 0.6], [70, 12, 0.19], [12, 4, 0.6], [27, 14, 0.32], [-74, 6, 0.05], [-33, -4, 0.18], [-96, 5, 0.05], [-22, -4, 0.25], [-78, 0, 0.07]],
    n: [[13, 15, -0.36], [55, -4, -0.2], [10, 9, -0.5], [82, -2, -0.14], [24, 9, -0.4], [126, 2, -0.12]], d: [56, -44, [[8, 11, -0.3], [38, 1, -0.24], [-16, 8, 0.2], [-30, -6, 0.25]]], h: [[128, -32, 40], [146, -27, 16], [214, -19, 22]]},
  C: {m: 4, k: 2, s: [[-9, -5, 0.45], [40, -10, 0.25], [8, -4, 0.7], [56, -3, 0.18], [7, -15, 0.5], [27, -13, 0.4], [3, -9, 0.7], [41, -22, 0.32], [34, 10, 0.36], [4, 9, 0.7], [17, 3, 0.45], [15, 28, 0.3], [-3, 6, 0.6], [30, 15, 0.34], [-58, 8, 0.07], [-20, -5, 0.22], [-104, 4, 0.05], [-88, 3, 0.07]],
    n: [[46, 5, -0.18], [13, -11, -0.5], [58, -3, -0.18], [9, -13, -0.5], [30, 9, -0.35], [10, 16, -0.4], [73, 2, -0.18]], d: [178, -58, [[4, 12, -0.35], [25, 3, -0.35], [-18, 9, 0.2], [-15, -9, 0.3]]], h: [[214, -36, 26], [96, -24, 30], [106, -20, 12]]},
  D: {m: 2, k: 1, s: [[-6, -5, 0.5], [13, -13, 0.42], [31, -8, 0.32], [14, 9, 0.5], [4, 3, 0.7], [37, 8, 0.26], [-44, 5, 0.1], [-49, 1, 0.1]],
    n: [[28, 1, -0.24], [13, -4, -0.5], [58, 2, -0.16]], h: [[44, -12, 18]]},
  E: {m: 3, k: 0, s: [[60, -6, 0.1], [40, -2, 0.15], [90, 5, 0.08], [30, 3, 0.1], [-70, 5, 0.06], [-20, -4, 0.2], [-130, -1, 0.06]],
    n: [[80, -1, -0.03], [60, 2, -0.06], [80, -1, -0.04]]}
};
// lines of a cloud walked from (x, y): each swells out by its third number, the swell a little nearer one end than the other
function aviation_walk(st, segs) { var o = ''; segs.forEach(function (q, i) { var dx = q[0] * st.s, dy = q[1] * st.s, f = st.f, b = q[2] * 1.3, e = 0.02 + 0.2 * hash(i * 3.7 + q[0]), g = 0.98 - 0.22 * hash(i * 5.3 + q[1]); dx *= f; var nx = dy * f * b, ny = -dx * f * b;
  o += 'C' + PT(st.x + dx * e + nx, st.y + dy * e + ny) + ' ' + PT(st.x + dx * g + nx, st.y + dy * g + ny) + ' ' + PT(st.x + dx, st.y + dy); st.x += dx; st.y += dy; }); return o; }
// a cloud with its lower left corner on (x, y), s times the size it was drawn (f = -1 turns it over, its lower right corner on x): [its light shape, its shaded parts, the chalk]
function aviation_cloud(k, x, y, s, f) { f = f || 1; var c = aviation_CL[k], T = c.s.length - c.m, go = function (x0, y0) { return {x: x0, y: y0, s: s, f: f}; }, st = go(x, y), o = 'M' + PT(x, y) + aviation_walk(st, c.s.slice(0, T)), cxx = st.x, cyy = st.y; o += aviation_walk(st, c.s.slice(T)) + 'Z';
  var sh = go(x, y), p = 'M' + PT(x, y) + aviation_walk(sh, c.s.slice(0, c.k)) + aviation_walk(sh, c.n); p += 'L' + PT(cxx, cyy); sh.x = cxx; sh.y = cyy; p += aviation_walk(sh, c.s.slice(T)) + 'Z';
  var d = ''; if (c.d) { var q = go(x + c.d[0] * s * f, y + c.d[1] * s); d = 'M' + PT(q.x, q.y) + aviation_walk(q, c.d[2]) + 'Z'; }
  var h = ''; (c.h || []).forEach(function (w) { var a = x + w[0] * s * f, b = y + w[1] * s, l = w[2] * s * f, t = 1.1 * Math.min(1.6, s); h += 'M' + PT(a, b) + 'Q' + PT(a + l * 0.4, b - t * 1.3) + ' ' + PT(a + l, b - t * 0.4) + 'Q' + PT(a + l * 0.5, b + t) + ' ' + PT(a, b) + 'Z'; });
  return [o, p, d, h]; }
function aviation_plane(C) { var p = aviation_rp, L = [];
  // the far halves of the wings and tail
  L.push([p([[30, -30], [2, -30], [12, -38], [38, -38]], 3) + p([[24, 6], [0, 6], [12, -3], [34, -3]], 2) + p([[-40, -4], [-54, -4], [-48, -10], [-36, -10]], 2), C.wingSh]);
  L.push([aviation_ln([[10, -30], [8, -10]]) + aviation_ln([[24, -30], [28, -8]]) + aviation_ln([[30, -36], [26, -2]]), C.strut, 1.4]);
  // the undercarriage
  L.push([aviation_ln([[14, 10], [20, 24]]) + aviation_ln([[28, 10], [21, 24]]), C.strut, 2.2], [aviation_c(21, 25, 6), C.ink], [aviation_c(21, 25, 2.4), C.wing], [p([[-46, 3], [-52, 9], [-49, 10], [-42, 5]], 1), C.strut]);
  // the fuselage, its lit back and shaded belly, the stripe, the engine cowling
  L.push([p([[38, -11], [49, -8], [52, 0], [49, 9], [38, 12], [6, 13], [-44, 4], [-54, -1], [-50, -5], [-16, -10], [-6, -12], [20, -12]], 5), C.body]);
  L.push([p([[38, 5], [50, 4], [48, 9], [38, 12], [6, 13], [-44, 4], [-54, -1], [-30, 1], [6, 5]], 3), C.bodySh]);
  L.push([p([[34, -10], [18, -11], [-6, -11], [-16, -9], [-48, -4.6], [-46, -3], [-14, -6], [18, -8], [34, -7]], 1), C.bodyHi]);
  L.push([aviation_pg([[34, -1.5], [34, 2], [-46, 0.2], [-50, -1.6]]), C.wing]);
  L.push([p([[34, -12], [46, -10], [52, -3], [52, 4], [46, 10], [34, 13]], 5), C.cowl], [p([[34, -12], [46, -10], [50, -5], [34, -6]], 3), C.cowlHi], [aviation_ln([[34, -11], [34, 12]]), C.ink, 1.2], [aviation_c(41, 7.6, 1.3) + aviation_c(45.6, 6.4, 1.2), C.ink]);
  // the fin and rudder, the near tailplane
  L.push([p([[-32, -7], [-46, -26], [-56, -27], [-60, -20], [-56, 0], [-48, 0]], 5), C.body], [p([[-46, -26], [-56, -27], [-60, -20], [-56, 0], [-50, 0], [-51, -14]], 3), C.wing], [aviation_pg([[-49.6, -20.5], [-58.4, -18.6], [-57.8, -14.4], [-50.4, -16]]) + aviation_pg([[-51, -9.6], [-57, -8.4], [-56.6, -4.6], [-50.6, -5.4]]), C.stripe]);
  L.push([p([[-38, -2], [-54, -2], [-64, 6], [-48, 7]], 2.5), C.wing], [p([[-60, 3], [-64, 6], [-48, 7], [-46, 5]], 1.5), C.wingSh]);
  // the open cockpit: a windscreen, the pilot in a leather cap and goggles
  L.push([aviation_e(-14, -10, 9, 2.6), C.ink], [aviation_c(-15, -16, 5.6), C.skin], [p([[-21, -15], [-21, -21], [-16, -23.6], [-10, -21], [-9.6, -17.4], [-15, -17], [-17, -11.4], [-20, -12]], 3), C.cap2], [aviation_rr(-14.6, -19.4, 6, 4, 1.8), C.lens], [aviation_ln([[-20, -17.4], [-14.6, -17.4]]), C.ink, 1], [aviation_pg([[-4, -11], [-7, -18], [-5, -18.4], [0, -11.4]]), C.lens]);
  // the near halves of the wings, with ribs and a stripe, and the struts between them
  L.push([p([[25, 9], [-2, 9], [-18, 22], [10, 23]], 3), C.wing], [aviation_pg([[-15, 19.6], [-18, 22], [10, 23], [12, 20.6]]), C.wingSh], [aviation_pg([[-10.6, 16], [-13.6, 18.4], [13.6, 19.2], [16, 16.8]]), C.stripe]);
  L.push([aviation_ln([[-10, -22], [-8, 17]]) + aviation_ln([[14, -21], [10, 18]]) + aviation_ln([[14, -21], [-8, 17]]) + aviation_ln([[6, -30], [2, -11]]) + aviation_ln([[22, -30], [20, -11]]), C.strut, 1.6]);
  L.push([p([[31, -33], [1, -33], [-19, -18], [14, -16]], 4), C.body], [aviation_pg([[-15.6, -20.6], [-19, -18], [14, -16], [17, -18.6]]), C.bodySh], [aviation_pg([[-7.4, -26.8], [-11.4, -23.8], [20.4, -21.8], [23.8, -24.8]]), C.wing], [aviation_ln([[5, -32], [-13, -19]]) + aviation_ln([[14, -32], [-3, -18.4]]) + aviation_ln([[23, -32], [7, -17.6]]), C.bodySh, 0.8]);
  return L; }
// a list placed and scaled for the still picture (paths in local units can't be moved without a transform, so the group carries one)
function aviation_group(list, x, y, s, rot) { var L = {}; aviation_paint(L, list); return '<g transform="translate(' + PT(x, y) + ') rotate(' + n1(rot || 0) + ') scale(' + (Math.round(s * 1000) / 1000) + ')">' + L.raw + '</g>'; }
// the scarf, streaming back from the pilot's neck; ph is where the flutter is
// the scarf, streaming back from the pilot's neck; ph is where the flutter is
function aviation_scarf(ph) { var up = [], lo = []; for (var i = 0; i <= 8; i++) { var u = i / 8, x = -18 - u * 25, y = -11.6 - u * 2 + Math.sin(ph - u * 5.4) * 3.6 * u; up.push([x, y - 1.6 - u * 0.8]); lo.unshift([x, y + 1.6 + u * 1]); } return up.concat(lo); }
// worn paint round (x, y), w by h: one ragged patch of bare metal and a few chips off to the side
function aviation_wear(x, y, w, h, sd) { var o = ''; [[0, 0, 0.8, 17], [-0.46, 0.3, 0.2, 6], [0.44, -0.36, 0.16, 5], [0.3, 0.52, 0.12, 5]].forEach(function (c, j) { if (j && w < 14) return; var p = []; for (var i = 0; i < c[3]; i++) { var a = i / c[3] * Math.PI * 2, r = (i % 2 ? 0.6 : 0.8) + 0.3 * hash(sd + i * 2.3 + j * 9); p.push([x + (c[0] + Math.cos(a) * c[2] * 0.5 * r) * w, y + (c[1] + Math.sin(a) * c[2] * 0.5 * r) * h]); } o += aviation_pg(p); }); return o; }
// a lever: its handle at (0, 0), the shaft running down to (dx, dy); throttles are cream with an orange cap, propellers blue, mixtures red with a ribbed rim
function aviation_lever(C, k, dx, dy, s) { var h = {thr: [C.thr, C.thrSh, C.thrTop], red: [C.levR, C.guardSh], blue: [C.levB, C.cowl]}[k], L = [], w = 5 * s;
  L.push([aviation_pg([[-w * 0.5, 6 * s], [w * 0.5, 6 * s], [dx + w * 0.62, dy], [dx - w * 0.62, dy]]), C.chrome], [aviation_pg([[w * 0.1, 6 * s], [w * 0.5, 6 * s], [dx + w * 0.62, dy], [dx + w * 0.12, dy]]), C.chromeDk]);
  if (k === 'thr') L.push([aviation_rr(-13 * s, -11 * s, 26 * s, 20 * s, 6 * s), h[1]], [aviation_rr(-13 * s, -11 * s, 26 * s, 15 * s, 6 * s), h[0]], [aviation_rr(-13 * s, -11 * s, 26 * s, 6.4 * s, 3.2 * s), h[2]], [aviation_wear(7 * s, -8.6 * s, 9 * s, 4.4 * s, 3), h[0]]);
  else if (k === 'red') { var p = []; for (var i = 0; i < 24; i++) { var a = i / 24 * Math.PI * 2, r = (i % 2 ? 8.6 : 10) * s; p.push([Math.cos(a) * r, Math.sin(a) * r]); } L.push([aviation_pg(p), h[1]], [aviation_c(-0.6 * s, -1 * s, 7 * s), h[0]]); }
  else L.push([aviation_rr(-10 * s, -8 * s, 20 * s, 16 * s, 4 * s), h[1]], [aviation_rr(-10 * s, -8 * s, 19 * s, 11 * s, 4 * s), h[0]]);
  return L; }
// a yoke, its hub on (0, 0), about 200 wide at s = 1; clip = the checklist somebody hung on it
function aviation_yoke(C, s, clip) { var P = function (a) { return a.map(function (q) { return [q[0] * s, q[1] * s]; }); }, L = [], horn = function (d, g) { return aviation_rp(P([[d * 8, -13 - g], [d * 46, -15 - g], [d * (66 - g), -24], [d * (68 - g), -58 - g], [d * (74), -72 - g], [d * (90 + g), -70 - g], [d * (97 + g), -54], [d * (92 + g), -8], [d * (76 + g * 0.6), 12 + g], [d * 40, 17 + g], [d * 8, 19 + g]]), 13 * s); };
  L.push([aviation_pg(P([[-15, 8], [15, 8], [19, 150], [-19, 150]])), C.yoke], [aviation_pg(P([[5, 8], [15, 8], [19, 150], [7, 150]])), C.yokeDk]);
  L.push([horn(-1, 2.6) + horn(1, 2.6), C.yokeDk], [horn(-1, 0) + horn(1, 0), C.yoke]);
  L.push([aviation_ln(P([[-10, -11], [-46, -13], [-60, -20]])) + aviation_ln(P([[10, -11], [46, -13], [60, -20]])), C.yokeHi, 2.4 * s]);
  // leather grips, the left one worn pale where the thumb goes, their stitching; the push-to-talk switch and the trim button
  [-1, 1].forEach(function (d) { L.push([aviation_rp(P([[d * 67, -20], [d * 68, -56], [d * 96, -54], [d * 92, -12]]), 5 * s), C.grip], [aviation_rp(P([[d * 82, -16], [d * 86, -55], [d * 96, -54], [d * 92, -12]]), 4 * s), C.gripDk]);
    if (d < 0 && !clip) L.push([aviation_wear(-74 * s, -46 * s, 11 * s, 19 * s, 8), C.gripHi]);
    L.push([aviation_ln(P([[d * 80, -52], [d * 77.6, -44]])) + aviation_ln(P([[d * 79.6, -42], [d * 77, -34]])) + aviation_ln(P([[d * 79, -32], [d * 76.4, -24]])), C.gripHi, 1.3 * s]); });
  L.push([aviation_rr(-88 * s, -70 * s, 10 * s, 7 * s, 3 * s), C.cap], [aviation_c(84 * s, -65 * s, 4 * s), C.levR]);
  L.push([aviation_rr(-31 * s, -19 * s, 62 * s, 40 * s, 11 * s), C.yokeDk], [aviation_rr(-28.5 * s, -17 * s, 57 * s, 34 * s, 9 * s), C.yoke]);
  L.push([aviation_c(0, 2 * s, 6 * s) + aviation_pg(P([[-6, -2], [-23, -4], [-19, 0], [-20, 1.4], [-15, 4], [-6, 5.4]])) + aviation_pg(P([[6, -2], [23, -4], [19, 0], [20, 1.4], [15, 4], [6, 5.4]])), C.gold], [aviation_c(0, 2 * s, 3.4 * s), C.yokeDk]);
  if (clip) { var R = function (x, y) { var a = 0.07; return [(x * Math.cos(a) - y * Math.sin(a)) * s, (x * Math.sin(a) + y * Math.cos(a)) * s]; }, Q = function (x, y, w, h) { return aviation_pg([R(x, y), R(x + w, y), R(x + w, y + h), R(x, y + h)]); }, o = '', o2 = '', tk = '';
    L.push([Q(-40, -58, 84, 130), C.boardSh], [Q(-42, -60, 82, 130), C.board], [Q(-36, -50, 71, 116), C.tapeSh], [aviation_pg([R(-37, -52), R(34, -52), R(34, 60), R(-37, 60)]), C.paper]);
    for (var i = 0; i < 9; i++) { var y = -36 + i * 9.6; o += Q(-21, y, [36, 44, 28, 40, 33, 46, 30, 42, 36][i], 2.2); o2 += aviation_pg([R(-31, y - 2.6), R(-25, y - 2.6), R(-25, y + 3.2), R(-31, y + 3.2)]); if (i < 5) tk += aviation_ln([R(-31, y), R(-28.4, y + 2.6), R(-23, y - 5)]); }
    // a mug stood on it once
    var ring = []; for (i = 2; i < 20; i++) ring.push(R(17 + Math.cos(i * 0.3) * 13, 22 + Math.sin(i * 0.3) * 12.4)); L.push([aviation_ln(ring), C.tapeSh, 2.2 * s]);
    L.push([o, C.wearDk], [o2, C.wearDk, 1 * s], [tk, C.pen, 1.9 * s], [Q(-18, -66, 34, 12), C.chromeDk], [Q(-18, -67, 34, 6), C.chrome], [aviation_c(R(-1, -61)[0], R(-1, -61)[1], 2.4 * s), C.boardSh]); }
  return L; }
// the plastic dinosaur on the glareshield, standing on (0, 0), about 62 tall at s = 1, with the tag it came with still round its neck
function aviation_dino(C, s) { var M = function (d) { var v = d.replace(/-?[\d.]+/g, function (q) { return n1(q * s); }); return v; }, L = [];
  L.push([M('M-22 -20C-32 -17 -40 -10 -50 -11C-42 -5 -32 -7 -24 -11Z'), C.dinoSh], [M('M-10 -12L-12 0H-4L-2 -12ZM8 -12L7 0H15L16 -13Z'), C.dinoSh]);
  L.push([M('M-24 -14C-24 -26 -12 -32 0 -30C10 -29 15 -36 17 -46C18 -56 24 -62 32 -61C40 -60 43 -55 41 -51C38 -48 32 -50 28 -48C25 -40 25 -24 20 -15C18 -11 16 -9 14 -9L15 0H7L5 -8H-9L-10 0H-18L-18 -9C-22 -10 -24 -12 -24 -14Z'), C.dino]);
  L.push([M('M-23 -12C-10 -8 6 -9 16 -16C22 -24 23 -38 26 -47L28 -48C25 -40 25 -24 20 -15C18 -11 16 -9 14 -9L15 0H7L5 -8H-9L-10 0H-18L-18 -9C-22 -10 -23 -11 -23 -12Z'), C.dinoSh]);
  L.push([M('M-14 -26L-8 -27L-7 -22L-13 -21ZM-3 -27L2 -27L2 -23L-3 -23ZM16 -40L20 -39L18 -34L15 -35Z'), C.dinoLt], [aviation_wear(-19 * s, -19 * s, 6 * s, 5 * s, 5), C.thrSh], [aviation_c(34 * s, -56 * s, 1.7 * s), C.ink], [M('M35 -51.6L40 -52.4'), C.ink, 1.2 * s]);
  L.push([M('M16 -31L23 -29.6'), C.levR, 1.5 * s], [M('M22 -30L30 -27L28 -17L20 -20Z'), C.paper], [M('M23.4 -24.4L27 -23.2M22.8 -21.8L25.4 -21'), C.pen, 1 * s]);
  return L; }

// ---------- a dial: bezel, face, ticks and numbers; the needles are drawn by the engine (or, still, by the scene) ----------
// angle of a value 0..1 on a dial running from a0 clockwise over sweep (radians, 0 = up)
var aviation_DIALS = {
  asi: {a0: 0.35, sw: 5.6, n: 20, big: 4, nums: ['', '40', '80', '120', '160', '200'], arcs: [[0.24, 0.66, 'gGreen'], [0.66, 0.86, 'gYel'], [0.855, 0.868, 'gRed', 1]], wh: [0.2, 0.44], w: ['KT', -0.3], v: 0.52},
  alt: {a0: 0, sw: Math.PI * 2, n: 50, big: 5, nums: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], v: 0},
  vsi: {a0: -Math.PI / 2, sw: Math.PI * 2, n: 40, big: 5, nums: ['0', '5', '10', '15', '20', '15', '10', '5'], v: 0.004},
  rpm: {a0: -2.3, sw: 4.6, n: 30, big: 5, nums: ['0', '5', '10', '15', '20', '25', '30'], arcs: [[0.6, 0.87, 'gGreen'], [0.895, 0.91, 'gRed', 1]], w: ['RPM', 0.66], v: 0.77},
  oil: {a0: -1.9, sw: 3.8, n: 8, big: 4, nums: ['', '', ''], arcs: [[0.3, 0.75, 'gGreen'], [0.87, 0.89, 'gRed', 1]], w: ['OIL', 0.5], v: 0.55},
  fuel: {a0: -1.15, sw: 2.3, n: 4, big: 2, nums: ['E', '', 'F'], arcs: [[0, 0.09, 'gRed']], w: ['FUEL', 0.42], v: 0.71},
  adi: {}, dg: {}, tc: {}, clk: {}, inop: {}
};
// n ticks round a dial from angle a0 (0 = up) over sw: a dashed arc at radius q, as wide as the ticks are long
function aviation_ticks(B, x, y, r, a0, sw, n, q, len, w, col) { var R = r * q, full = sw > 6.2, L = R * sw, g = L / n, tk = Math.max(0.7, r * w), p = function (a) { return PT(x + Math.sin(a) * R, y - Math.cos(a) * R); }, rr = n1(R) + ' ' + n1(R);
  B.push(['M' + p(a0) + 'A' + rr + ' 0 ' + (sw / 2 > Math.PI ? 1 : 0) + ' 1 ' + p(a0 + sw / 2) + 'A' + rr + ' 0 0 1 ' + p(a0 + sw * (full ? 0.9999 : 1)), col, {w: r * len, butt: 1, da: n1(tk) + ' ' + (Math.round((g - n1(tk)) * 1000) / 1000), n: Math.round(L * 100) / 100, off: n1(tk) / 2}]); }
// words round a card, each facing out, turned by a (0 = up)
function aviation_ring(x, y, a, q, h, t) { var o = aviation_tx(t, 0, 0, h), s = Math.sin(a), c = Math.cos(a); return o.replace(/(-?[\d.]+) (-?[\d.]+)/g, function (m, X, Y) { X = +X; Y = +Y - q; return PT(x + X * c - Y * s, y + X * s + Y * c); }); }
// the heading card, turned so that head (degrees) is at the top
function aviation_card(B, x, y, r, head, C) { var o = '', a0 = -head * Math.PI / 180; aviation_ticks(B, x, y, r, a0, Math.PI * 2, 36, 0.87, 0.07, 0.026, C.tick); aviation_ticks(B, x, y, r, a0, Math.PI * 2, 12, 0.84, 0.13, 0.04, C.tick);
  for (var k = 0; k < 12; k++) o += aviation_ring(x, y, a0 + k * Math.PI / 6, r * 0.62, r * (k % 3 ? 0.17 : 0.24), {0: 'N', 3: 'E', 6: 'S', 9: 'W'}[k] || String(k * 3)); B.push([o, C.num, Math.max(0.8, r * 0.034)]); }
function aviation_dial(B, x, y, r, kind, C) { var D = aviation_DIALS[kind], a, o;
  // a blank plate where an instrument used to be, with a strip of tape that says so
  if (kind === 'inop') { B.push([aviation_c(x + 1.4, y + 2.4, r), C.panelSh], [aviation_c(x, y, r), C.panelHi], [aviation_wear(x - r * 0.62, y + r * 0.5, r * 0.5, r * 0.3, 2), C.wear]); [0.6, 2.7, 4.8].forEach(function (q) { B.push([aviation_c(x + Math.cos(q) * r * 0.78, y + Math.sin(q) * r * 0.78, 2.4), C.screwDk]); });
    B.push([aviation_pg([[x - r * 1.12, y - r * 0.1], [x + r * 1.04, y - r * 0.42], [x + r * 1.12, y + r * 0.12], [x - r * 1.04, y + r * 0.42]]), C.tapeSh], [aviation_pg([[x - r * 1.12, y - r * 0.14], [x + r * 1.04, y - r * 0.46], [x + r * 1.11, y + r * 0.04], [x - r * 1.05, y + r * 0.34]]), C.tape], [aviation_ring(x, y, -0.15, r * 0.05, r * 0.32, 'INOP'), C.pen, 1.7]); return; }
  B.push([aviation_c(x + r * 0.05, y + r * 0.09, r * 1.16), C.shade], [aviation_c(x, y, r * 1.14), C.bezSh], [aviation_c(x - r * 0.02, y - r * 0.03, r * 1.11), C.bez], [aviation_c(x, y, r * 1.0), C.bezIn], [aviation_c(x, y, r * 0.965), C.face]);
  [0.785, 2.356, 3.927, 5.498].forEach(function (q) { B.push([aviation_c(x + Math.cos(q) * r * 1.055, y + Math.sin(q) * r * 1.055, Math.max(1, r * 0.035)), C.bezSh]); });
  if (kind === 'adi' || kind === 'dg') return;
  if (kind === 'tc') { o = ''; [-1, 1].forEach(function (d) { [0, 0.36].forEach(function (q) { o += aviation_ln([[x + d * Math.cos(q) * r * 0.74, y - r * 0.08 + Math.sin(q) * r * 0.74], [x + d * Math.cos(q) * r * 0.92, y - r * 0.08 + Math.sin(q) * r * 0.92]]); }); }); B.push([o, C.tick, r * 0.06], [aviation_tx('L', x - r * 0.62, y + r * 0.5, r * 0.17) + aviation_tx('R', x + r * 0.62, y + r * 0.5, r * 0.17), C.num, Math.max(0.8, r * 0.03)]);
    B.push([aviation_ln(aviation_arc(x, y - r * 0.5, r * 1.02, r * 1.02, 1.15, Math.PI - 1.15, 8)), C.bez, r * 0.2], [aviation_c(x + r * 0.01, y + r * 0.52, r * 0.085), C.face], [aviation_ln([[x - r * 0.12, y + r * 0.42], [x - r * 0.12, y + r * 0.61]]) + aviation_ln([[x + r * 0.13, y + r * 0.42], [x + r * 0.13, y + r * 0.61]]), C.face, 1]); return; }
  if (kind === 'clk') { aviation_ticks(B, x, y, r, 0, Math.PI * 2, 60, 0.88, 0.06, 0.02, C.tick); aviation_ticks(B, x, y, r, 0, Math.PI * 2, 12, 0.85, 0.13, 0.05, C.tick); B.push([aviation_tx('12', x, y - r * 0.56, r * 0.26) + aviation_tx('3', x + r * 0.58, y, r * 0.26) + aviation_tx('6', x, y + r * 0.58, r * 0.26) + aviation_tx('9', x - r * 0.58, y, r * 0.26), C.num, Math.max(0.9, r * 0.045)]); return; }
  (D.arcs || []).forEach(function (q) { B.push([aviation_ln(aviation_arc(x, y, r * 0.86, r * 0.86, D.a0 + D.sw * q[0] - Math.PI / 2, D.a0 + D.sw * q[1] - Math.PI / 2, q[3] ? 1 : 12)), C[q[2]], {w: r * (q[3] ? 0.2 : 0.075), butt: 1}]); });
  if (D.wh) B.push([aviation_ln(aviation_arc(x, y, r * 0.77, r * 0.77, D.a0 + D.sw * D.wh[0] - Math.PI / 2, D.a0 + D.sw * D.wh[1] - Math.PI / 2, 10)), C.tick, {w: r * 0.05, butt: 1}]);
  // the ticks: one arc each for the small and the large ones, dashed
  aviation_ticks(B, x, y, r, D.a0, D.sw, D.n, 0.86, 0.1, 0.018, C.tick); aviation_ticks(B, x, y, r, D.a0, D.sw, D.n / D.big, 0.82, 0.2, 0.04, C.tick);
  o = ''; D.nums.forEach(function (t, i) { if (t === '') return; a = D.a0 + D.sw * i * D.big / D.n; var q = kind === 'alt' ? 0.61 : 0.55; o += aviation_tx(t, x + Math.sin(a) * r * q, y - Math.cos(a) * r * q, r * (t.length > 2 ? 0.15 : 0.19)); }); if (D.w) o += aviation_tx(D.w[0], x, y + r * D.w[1], r * 0.14); B.push([o, C.num, Math.max(0.8, r * 0.032)]);
  if (kind === 'alt') B.push([aviation_rr(x + r * 0.15, y - r * 0.08, r * 0.31, r * 0.16, r * 0.03), C.bezIn], [aviation_tx('2992', x + r * 0.305, y, r * 0.075), C.num, Math.max(0.6, r * 0.02)]);
}
// a needle from the hub of a dial, pointing at angle a (0 = up)
function aviation_needle(x, y, a, len, w, tail) { var s = Math.sin(a), c = -Math.cos(a); return aviation_pg([[x + s * len, y + c * len], [x + c * w - s * w, y - s * w - c * w], [x - s * tail, y - c * tail], [x - c * w - s * w, y + s * w - c * w]]); }
// the turn coordinator's little aeroplane, seen from behind
function aviation_tcp(r) { return aviation_rp([[-r * 0.66, -r * 0.035], [-r * 0.1, -r * 0.05], [r * 0.1, -r * 0.05], [r * 0.66, -r * 0.035], [r * 0.66, r * 0.035], [r * 0.1, r * 0.07], [-r * 0.1, r * 0.07], [-r * 0.66, r * 0.035]], r * 0.03) + aviation_c(0, 0, r * 0.12) + aviation_r(-r * 0.025, -r * 0.27, r * 0.05, r * 0.2) + aviation_r(-r * 0.17, -r * 0.2, r * 0.34, r * 0.045); }
// ---------- where everything sits: we're in the left seat, so the middle of the cockpit is off to our right ----------
function aviation_geo(W, H) { var ph = H > W, cx, g, w;
  if (ph) { cx = W * 0.52; g = {ph: ph, S: 0.62, cx: cx, hz: H * 0.35, gs: H * 0.565, gsE: H * 0.585, vx: W * 0.42,
    C: [[W * 0.16, H * 0.098], [W * 0.86, H * 0.098], [W * 0.96, H * 0.66], [W * 0.04, H * 0.66]], Ls: [[-60, H * 0.085], [W * 0.075, H * 0.095], [-W * 0.055, H * 0.66], [-60, H * 0.66]], Rs: [[W + 60, H * 0.085], [W * 0.935, H * 0.095], [W * 1.05, H * 0.66], [W + 60, H * 0.66]],
    ovh: [W * 0.27, W * 0.2, H * 0.072], sun: [W * 0.69, H * 0.296, 19]};
    g.dials = [['asi', W * 0.17, H * 0.703, 41], ['adi', W * 0.475, H * 0.706, 48], ['alt', W * 0.78, H * 0.703, 41]];
    g.scr = [[W * 0.32 - 52, H * 0.786, 104, H * 0.09]]; g.ped = [W * 0.8, H * 0.782, W * 0.15, W * 0.185]; g.yokes = [[W * 0.32, H * 0.908, 0.92, 0]]; g.dino = [W * 0.8, 0.72]; g.mcp = [cx, W * 0.21, 26]; }
  else { w = Math.min(W, 1500); cx = W * 0.545; g = {ph: ph, S: 1, cx: cx, hz: H * 0.352, gs: H * 0.568, gsE: H * 0.605, vx: cx - w * 0.115,
    C: [[W * 0.31, H * 0.128], [W * 0.748, H * 0.128], [W * 0.808, H * 0.68], [W * 0.238, H * 0.68]], Ls: [[-60, H * 0.078], [W * 0.272, H * 0.112], [W * 0.192, H * 0.68], [-60, H * 0.68]], Rs: [[W + 60, H * 0.084], [W * 0.787, H * 0.112], [W * 0.855, H * 0.68], [W + 60, H * 0.68]],
    ovh: [W * 0.215, W * 0.17, H * 0.094], sun: [W * 0.655, H * 0.268, 31]};
    var lx = cx - w * 0.318, rx = cx + w * 0.318, d = 98, y1 = H * 0.712, y2 = H * 0.835;
    g.dials = [['asi', lx - d, y1, 41], ['adi', lx, y1, 45], ['alt', lx + d, y1, 41], ['tc', lx - d, y2, 38], ['dg', lx, y2, 41], ['vsi', lx + d, y2, 38], ['rpm', rx - 122, y1 + 2, 42], ['rpm', rx - 24, y1 + 4, 42], ['fuel', rx + 72, y1 + 6, 34], ['fuel', rx + 150, y1 + 10, 34], ['oil', rx - 130, y2 - 2, 27], ['inop', rx - 62, y2 + 2, 27], ['clk', rx + 116, y2 + 6, 36]];
    g.sub = [[lx - 158, H * 0.642, 316, H * 0.282], [rx - 178, H * 0.644, 372, H * 0.27], [cx - 200, H * 0.652, 400, H * 0.17]];
    g.scr = [[cx - 187, H * 0.668, 132, 104], [cx - 35, H * 0.668, 222, 104]]; g.ped = [cx, H * 0.832, 116, 176]; g.yokes = [[lx, H * 0.982, 1, 0], [rx + 6, H * 0.985, 0.94, 1]]; g.dino = [W * 0.915, 1]; g.mcp = [cx, 178, 34]; }
  // the glareshield's top edge at x
  g.gy = function (x) { var u = (x - cx) / (W / 2); return g.gs + (g.gsE - g.gs) * u * u; };
  return g; }

// ---------- the scene ----------
SCENES.aviation = function (W, H, dk, rnd) {
  var G = aviation_geo(W, H), ph = G.ph, S = G.S, C = aviation_C[dk ? 'D' : 'L'], far = Lay(0), mid = Lay(0), near = Lay(0), i, j, k, a, x, y, o, o2, o3, cx = G.cx, hz = G.hz, X = 'av' + (dk ? 'd' : 'l') + Math.round(W);
  var P = PT, u = ph ? 0.72 : 1;

  // ---- the sky (far): a plain sun or moon, a few stars, thin high cloud
  var F = [], sx = G.sun[0], sy = G.sun[1], sr = G.sun[2];
  if (dk) { o = ''; o2 = ''; for (k = 0; k < (ph ? 34 : 58); k++) { x = rnd() * W; y = 40 + rnd() * rnd() * (hz - 60); if (Math.hypot(x - sx, y - sy) < sr * 2.2) continue; if (rnd() < 0.72) o += aviation_d(x, y); else o2 += aviation_d(x, y); } F.push([o, C.star, 1.3], [o2, C.star, 2.1]); }
  F.push([aviation_c(sx, sy, sr), C.sunC]);
  if (dk) F.push([aviation_rp([[sx - sr * 0.62, sy - sr * 0.3], [sx - sr * 0.2, sy - sr * 0.52], [sx + sr * 0.05, sy - sr * 0.2], [sx - sr * 0.2, sy + sr * 0.12], [sx - sr * 0.55, sy + sr * 0.1]], sr * 0.18) + aviation_rp([[sx + sr * 0.12, sy + sr * 0.2], [sx + sr * 0.5, sy + sr * 0.05], [sx + sr * 0.56, sy + sr * 0.44], [sx + sr * 0.2, sy + sr * 0.56]], sr * 0.14) + aviation_c(sx - sr * 0.1, sy + sr * 0.66, sr * 0.1), '#D9C99F']);
  var cl = function (k0, x0, y0, s, f, c) { var q = aviation_cloud(k0, x0, y0, s, f); return [[q[0], c[0]], [q[1], c[1]], [q[2], c[2] || c[1]], [q[3], c[1]]]; }, put = function (L, q) { q.forEach(function (z) { if (z[0]) L.push(z); }); };
  (ph ? [[0.02, 0.176, 0.62, 1], [0.98, 0.225, 0.5, -1]] : [[0.3, 0.2, 1.1, 1], [0.86, 0.165, 0.8, -1], [0.02, 0.17, 0.9, 1]]).forEach(function (q) { F.push([aviation_cloud('E', W * q[0], H * q[1], q[2], q[3])[0], C.cirrus]); });
  aviation_paint(far, F);

  // ---- far below (mid): fields to the horizon, a river, the airfield, then the clouds and what they shade
  var M = [], vx = G.vx, yb = H * 0.6, Hh = yb - hz, K = 46 * (ph ? 0.72 : 1), Xo = -0.8, gx = ph ? vx - 6 : vx - 34;
  var pj = function (X0, Z) { return [vx + (X0 + Xo) * K / Z, hz + Hh / Z]; }, quad = function (xa, xb, za, zb, sh) { sh = sh || 0; return aviation_pg([pj(xa + (za - 1) * sh, za), pj(xb + (za - 1) * sh, za), pj(xb + (zb - 1) * sh, zb), pj(xa + (zb - 1) * sh, zb)]); };
  // a ridge of hills on the horizon, higher on one side
  o = []; for (k = 0; k <= 22; k++) { x = -40 + (W + 80) * k / 22; o.push([x, hz + 4 - (5 + 13 * Math.pow(Math.sin(k * 0.21 + 0.4), 2) + 6 * hash(k * 3.3)) * u]); } M.push([aviation_pg(o.concat([[W + 40, hz + 12], [-40, hz + 12]])), C.haze]);
  M.push([aviation_r(-40, hz + 5, W + 80, H * 0.7 - hz), C.land]);
  var Zs = [0.86, 1.06, 1.3, 1.6, 2, 2.5, 3.2, 4.2], hed = '', wd = ['', '', ''], lim = ph ? [-30, 200] : [W * 0.1, 330];
  for (j = 0; j < Zs.length - 1; j++) for (i = -10 - j * 2; i < 8; i++) { var w0 = i * 2.6 + (hash(j * 5) - 0.5) * 2, w1 = w0 + 2.6, sh = 1.4, pa = pj(w0, Zs[j]); if (pa[0] < lim[0] - 40 || pa[0] - gx > lim[1]) continue;
    M.push([quad(w0, w1, Zs[j], Zs[j + 1], sh), C.fields[Math.floor(hash(i * 7.3 + j * 3.1 + 40) * 7)]]); if (j < 6) { var A = pj(w0 + (Zs[j] - 1) * sh, Zs[j]), B1 = pj(w0 + (Zs[j + 1] - 1) * sh, Zs[j + 1]), D1 = pj(w1 + (Zs[j] - 1) * sh, Zs[j]); if (hash(i + j * 11) > 0.3) hed += 'M' + P(B1[0], B1[1]) + 'L' + P(A[0], A[1]); if (hash(i * 2 + j * 7) > 0.35) hed += 'M' + P(A[0], A[1]) + 'L' + P(D1[0], D1[1]);
      if (hash(i * 3 + j) > 0.55) { var t0 = pj(w0 + (Zs[j] - 1) * sh + hash(i + j * 9) * 1.6, Zs[j] + 0.05), tw = (1.2 + hash(i * 5 + j)) * K / Zs[j] * 0.55; wd[Math.min(2, j >> 1)] += aviation_rp([[t0[0], t0[1] - 1], [t0[0] + tw * 0.2, t0[1] - tw * 0.2], [t0[0] + tw * 0.55, t0[1] - tw * 0.14], [t0[0] + tw * 0.8, t0[1] - tw * 0.24], [t0[0] + tw, t0[1]]], tw * 0.08); } } }
  M.push([hed, C.hedge, 0.9 * u]);
  o = []; o2 = []; for (k = 0; k <= 20; k++) { var zz = 0.9 + k * 0.2, rx0 = -7.4 + k * 0.42 + Math.sin(k * 0.62) * 1.5, rw = 0.5 + 0.12 * Math.sin(k); o.push(pj(rx0 - rw, zz)); o2.unshift(pj(rx0 + rw, zz)); }
  M.push([aviation_pg(o.concat(o2)), C.river], [wd.join(''), C.wood]);
  M.push([aviation_r(-40, hz + 5, W + 80, 60 * u), 'url(#' + X + 'hz)']);
  // the airfield: mown grass, the runway with its paint, a taxiway, an apron with a control tower and hangars
  M.push([quad(-2.6, 5.6, 1.02, 4.3), C.grass]);
  M.push([quad(1.9, 2.4, 1.2, 3.5) + quad(0.6, 2.2, 1.24, 1.33) + quad(0.6, 2.2, 2.9, 3.3) + quad(2.2, 4.8, 1.58, 2.15), C.taxi]);
  M.push([quad(-1.12, 1.12, 1.06, 3.92), C.rwyEdge], [quad(-1, 1, 1.075, 3.84), C.rwy]);
  o = ''; for (k = 0; k < 8; k++) { var kx = -0.86 + k * 0.215 + (k > 3 ? 0.115 : 0); o += quad(kx, kx + 0.1, 1.1, 1.22); }
  for (k = 0; k < 9; k++) o += quad(-0.05, 0.05, 1.5 + k * 0.25 + k * k * 0.008, 1.6 + k * 0.25 + k * k * 0.012);
  [-0.72, -0.5, 0.36, 0.58].forEach(function (q) { o += quad(q, q + 0.14, 1.62, 1.74) + quad(q, q + 0.14, 1.98, 2.12); }); M.push([o, C.mark]);
  // 09, since the sun is coming up straight ahead
  (function () { var c = function (gx0, gy0, X1) { return pj(X1 + gx0 * 0.085, 1.27 + gy0 * 0.028); }, d = ''; [[[1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0]], [[4, 3.2], [3, 2.6], [1, 2.6], [0, 3.6], [0, 5], [1, 6], [3, 6], [4, 5], [4, 1], [3, 0], [0.6, 0]]].forEach(function (w, n) { d += aviation_ln(w.map(function (q) { return c(q[0], q[1], n ? 0.08 : -0.42); })); }); M.push([d, C.mark, 1.5 * u]); })();
  o = ''; o2 = ''; o3 = ''; var o4 = ''; [[3, 2.24, 1.1, 0.7], [4.3, 2.24, 1.1, 0.7]].forEach(function (q) { var p = pj(q[0], q[1]), s = K / q[1], w = q[2] * s, h = q[3] * s; o += aviation_r(p[0] - w / 2, p[1] - h * 0.6, w, h * 0.6); o3 += aviation_pg([[p[0] - w * 0.55, p[1] - h * 0.55]].concat(aviation_arc(p[0], p[1] - h * 0.55, w * 0.55, h * 0.45, Math.PI, Math.PI * 2, 10))); o4 += aviation_r(p[0] - w * 0.34, p[1] - h * 0.46, w * 0.68, h * 0.46); });
  M.push([o, C.bldg], [o3, C.roof], [o4, dk ? C.glass : C.bldgSh]);
  var T0 = pj(4.2, ph ? 1.86 : 1.68), ts = K / 1.86 * (ph ? 1.12 : 1.02), tb = function (x0, y0, w, h) { return aviation_r(T0[0] + x0 * ts, T0[1] - y0 * ts, w * ts, h * ts); };
  M.push([aviation_pg([[T0[0] + 0.1 * ts, T0[1]], [T0[0] + 0.46 * ts, T0[1]], [T0[0] - 0.7 * ts, T0[1] + 0.9 * ts], [T0[0] - 1.1 * ts, T0[1] + 0.9 * ts]]), C.shadow], [tb(-1.25, 0.56, 2.1, 0.56), C.bldg], [tb(-1.25, 0.56, 2.1, 0.09), C.bldgSh], [tb(-1.1, 0.36, 1.2, 0.14), C.glass], [tb(0.1, 1.9, 0.36, 1.9), C.twr], [tb(0.1, 1.9, 0.14, 1.9), C.bldgSh]);
  M.push([aviation_pg([[T0[0] - 0.12 * ts, T0[1] - 2.32 * ts], [T0[0] + 0.68 * ts, T0[1] - 2.32 * ts], [T0[0] + 0.54 * ts, T0[1] - 1.86 * ts], [T0[0] + 0.02 * ts, T0[1] - 1.86 * ts]]), C.glass], [tb(-0.17, 2.44, 0.9, 0.14) + tb(-0.02, 1.92, 0.6, 0.09), C.bldg], [tb(0.25, 2.9, 0.06, 0.5), C.bldgSh], [aviation_c(T0[0] + 0.28 * ts, T0[1] - 2.92 * ts, 1.6 * u), C.lampR]);
  // lamps: white along the edges, green at the near end, red at the far one, blue on the taxiway
  o = ''; o2 = ''; o4 = ''; for (k = 0; k < 13; k++) { var z = 1.08 + k * 0.17 + k * k * 0.0042; [-1.2, 1.2].forEach(function (q) { var p = pj(q, z); if (k < 5) o += aviation_d(p[0], p[1]); else o2 += aviation_d(p[0], p[1]); }); if (k < 12) { var pb = pj(2.5, 1.22 + k * 0.18); o4 += aviation_d(pb[0], pb[1]); } }
  M.push([o, C.lampW, (dk ? 3.6 : 2.6) * u], [o2, C.lampW, (dk ? 2.4 : 1.7) * u], [o4, C.blueL, 1.7 * u]); o2 = o3 = '';
  for (k = 0; k < 7; k++) { var pg = pj(-1 + k / 3, 1.055), pr = pj(-1 + k / 3, 3.95); o2 += aviation_d(pg[0], pg[1]); o3 += aviation_d(pr[0], pr[1]); }
  M.push([o2, C.lampG, 3 * u], [o3, C.lampR, 1.8 * u]);
  // the town at night: a main road and side streets of lamps between the river and the field, a few farms further off
  if (dk) { o = ''; o2 = ''; var lamp = function (X1, z, n) { var p = pj(X1, z); if (p[0] > lim[0] && p[0] - gx < lim[1]) { if (n) o2 += aviation_d(p[0], p[1]); else o += aviation_d(p[0], p[1]); } };
    for (k = 0; k < 30; k++) lamp(-3.3 - Math.sin(k * 0.13) * 1.4 - k * 0.1, 1 + k * 0.11, 0); for (i = 0; i < 5; i++) for (k = 0; k < 9 - i; k++) lamp(-4.2 - k * 0.62 - i * 0.3, 1.16 + i * 0.27 + k * 0.03, 0);
    for (k = 0; k < 46; k++) lamp(-4 - rnd() * 5.4, 1.1 + rnd() * 1.6, 1); for (k = 0; k < 16; k++) lamp(6.4 + rnd() * 5, 1.1 + rnd() * 2.4, 1); M.push([o, C.street, 2.1 * u], [o2, '#FFDFA0', 1.7 * u]); }
  // the clouds' shadows on the ground, on our side of them because the sun is ahead
  var shd = function (x0, y0, w, h) { return aviation_rp([[x0, y0], [x0 + w * 0.2, y0 - h * 0.5], [x0 + w * 0.46, y0 - h * 0.34], [x0 + w * 0.72, y0 - h * 0.6], [x0 + w, y0 - h * 0.1], [x0 + w * 0.8, y0 + h * 0.4], [x0 + w * 0.34, y0 + h * 0.5]], h * 0.3); };
  M.push([ph ? shd(-14, hz + 128, 86, 20) + shd(250, hz + 128, 90, 24) : shd(W * 0.245, hz + 128, 150, 26) + shd(W * 0.565, hz + 120, 130, 22), C.shadow]);
  // clouds from the far end of the sky to right under us: each one placed by hand
  (ph ? [['E', -40, hz + 6, 1.1, 1, 'F'], ['E', W + 60, hz + 14, 1, -1, 'F'], ['D', W * 0.47, hz + 8, 0.42, 1, 'F'], ['A', -46, hz + 52, 1.16, 1, 'M'], ['D', W * 0.23, hz + 30, 0.5, 1, 'M'], ['B', W + 84, hz + 44, 0.62, -1, 'M'], ['C', W + 90, hz + 188, 1.02, -1, 'N'], ['D', -14, hz + 104, 0.66, 1, 'M'], ['B', -120, hz + 214, 0.9, 1, 'N']]
    : [['E', -60, hz + 7, 1.7, 1, 'F'], ['E', W * 0.36, hz + 2, 1.3, 1, 'F'], ['E', W + 40, hz + 12, 2.1, -1, 'F'], ['D', W * 0.49, hz + 9, 0.6, 1, 'F'], ['D', W * 0.44, hz + 24, 0.44, -1, 'F'], ['A', -34, hz + 96, 2.05, 1, 'M'], ['B', W * 0.235, hz + 84, 0.68, 1, 'M'], ['A', W * 0.8, hz + 60, 0.98, -1, 'M'], ['C', W * 0.79, hz + 104, 0.94, -1, 'M'], ['B', W + 96, hz + 116, 1.12, -1, 'M'], ['C', -70, hz + 214, 1.32, 1, 'N'], ['B', W * 0.92, hz + 226, 1.32, -1, 'N'], ['C', W + 130, hz + 262, 1.2, -1, 'N']]).forEach(function (q) { put(M, cl(q[0], q[1], q[2], q[3], q[4], C['cl' + q[5]])); M.push(''); });
  aviation_paint(mid, M);
  mid.raw = '<defs>' + aviation_lg(X + 'hz', [[0, C.haze], [0.2, C.haze, 0.8], [1, C.haze, 0]]) + '</defs>' + mid.raw;
  // the biplane keeps us company in the still picture; the engine flies it otherwise
  var bp = ph ? [W * 0.4, H * 0.215, 1.0] : [W * 0.43, H * 0.248, 1.12];
  if (!ANIM) { var pl = aviation_plane(C); mid.raw += aviation_group([[aviation_pg(aviation_scarf(1)), C.scarf]].concat(pl, [[aviation_e(53.4, 0.5, 2.2, 21), dk ? 'rgba(220,214,190,0.22)' : 'rgba(255,250,232,0.55)'], [aviation_c(53, 0.5, 3), C.bodyHi]]), bp[0], bp[1], bp[2], -5); }

  // ---- the flight deck (near): the shell with its windows cut out
  var N = [], pane = [G.C, G.Ls, G.Rs], pr = ph ? 14 : 24, hole = pane.map(function (p) { return aviation_rp(p, pr); }).join(''), bw1 = 5 * u, bw2 = 12 * u, bw3 = 20 * u;
  var grown = function (d) { return pane.map(function (p) { return aviation_rp(aviation_grow(p, d), pr + d * 0.8); }).join(''); };
  // a folded chart left between the glass and the glareshield
  if (!ph) { var qx = W * 0.665, qy = G.gy(qx) + 8; N.push([aviation_pg([[qx, qy], [qx + 8, qy - 40], [qx + 38, qy - 34], [qx + 34, qy + 8]]), C.paper], [aviation_pg([[qx + 34, qy + 8], [qx + 38, qy - 34], [qx + 66, qy - 42], [qx + 70, qy + 6]]), C.tapeSh], [aviation_pg([[qx + 70, qy + 6], [qx + 66, qy - 42], [qx + 90, qy - 37], [qx + 98, qy + 8]]), C.paper], [aviation_ln([[qx + 14, qy - 28], [qx + 26, qy - 14], [qx + 30, qy - 2]]) + aviation_ln([[qx + 74, qy - 30], [qx + 84, qy - 20], [qx + 80, qy - 4]]), C.river, 2.6], [aviation_ln([[qx + 10, qy - 8], [qx + 35, qy - 20], [qx + 68, qy - 14], [qx + 90, qy - 26]]), C.levR, 1.5], [aviation_c(qx + 44, qy - 24, 4.4) + aviation_c(qx + 58, qy - 8, 3), C.fields[2]]); }
  N.push([aviation_r(-60, -60, W + 120, H * 0.74 + 60) + hole, C.shell, {eo: 1}]);
  // the pillars: lit on the side that faces the sun
  [-1, 1].forEach(function (d) { var A0 = d < 0 ? G.C[0] : G.C[1], A1 = d < 0 ? G.C[3] : G.C[2], B0 = d < 0 ? G.Ls[1] : G.Rs[1], B1 = d < 0 ? G.Ls[2] : G.Rs[2], m = function (f, v) { return [lerp(lerp(B0[0], A0[0], f), lerp(B1[0], A1[0], f), v), lerp(lerp(B0[1], A0[1], f), lerp(B1[1], A1[1], f), v)]; };
    N.push([aviation_pg([m(0.66, 0.02), m(1, 0), m(1, 1), m(0.66, 1)]), C.shellHi], [aviation_pg([m(0, 0), m(0.3, 0), m(0.3, 1), m(0, 1)]), C.shellSh]);
    N.push([aviation_ln([m(0.47, 0.05), m(0.47, 0.95)]), C.rivet, {w: 3.6 * u, da: '0 1', n: ph ? 7 : 9}]); });
  N.push([grown(bw3) + grown(bw2), C.shellSh, {eo: 1}], [grown(bw1) + hole, C.seal, {eo: 1}]);

  // the roof: seams, one grab handle worn shiny, and an air vent
  if (!ph) { var hx = W * 0.15, hy = 34, vx1 = W * 0.835; N.push([aviation_ln([[W * 0.262, -10], [W * 0.268, H * 0.07]]) + aviation_ln([[W * 0.79, -10], [W * 0.785, H * 0.075]]) + aviation_ln([[W * 0.935, -10], [W * 0.94, H * 0.06]]), C.shellSh, 2], [aviation_ln([[hx - 44, hy - 10], [hx - 36, hy + 6], [hx + 36, hy + 6], [hx + 44, hy - 10]]), C.shellDk, 10], [aviation_ln([[hx - 44, hy - 11], [hx - 36, hy + 4], [hx + 36, hy + 4], [hx + 44, hy - 11]]), C.shellHi, 5], [aviation_ln([[hx - 20, hy + 4], [hx + 17, hy + 4]]), C.wearDk, 5], [aviation_c(hx - 45, hy - 11, 7) + aviation_c(hx + 45, hy - 11, 7), C.shellSh], [aviation_c(hx - 45, hy - 11, 2.4) + aviation_c(hx + 45, hy - 11, 2.4), C.shellDk]);
    N.push([aviation_c(vx1, 28, 15), C.shellSh], [aviation_c(vx1, 28, 11), C.seal], [aviation_ln([[vx1 - 9, 24], [vx1 + 9, 24]]) + aviation_ln([[vx1 - 10, 30], [vx1 + 10, 30]]), C.shellDk, 2.6]); }
  // the overhead panel: bays of switches, knobs and little lights, seen from below; most of the lights are out
  var ov = G.ovh, oh = ov[2], ox = function (f, v) { return cx + f * lerp(ov[0], ov[1], v); }, oq = function (f0, f1, v0, v1, r) { return aviation_rp([[ox(f0, v0), oh * v0], [ox(f1, v0), oh * v0], [ox(f1, v1), oh * v1], [ox(f0, v1), oh * v1]], r); };
  N.push([aviation_rp([[ox(-1.1, 0), -20], [ox(1.1, 0), -20], [ox(1.08, 1), oh * 1.1], [ox(-1.08, 1), oh * 1.1]], 14 * u), C.shellDk], [aviation_rp([[ox(-1.06, 0), -20], [ox(1.06, 0), -20], [ox(1.04, 1), oh * 1.03], [ox(-1.04, 1), oh * 1.03]], 12 * u), C.ovh], [aviation_ln([[ox(-0.98, 1), oh * 1.0], [ox(0.98, 1), oh * 1.0]]), C.ovhHi, 2 * u]);
  var bays = ph ? [[-0.97, 0.1], [0.14, 0.97]] : [[-0.98, -0.42], [-0.39, 0.42], [0.45, 0.98]], ncol = ph ? [6, 5] : [6, 10, 6];
  bays.forEach(function (b) { N.push([oq(b[0], b[1], -0.2, 0.9, 5 * u), C.ovhIn]); });
  // paint gone round the two switches everybody uses
  N.push([aviation_wear(ox(lerp(bays[0][0], bays[0][1], 0.5), 0.26), oh * 0.26, 40 * u, 26 * u, 4) + (ph ? '' : aviation_wear(ox(0.3, 0.24), oh * 0.24, 34, 24, 9)), C.ovh]);
  o = ''; o2 = ''; o3 = ''; var oG = '', oY = '', oN = '', oT = '', oK = '', oKh = '', oGd = '', oGs = '';
  bays.forEach(function (b, n) { var cols = ncol[n], s = u * (ph ? 0.8 : 1);
    for (k = 0; k < cols; k++) { var f = lerp(b[0], b[1], (k + 0.7) / (cols + 0.4)), tx = ox(f, 0.2), ty = oh * 0.2, on = hash(k + n * 9) > 0.35 ? 1 : -1;
      if (n === 1 && !ph && (k === 4 || k === 5)) { if (k === 4) { var kx1 = ox(lerp(b[0], b[1], 5.2 / 10.4), 0.3); oK += aviation_c(kx1, oh * 0.36, 15); oKh += 'M' + P(kx1, oh * 0.36) + 'l' + P(-7, -9); } continue; }
      o += aviation_d(tx, ty); o3 += aviation_pg([[tx - 1.6 * s, ty], [tx + 1.6 * s, ty], [tx + 2.6 * s, ty + on * 9 * s], [tx - 2.6 * s, ty + on * 9 * s]]); o2 += aviation_d(tx, ty + on * 9 * s); if (hash(k * 3 + n) > 0.25) oT += aviation_r(tx - 4 * s, ty + 14.4 * s, 8 * s, 1.2 * s);
      if (!ph && ((n === 0 && k === 1) || (n === 2 && k === 4))) { oGd += aviation_rr(tx - 6, ty - 13, 12, 20, 3); oGs += aviation_r(tx - 6, ty + 2, 12, 3); }
      var fx = ox(f, 0.66), fy = oh * 0.64; if (n === 1 ? (k === 1 || k === 8) : k % 3 === 1) { oK += aviation_c(fx, fy, 6.8 * u); oKh += 'M' + P(fx, fy) + 'l' + P(Math.cos(k * 1.7 + n) * 5.4 * u, Math.sin(k * 1.7 + n) * 5.4 * u); }
      else { var li = aviation_rr(fx - 6 * u, fy - 4 * u, 12 * u, 7 * u, 1.4 * u); if (n === 1 ? k === 2 || k === 3 : n === 0 && k === 3) oG += li; else if (n === 2 && k === 2) oY += li; else oN += li; } } });
  var sk = u * (ph ? 0.8 : 1); N.push([o, C.ovhDk, 9.2 * sk], [oT, C.tag], [o3, C.swSh], [o2, C.sw, 5.4 * sk], [oGd, C.guard], [oGs, C.guardSh], [oK, C.ovh], [oKh, C.sw, 1.8 * u], [oN, C.ledOff], [oG, C.ledG], [oY, C.led]);
  if (!ph) { var tx1 = ox(0.72, 0.9); N.push([aviation_pg([[tx1 - 34, oh * 0.8], [tx1 + 26, oh * 0.76], [tx1 + 28, oh * 0.9], [tx1 - 33, oh * 0.93]]), C.tape], [aviation_ln([[tx1 - 27, oh * 0.865], [tx1 - 12, oh * 0.85], [tx1 - 8, oh * 0.87], [tx1 + 4, oh * 0.84], [tx1 + 18, oh * 0.84]]), C.pen, 1.4]); }

  // the left sun visor is down, the right one is folded away on its rail; the standby compass hangs in the middle
  if (!ph) { var v0 = G.C[0][0] + 26, v1 = v0 + 128, yv = H * 0.118; N.push([aviation_rp([[v0, yv], [v1, yv], [v1 + 5, yv + 40], [v0 - 7, yv + 43]], 8), C.visor], [aviation_ln([[v0 - 6, yv + 42], [v1 + 4, yv + 39]]), C.visorEd, 2], [aviation_rr(v0 - 8, yv - 4, v1 - v0 + 16, 8, 4), C.shellDk], [aviation_c(v0, yv, 5) + aviation_c(v1, yv, 5), C.seal]);
    var v2 = G.C[1][0] - 150; N.push([aviation_rr(v2, yv - 5, 128, 13, 5), C.visorEd], [aviation_rr(v2 - 6, yv - 5, 140, 7, 3.5), C.shellDk], [aviation_c(v2 + 6, yv - 1, 5) + aviation_c(v2 + 122, yv - 1, 5), C.seal]); }
  var cy0 = G.C[0][1], cw = 62 * u, chh = 34 * u, ccy = cy0 + 27 * u; N.push([aviation_r(cx - 7 * u, cy0 - 8 * u, 14 * u, 20 * u), C.seal], [aviation_rr(cx - cw / 2 - 5 * u, ccy - chh / 2 - 5 * u, cw + 10 * u, chh + 10 * u, 11 * u), C.glareDk], [aviation_rr(cx - cw / 2, ccy - chh / 2, cw, chh, 5 * u), C.face]);
  // a compass that floats in oil is read off its near side, so its numbers grow to the left
  if (!ANIM) { o = ''; o2 = ''; for (k = 6; k <= 12; k++) { var hd = k * 10, xx = cx - (hd - 92) * 1.05 * u; if (Math.abs(xx - cx) > cw / 2 - 4 * u) continue; o += 'M' + P(xx, ccy + chh * 0.4) + 'V' + n1(ccy + (hd % 30 ? chh * 0.24 : chh * 0.12)); if (hd % 30 === 0 && Math.abs(xx - cx) < cw / 2 - 7 * u) o2 += aviation_tx(hd === 90 ? 'E' : String(k), xx, ccy - chh * 0.12, 10 * u); } N.push([o, C.tick, 1.1 * u], [o2, C.num, 1.4 * u], [aviation_ln([[cx, ccy - chh / 2], [cx, ccy + chh / 2]]), C.needle, 1.4 * u]); }

  // the panel, then the glareshield over its top edge
  var edge = function (dy0, k0) { var p = []; for (var z = -1; z <= 15; z++) { var xx = W * z / 14; p.push([xx, G.gy(xx) + dy0 + (k0 || 0) * Math.pow((xx - cx) / cx, 2)]); } return p; };
  N.push([aviation_pg(edge(20 * u).concat([[W + 60, H + 60], [-60, H + 60]])), C.panel]);
  N.push([aviation_r(-60, H * 0.955, W + 120, H * 0.045 + 60), C.panelSh], [aviation_r(-60, H * 0.955 - 3 * u, W + 120, 3 * u), C.panelDk]);
  // an eyeball vent wherever the panel runs on past the dials, and one set of louvres
  if (!ph) { var vent = function (x0) { var y0 = H * 0.722; N.push([aviation_c(x0 + 2, y0 + 3, 30), C.panelSh], [aviation_c(x0, y0, 29), C.panelDk], [aviation_c(x0, y0, 25), C.sub], [aviation_c(x0 - 3, y0 + 2, 17), C.knob], [aviation_ln([[x0 - 18, y0 + 2], [x0 + 12, y0 + 2]]) + aviation_ln([[x0 - 15, y0 - 6], [x0 + 9, y0 - 6]]) + aviation_ln([[x0 - 15, y0 + 10], [x0 + 9, y0 + 10]]), C.panelDk, 2.6]); }; for (x = G.sub[0][0] - 44; x > -40; x -= 92) vent(x); for (x = G.sub[1][0] + G.sub[1][2] + 46; x < W + 40; x += 92) vent(x);
    o = ''; for (k = 0; k < 4; k++) o += aviation_rr(W * 0.355, H * 0.852 + k * 10, 46 + (k % 2) * 3, 4, 2); N.push([o, C.panelDk]); }
  o = ''; o2 = ''; o3 = ''; var o5 = ''; (G.sub || []).forEach(function (q, n) { o += aviation_rr(q[0] - 2, q[1] + 2, q[2] + 4, q[3] + 2, 12); o2 += aviation_rr(q[0], q[1], q[2], q[3], 10); [[9, 9], [q[2] - 9, 9], [9, q[3] - 9], [q[2] - 9, q[3] - 9]].forEach(function (z, m) { var x0 = q[0] + z[0], y0 = q[1] + z[1], an = hash(n * 4 + m) * 3; o3 += aviation_c(x0, y0, 3.2); if (n !== 2 || m !== 3) o5 += 'M' + P(x0 - Math.cos(an) * 2.2, y0 - Math.sin(an) * 2.2) + 'L' + P(x0 + Math.cos(an) * 2.2, y0 + Math.sin(an) * 2.2); }); });
  N.push([o, C.panelSh], [o2, C.sub]);
  if (!ph) N.push([aviation_wear(G.sub[0][0] + 312, H * 0.905, 22, 34, 6) + aviation_wear(G.sub[1][0] + 5, H * 0.835, 13, 40, 13), C.wearDk]);
  N.push([o3, C.screw], [o5, C.screwDk, 1]);
  // by night one lamp strip under the glareshield washes the top of the panel
  if (dk) N.push('<defs>' + aviation_lg(X + 'fl', [[0, '#FFA53C', 0.42], [0.35, '#FFA53C', 0.17], [1, '#FFA53C', 0]]) + '</defs>', [aviation_pg(edge(40 * u, 4).concat([[W + 60, H * 0.8], [-60, H * 0.8]])), 'url(#' + X + 'fl)']);
  // glareshield: a padded black cowl, matt, with a stitched seam and a shadow under it
  N.push([aviation_pg(edge(30 * u, 2).concat(edge(66 * u, 4).reverse())), C.shade]);
  N.push([aviation_pg(edge(0).concat(edge(52 * u, 4).reverse())), C.glare], [aviation_pg(edge(40 * u, 4).concat(edge(52 * u, 4).reverse())), C.glareDk]);
  o = []; o2 = []; for (k = 0; k <= 10; k++) { x = lerp(ph ? W * 0.3 : W * 0.4, ph ? W * 1.02 : W * 0.9, k / 10); o.push([x, G.gy(x)]); o2.unshift([x, G.gy(x) + (1 + 5.4 * Math.sin(k / 10 * Math.PI)) * u]); } N.push([aviation_pg(o.concat(o2)), C.glareHi]);
  N.push([aviation_ln(edge(14 * u, 1)), C.stitch, {w: 1.3 * u, da: '1 1', n: 240}]);
  // the autopilot panel set into it: the tower's frequency, heading, height, speed
  var mx = G.mcp[0], mw = G.mcp[1], mh = G.mcp[2], my = G.gs + (ph ? 7 : 11);
  N.push([aviation_rr(mx - mw - 3 * u, my - 2 * u, mw * 2 + 6 * u, mh + 6 * u, 8 * u), C.glareDk], [aviation_rr(mx - mw, my, mw * 2, mh, 6 * u), C.mcp], [aviation_r(mx - mw + 5 * u, my + mh - 3 * u, mw * 2 - 10 * u, 2 * u), C.mcpDk]);
  var tx4 = ph ? ['092', '3500', '104'] : ['118.3', '092', '3500', '104'], nc = tx4.length; o = ''; o2 = ''; o3 = ''; o4 = ''; oG = ''; oN = ''; var oW = '';
  tx4.forEach(function (s, n) { var bx = mx - mw + mw * 2 * (n + 0.36) / nc, w = mw * 2 / nc * 0.52, hh = mh * 0.5; o += aviation_rr(bx - w / 2, my + mh * 0.2, w, hh, 2.4 * u); o2 += aviation_tx(s, bx, my + mh * 0.2 + hh / 2, hh * (s.length > 4 ? 0.52 : 0.58)); var kx = bx + w / 2 + mw * 2 / nc * 0.24; if (n === nc - 3) oW += aviation_wear(kx, my + mh * 0.5, mh * 0.76, mh * 0.7, 7); o3 += aviation_c(kx, my + mh * 0.46, mh * 0.23); o4 += 'M' + P(kx, my + mh * 0.46) + 'l' + P(Math.cos(n * 2 + 4) * mh * 0.18, Math.sin(n * 2 + 4) * mh * 0.18); var lt = aviation_rr(bx - w * 0.3, my + mh * 0.77, w * 0.6, mh * 0.1, 1 * u); if (n === nc - 3 || n === nc - 2) oG += lt; else oN += lt; });
  N.push([o, C.lcd], [o2, C.lcdTx, 1.5 * u], [oW, C.wear], [o3, C.knob], [o4, C.sw, 1.6 * u], [oG, C.ledG], [oN, C.mcpDk]);
  // the dinosaur's blob of putty; the dinosaur itself nods
  var dx = G.dino[0], ds = G.dino[1], dyy = G.gy(dx) + 2; N.push([aviation_rp([[dx - 25 * ds, dyy + 3], [dx - 20 * ds, dyy - 4 * ds], [dx + 14 * ds, dyy - 3.4 * ds], [dx + 21 * ds, dyy + 3]], 3 * ds), C.tapeSh]);
  if (!ANIM) N.push(aviation_group(aviation_dino(C, ds), dx, dyy - 1.5 * ds, 1, 0));

  G.dials.forEach(function (d) { aviation_dial(N, d[1], d[2], d[3], d[0], C); });
  // the two screens: engines on the left, the map on the right; still figures here, live ones in the engine
  G.scr.forEach(function (q, n) { N.push([aviation_rr(q[0] - 6 * u, q[1] - 6 * u, q[2] + 12 * u, q[3] + 14 * u, 6 * u), C.panelDk], [aviation_rr(q[0] - 6 * u, q[1] - 7 * u, q[2] + 12 * u, q[3] + 13 * u, 6 * u), C.scrFr], [aviation_rr(q[0], q[1], q[2], q[3], 3 * u), C.scr]); o = ''; for (k = 0; k < (n ? 8 : 5); k++) o += aviation_rr(q[0] + q[2] * (0.06 + k * (n ? 0.118 : 0.18)), q[1] + q[3] + 1.6 * u, q[2] * 0.06, 2.6 * u, 1 * u); N.push([o, C.scrLn]); });
  if (!ph) { // a row of warning lights under the screens, all out but one
    o = ''; o2 = ''; for (k = 0; k < 8; k++) { var wl = aviation_rr(cx - 182 + k * 46.4, H * 0.81, 38, 8, 2); if (k === 2) o2 += wl; else o += wl; } N.push([o, C.panelDk], [o2, C.ledG]); }

  // the pedestal between the seats: throttles, propellers, mixtures, in that order
  var pd = G.ped, px = pd[0], pw = function (yy) { return lerp(pd[2], pd[3], (yy - pd[1]) / (H + 20 - pd[1])); }, tz = function (y0, y1, m, r) { return aviation_rp([[px - pw(y0) + m, y0], [px + pw(y0) - m, y0], [px + pw(y1) - m, y1], [px - pw(y1) + m, y1]], r); };
  N.push([tz(pd[1], H + 60, -5, 12), C.pedDk], [tz(pd[1], H + 60, 0, 12), C.ped], [tz(pd[1] + 13 * u, H + 60, 12 * u, 8), C.pedDk]);
  var lv = ph ? [['thr', -0.4], ['thr', 0.4]] : [['thr', -0.78], ['thr', -0.47], ['blue', -0.13], ['blue', 0.15], ['red', 0.5], ['red', 0.78]], q0 = pd[1] + 20 * u, q1 = H * (ph ? 0.93 : 0.975);
  // bare metal along the throttle slots, where the knuckles go
  N.push([ph ? aviation_wear(px - 0.4 * pw(q1), lerp(q0, q1, 0.56), 26, 62, 5) + aviation_wear(px + 0.4 * pw(q1), lerp(q0, q1, 0.44), 24, 46, 11) : aviation_wear(px - 0.8 * pw(q1 - 60), lerp(q0, q1, 0.56), 40, 74, 5) + aviation_wear(px - 0.46 * pw(q1 - 60), lerp(q0, q1, 0.44), 36, 58, 11) + aviation_wear(px + 0.14 * pw(q0), q0 + 26, 24, 22, 3), C.wearDk]);
  o = ''; o2 = ''; lv.forEach(function (l) { var a0 = px + l[1] * pw(q0), a1 = px + l[1] * pw(q1) * 1.02; o += aviation_rp([[a0 - 4 * u, q0], [a0 + 4 * u, q0], [a1 + 5 * u, q1], [a1 - 5 * u, q1]], 3 * u); }); N.push([o, C.slot]);
  (ph ? [-0.94, 0, 0.94] : [-0.96, -0.3, 0.33, 0.96]).forEach(function (f, n) { for (k = 0; k < 6; k++) { var yy = lerp(q0, q1, (k + 0.5) / 6), xx = px + f * (pw(yy) - 14 * u); o2 += aviation_r(xx - (k % 2 ? 3 : 5) * u, yy, (k % 2 ? 6 : 10) * u, 1.4 * u); } }); N.push([o2, C.tag]);
  var levs = lv.map(function (l, n) { var f = l[0] === 'thr' ? (n ? 0.49 : 0.52) : l[0] === 'red' ? 0.3 : 0.24, yy = lerp(q0, q1, f); return {k: l[0], x: px + l[1] * pw(yy), y: yy, bx: px + l[1] * pw(lerp(q0, q1, f + 0.22)), by: lerp(q0, q1, f + 0.22) + 8 * u, tx: px + l[1] * pw(q0 + 6 * u), ty: q0 + 4 * u}; });
  if (!ANIM) levs.forEach(function (l) { N.push(aviation_group(aviation_lever(C, l.k, l.bx - l.x, l.by - l.y, u * (ph ? 1.12 : 1.02)), l.x, l.y, 1, 0)); });
  if (!ANIM) {
    // the still picture's needles, horizon ball, heading card, clock and screens
    G.dials.forEach(function (d) { var D = aviation_DIALS[d[0]], X0 = d[1], Y0 = d[2], r = d[3]; if (d[0] === 'inop') return;
      if (d[0] === 'adi') { var hY = r * 0.1; N.push([aviation_c(X0, Y0, r * 0.93), C.adSky], [aviation_pg(aviation_arc(X0, Y0, r * 0.93, r * 0.93, Math.asin(hY / (r * 0.93)), Math.PI - Math.asin(hY / (r * 0.93)), 22)), C.adGnd]);
        o = aviation_ln([[X0 - r * 0.91, Y0 + hY], [X0 + r * 0.91, Y0 + hY]]); for (k = 1; k < 4; k++) [-1, 1].forEach(function (q) { var yy = Y0 + hY + q * k * r * 0.17, w = r * (k % 2 ? 0.14 : 0.28); if (Math.abs(yy - Y0) < r * 0.66) o += aviation_ln([[X0 - w, yy], [X0 + w, yy]]); });
        N.push([o, C.adLn, Math.max(1, r * 0.03)]); }
      else if (d[0] === 'dg') aviation_card(N, X0, Y0, r, 92, C);
      else if (d[0] === 'tc') N.push(aviation_group([[aviation_tcp(r), C.needleB]], X0, Y0 - r * 0.08, 1, 0));
      else if (d[0] === 'clk') { var hr = dk ? [9, 24] : [6, 52]; N.push([aviation_needle(X0, Y0, (hr[0] + hr[1] / 60) * Math.PI / 6, r * 0.46, r * 0.07, r * 0.1) + aviation_needle(X0, Y0, hr[1] * Math.PI / 30, r * 0.72, r * 0.05, r * 0.12), C.needleB], [aviation_needle(X0, Y0, 3.9, r * 0.78, r * 0.02, r * 0.2), C.needle], [aviation_c(X0, Y0, r * 0.08), C.hub]); }
      else { a = d[0] === 'alt' ? Math.PI : D.a0 + D.sw * D.v; if (d[0] === 'alt') N.push([aviation_needle(X0, Y0, Math.PI * 0.7, r * 0.46, r * 0.06, r * 0.1), C.needleB]); N.push([aviation_needle(X0, Y0, a, r * 0.78, r * 0.05, r * 0.2), C.needle], [aviation_c(X0, Y0, r * 0.13), C.hub]); } });
  }
  // what the screens show: fixed scales always, their moving figures only in the still picture
  G.scr.forEach(function (q, n) { var x0 = q[0], y0 = q[1], w = q[2], h = q[3], map = n || ph;
    if (map) { var ax = x0 + w * 0.5, ay = y0 + h * 0.8; o = ''; [0.62, 0.36].forEach(function (f) { o += aviation_ln(aviation_arc(ax, ay, h * f, h * f, -Math.PI * 0.86, -Math.PI * 0.14, 14)); }); N.push([o, C.scrLn, 1.2 * u]);
      if (!ANIM) N.push([aviation_rp([[x0 + w * 0.02, y0 + h * 0.5], [x0 + w * 0.16, y0 + h * 0.4], [x0 + w * 0.26, y0 + h * 0.58], [x0 + w * 0.18, y0 + h * 0.84], [x0 + w * 0.02, y0 + h * 0.9]], 6), C.land2], [aviation_rp([[x0 + w * 0.72, y0 + h * 0.06], [x0 + w * 0.92, y0 + h * 0.05], [x0 + w * 0.97, y0 + h * 0.3], [x0 + w * 0.8, y0 + h * 0.36]], 6), C.land2], [aviation_ln([[ax, ay], [ax, y0 + h * 0.5], [ax + w * 0.13, y0 + h * 0.3], [ax + w * 0.1, y0 + h * 0.07]]), C.mag, 2 * u], [aviation_c(ax, y0 + h * 0.5, 2.8 * u) + aviation_c(ax + w * 0.13, y0 + h * 0.3, 2.8 * u), C.white]);
      N.push([ANIM ? '' : aviation_tx('092', x0 + 15 * u, y0 + h * 0.12, 7 * u), C.green, 1.1 * u], [aviation_pg([[ax, ay - 8 * u], [ax + 5.6 * u, ay + 6 * u], [ax, ay + 3 * u], [ax - 5.6 * u, ay + 6 * u]]), C.white]); }
    else { [0.27, 0.73].forEach(function (f, m) { var ax = x0 + w * f, ay = y0 + h * 0.34, r = h * 0.22; N.push([aviation_ln(aviation_arc(ax, ay, r, r, -Math.PI * 1.15, Math.PI * 0.15, 18)), C.scrLn, 4.4 * u], [aviation_ln(aviation_arc(ax, ay, r, r, Math.PI * 0.03, Math.PI * 0.15, 4)), C.gRed, 4.4 * u]);
        if (!ANIM) { var ag = -Math.PI * 1.15 + Math.PI * 1.3 * 0.68; N.push([aviation_ln(aviation_arc(ax, ay, r, r, -Math.PI * 1.15, ag, 14)), C.green, 4.4 * u], [aviation_ln([[ax, ay], [ax + Math.cos(ag) * r * 0.86, ay + Math.sin(ag) * r * 0.86]]), C.white, 2 * u], [aviation_tx(m ? '74' : '75', ax, ay + r * 0.76, 9 * u), C.green, 1.4 * u]); } });
      o = ''; for (k = 0; k < 6; k++) o += aviation_r(x0 + w * (0.1 + k * 0.145), y0 + h * 0.68, w * 0.055, h * 0.22); N.push([o, C.scrLn]);
      if (!ANIM) [0.7, 0.72, 0.5, 0.56, 0.84, 0.4].forEach(function (b, k) { N.push([aviation_r(x0 + w * (0.1 + k * 0.145), y0 + h * (0.68 + 0.22 * (1 - b)), w * 0.055, h * 0.22 * b), k === 4 ? C.amber : C.green]); }); } });
  G.dials.forEach(function (d) { N.push.apply(N, aviation_dialTop(C, d)); });
  if (!ANIM) G.yokes.forEach(function (q) { N.push(aviation_group(aviation_yoke(C, q[2], q[3]), q[0], q[1], 1, 0)); });
  aviation_paint(near, N);
  if (ANIM) { ANIM.ph = ph; ANIM.S = S; ANIM.u = u; ANIM.cx = cx; ANIM.hz = hz; ANIM.sun = G.sun; ANIM.bp = bp; ANIM.dials = G.dials; ANIM.scr = G.scr; ANIM.levs = levs; ANIM.yokes = G.yokes; ANIM.dino = [dx, dyy - 1.5 * ds, ds]; ANIM.card = [cx, ccy, cw, chh];
    ANIM.gnd = {vx: vx, Hh: Hh, K: K, Xo: Xo}; ANIM.beacon = [T0[0] + 0.28 * ts, T0[1] - 2.92 * ts]; ANIM.gs = G.gs; ANIM.gsE = G.gsE;
    ANIM.warn = ph ? [] : [cx - 182 + 5 * 46.4, H * 0.81, 38, 8]; }
  return {sky: C.sky, far: far, mid: mid, near: near};
};
// what sits still on top of a dial's moving parts
function aviation_dialTop(C, d) { var x = d[1], y = d[2], r = d[3], L = [], k, o = '';
  if (d[0] === 'adi') { for (k = -3; k <= 3; k++) { var a = k * Math.PI / 6; o += 'M' + PT(x + Math.sin(a) * r * 0.92, y - Math.cos(a) * r * 0.92) + 'L' + PT(x + Math.sin(a) * r * (k ? 0.82 : 0.76), y - Math.cos(a) * r * (k ? 0.82 : 0.76)); }
    var bar = aviation_ln([[x - r * 0.56, y], [x - r * 0.24, y], [x - r * 0.12, y + r * 0.12], [x, y], [x + r * 0.12, y + r * 0.12], [x + r * 0.24, y], [x + r * 0.56, y]]); L.push([o, C.adLn, Math.max(1, r * 0.034)], [aviation_pg([[x, y - r * 0.72], [x - r * 0.07, y - r * 0.58], [x + r * 0.07, y - r * 0.58]]), C.ac], [bar, C.ink, r * 0.13], [bar, C.ac, r * 0.075]); }
  if (d[0] === 'dg') L.push([aviation_rp([[x, y - r * 0.4], [x + r * 0.05, y - r * 0.14], [x + r * 0.32, y + r * 0.02], [x + r * 0.32, y + r * 0.09], [x + r * 0.05, y + r * 0.05], [x + r * 0.04, y + r * 0.22], [x + r * 0.13, y + r * 0.3], [x - r * 0.13, y + r * 0.3], [x - r * 0.04, y + r * 0.22], [x - r * 0.05, y + r * 0.05], [x - r * 0.32, y + r * 0.09], [x - r * 0.32, y + r * 0.02], [x - r * 0.05, y - r * 0.14]], r * 0.03), C.ac], [aviation_pg([[x, y - r * 0.8], [x - r * 0.08, y - r * 0.98], [x + r * 0.08, y - r * 0.98]]), C.needle]);
  return L; }
