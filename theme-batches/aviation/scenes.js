// -- batch aviation
// ---------- drawing helpers (every shape winds the same way, so shapes in one fill add up instead of cutting holes) ----------
function aviation_area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }
function aviation_pg(p) { return poly(aviation_area(p) < 0 ? p.slice().reverse() : p); }
function aviation_e(x, y, rx, ry) { if (rx <= 0 || ry <= 0) return ''; rx = Math.round(rx * 10) / 10; ry = Math.round(ry * 10) / 10; return 'M' + PT(x - rx, y) + 'a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(2 * rx) + ' 0a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(-2 * rx) + ' 0Z'; }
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
// a list of [path, color, stroke width] in drawing order, painted into a layer; {o: 1} as the third item fills even-odd (for rings and holes)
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
// a word centered on (x, y), h tall, as one path to stroke
function aviation_tx(s, x, y, h) { var u = h / 6, w = s.length * 5.4 * u - 1.4 * u, cx = x - w / 2, o = '';
  String(s).split('').forEach(function (ch) { var X = cx, Y = y - h / 2, px = 0, py = 0; o += (aviation_F[ch] || '').replace(/([MLHVZ])([^MLHVZ]*)/g, function (m, c, a) { if (c === 'Z') return 'Z'; var v = a.trim().split(/[ ,]+/).map(Number); if (c === 'H') px = v[0]; else if (c === 'V') py = v[0]; else { px = v[0]; py = v[1]; } return (c === 'M' ? 'M' : 'L') + PT(X + px * u, Y + py * u); }); cx += 5.4 * u; });
  return o; }


// ---------- the colors: clear sky blue, a light gray flight deck, white, one orange ----------
var aviation_C = {
  L: {sky: 'linear-gradient(180deg,#45A0E8 0%,#6CB6EE 12%,#9FD0F3 23%,#CFE7F4 32%,#F3EFD6 36%,#F3EFD6 100%)', haze: '#E6EFDC', clS: '#C6DEEE', wood: '#74B376', grass: '#ABDA82', shadow: 'rgba(30,84,78,0.17)', bldg: '#FFFFFF', bldgSh: '#BCCBD0', twr: '#F4F7F6', glass: '#2F6F92', rwy: '#667885', rwyEdge: '#FFFFFF', mark: '#FFFFFF', taxi: '#A3B4B4', lampW: '#FFFFFF', lampG: '#39B27A', lampR: '#F0563F', blueL: '#2F7FD0', street: '#FFD98C', stitch: '#7F9BA0', warm: '#FFE3A6', subHi: '#F4F9F5', bezHi: '#FFFFFF', pedHi: '#BACBC2', sunC: '#FFE9A3', star: '#FFFFFF',
    clA: ['#FFFFFF', '#CFE4F3'], clB: ['#E3F0F9', '#A9CCE6'], clF: ['#FFFFFF', '#E4F0F7'],
    sea: ['#C9E7F8', '#6DB9EA', '#4FA5DF'], land: '#94CC7A', fields: ['#97CE7D', '#A1D283', '#AED78A', '#C0DA8A', '#92CB7A', '#B7D788', '#A7D486'], hedge: '#88C179', beach: '#F6F3DF', town: '#FFFFFF', roof: '#FF7F3A', river: '#66B6E4',
    shell: '#E3EBE5', shellHi: '#F6F9F3', shellSh: '#BECDC4', shellDk: '#7F958B', seal: '#25404A', rivet: '#93A89E',
    ovh: '#97ACA2', ovhHi: '#B9C9BF', ovhIn: '#3A5860', ovhDk: '#1A3038', sw: '#FFFFFF', swSh: '#B4C4D4', knob: '#1B323B', led: '#FFA24A', ledG: '#57C98E', ledOff: '#4D6970', tag: '#D3E0D9', guard: '#FF7F3A', guardSh: '#D45F20',
    glare: '#50707A', glareHi: '#7392A0', glareDk: '#2F4A54', mcp: '#D5E1DA', mcpDk: '#94A99F', lcd: '#132B33', lcdTx: '#FFC062',
    panel: '#CBD9D0', panelSh: '#A9BDB3', panelDk: '#839A90', sub: '#E1EBE4', screw: '#A3B6AC', screwDk: '#6F877D',
    bez: '#F4F6F0', bezSh: '#A3B6AC', bezIn: '#5F766D', face: '#1D3B48', tick: '#FFFFFF', num: '#FFFFFF', needle: '#FF8A3D', needleB: '#FFFFFF', hub: '#C9D8D2', gGreen: '#57C98E', gYel: '#FFC94D', gRed: '#F0563F', adSky: '#57B2F0', adGnd: '#B06F42', adLn: '#FFFFFF', ac: '#FF9A3D',
    scr: '#1A3540', scrFr: '#3A5860', scrLn: '#426570', green: '#6BDDA2', mag: '#FF86C8', white: '#FFFFFF', amber: '#FFB45E', land2: '#2F6A62',
    ped: '#A9BCB3', pedDk: '#839A90', slot: '#2B474F', chrome: '#F4F7FA', chromeDk: '#98ABA5', thr: '#FFFFFF', thrSh: '#C5D1DC', thrTop: '#FF8A3D', levR: '#F0563F', levB: '#3F9BE0',
    yoke: '#2E4853', yokeHi: '#66838C', yokeDk: '#1C3139', grip: '#A8673A', gripHi: '#CE9160', gripDk: '#7E4A26', cap: '#FF8A3D', gold: '#F2BC48', ink: '#1B323B', shade: 'rgba(24,54,56,0.17)',
    body: '#FF8A3D', bodyHi: '#FFB27A', bodySh: '#E06A20', wing: '#FFFFFF', wingSh: '#CBDCEA', stripe: '#3F86C6', strut: '#7A5236', cowl: '#3F86C6', cowlHi: '#7FB5E2', skin: '#F2C7A0', cap2: '#7A5236', lens: '#CFE9F8', disc: 'rgba(255,255,255,0.5)'},
  D: {sky: 'linear-gradient(180deg,#0A1838 0%,#122858 17%,#234680 31%,#32599A 36%,#32599A 100%)', haze: '#35588E', clS: '#294A7C', wood: '#152E50', grass: '#1F4468', shadow: 'rgba(4,12,28,0.4)', bldg: '#5C78A6', bldgSh: '#344E7C', twr: '#6C88B4', glass: '#FFD98C', rwy: '#101D36', rwyEdge: '#C3D0E8', mark: '#C3D0E8', taxi: '#1B2C4E', lampW: '#FFF3CE', lampG: '#6FE0A4', lampR: '#FF7458', blueL: '#5AA4F0', street: '#FFC66A', stitch: '#33507F', warm: '#A9C1EA', subHi: '#34528A', bezHi: '#FFE3A6', pedHi: '#3F609A', sunC: '#FFF1C6', star: '#EAF1FF',
    clA: ['#6086C2', '#2D4F86'], clB: ['#456CA8', '#264678'], clF: ['#54799F', '#33588F'],
    sea: ['#2C5190', '#1A3768', '#142C56'], land: '#1A3558', fields: ['#1C3A5E', '#204066', '#264A6E', '#2C5074', '#193556', '#284C6C', '#214468'], hedge: '#1A3558', beach: '#4B70A2', town: '#FFD98C', roof: '#8A4A34', river: '#3A68A6',
    shell: '#1D3258', shellHi: '#2B4570', shellSh: '#152748', shellDk: '#0E1C38', seal: '#070F22', rivet: '#3B5684',
    ovh: '#24406C', ovhHi: '#3E5F92', ovhIn: '#0E1C39', ovhDk: '#070F22', sw: '#D3DEF0', swSh: '#7B90B4', knob: '#0A1530', led: '#FFB45E', ledG: '#57C98E', ledOff: '#2B4672', tag: '#8FA9D0', guard: '#E0703A', guardSh: '#A94D22',
    glare: '#101F3E', glareHi: '#223A66', glareDk: '#0A152C', mcp: '#24406C', mcpDk: '#142748', lcd: '#060D1E', lcdTx: '#9BE0FF',
    panel: '#1A2F54', panelSh: '#142646', panelDk: '#0D1A34', sub: '#223B66', screw: '#48659A', screwDk: '#12233F',
    bez: '#F3C56F', bezSh: '#0F1E3C', bezIn: '#7C6236', face: '#081226', tick: '#E9D3A4', num: '#F3DCAC', needle: '#FF9A52', needleB: '#FFF6E0', hub: '#5A77A8', gGreen: '#4FBE88', gYel: '#F3C04F', gRed: '#E8644F', adSky: '#3C86CC', adGnd: '#8A5836', adLn: '#FFF6E0', ac: '#FFB04F',
    scr: '#060D1E', scrFr: '#0F1E3C', scrLn: '#2C4877', green: '#6BDDA2', mag: '#F07ABB', white: '#F3F7FF', amber: '#FFB45E', land2: '#1D4A50',
    ped: '#25406C', pedDk: '#14264A', slot: '#070F22', chrome: '#B7C6DF', chromeDk: '#5C76A2', thr: '#D3DEF0', thrSh: '#8399BE', thrTop: '#F08A45', levR: '#D9543F', levB: '#3C83C8',
    yoke: '#0F1D3B', yokeHi: '#4A689A', yokeDk: '#081226', grip: '#5E4434', gripHi: '#8A6448', gripDk: '#3F2D26', cap: '#F08A45', gold: '#E3AE48', ink: '#0A1530', shade: 'rgba(3,8,20,0.38)',
    body: '#F08A45', bodyHi: '#FFB27A', bodySh: '#B95F27', wing: '#C4D1E8', wingSh: '#8298BF', stripe: '#33639F', strut: '#5C76A2', cowl: '#33639F', cowlHi: '#5C8CC6', skin: '#D3A884', cap2: '#5A3C2A', lens: '#A9C6E0', disc: 'rgba(200,215,240,0.28)'}
};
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
function aviation_group(list, x, y, s, rot) { var L = {}; aviation_paint(L, list); return '<g transform="translate(' + PT(x, y) + ') rotate(' + n1(rot || 0) + ') scale(' + (Math.round(s * 1000) / 1000) + ')">' + L.raw + '</g>'; }
// a lever on the pedestal: its rod and its knob, at (0, 0)
function aviation_lever(C, k, dx, dy, s) { var h = {thr: [C.thr, C.thrSh, C.thrTop], red: [C.levR, C.guardSh], blue: [C.levB, C.cowl]}[k], L = [], w = 5 * s; L.push([aviation_pg([[-15 * s, 4 * s], [9 * s, 4 * s], [5 * s, 17 * s], [-19 * s, 17 * s]]), C.shade]);
  L.push([aviation_pg([[-w * 0.5, 6 * s], [w * 0.5, 6 * s], [dx + w * 0.62, dy], [dx - w * 0.62, dy]]), C.chrome], [aviation_pg([[w * 0.1, 6 * s], [w * 0.5, 6 * s], [dx + w * 0.62, dy], [dx + w * 0.12, dy]]), C.chromeDk]);
  if (k === 'thr') L.push([aviation_rr(-13 * s, -11 * s, 26 * s, 20 * s, 6 * s), h[1]], [aviation_rr(-13 * s, -11 * s, 26 * s, 15 * s, 6 * s), h[0]], [aviation_rr(-13 * s, -11 * s, 26 * s, 6.4 * s, 3.2 * s), h[2]]);
  else if (k === 'red') { var p = []; for (var i = 0; i < 24; i++) { var a = i / 24 * Math.PI * 2, r = (i % 2 ? 8.6 : 10) * s; p.push([Math.cos(a) * r, Math.sin(a) * r]); } L.push([aviation_pg(p), h[1]], [aviation_c(-0.6 * s, -1 * s, 7 * s), h[0]]); }
  else L.push([aviation_rr(-10 * s, -8 * s, 20 * s, 16 * s, 4 * s), h[1]], [aviation_rr(-10 * s, -8 * s, 19 * s, 11 * s, 4 * s), h[0]]);
  return L; }
// a yoke, its hub on (0, 0), about 200 wide at s = 1
function aviation_yoke(C, s) { var P = function (a) { return a.map(function (q) { return [q[0] * s, q[1] * s]; }); }, L = [], horn = function (d, g) { return aviation_rp(P([[d * 8, -13 - g], [d * 46, -15 - g], [d * (66 - g), -24], [d * (68 - g), -58 - g], [d * (74), -72 - g], [d * (90 + g), -70 - g], [d * (97 + g), -54], [d * (92 + g), -8], [d * (76 + g * 0.6), 12 + g], [d * 40, 17 + g], [d * 8, 19 + g]]), 13 * s); };
  L.push([aviation_pg(P([[-15, 8], [15, 8], [19, 150], [-19, 150]])), C.yoke], [aviation_pg(P([[5, 8], [15, 8], [19, 150], [7, 150]])), C.yokeDk]);
  L.push([horn(-1, 2.6) + horn(1, 2.6), C.yokeDk], [horn(-1, 0) + horn(1, 0), C.yoke]);
  L.push([aviation_ln(P([[-10, -11], [-46, -13], [-60, -20]])) + aviation_ln(P([[10, -11], [46, -13], [60, -20]])), C.yokeHi, 2.4 * s]);
  // the leather grips; the push-to-talk switch and the trim button
  [-1, 1].forEach(function (d) { L.push([aviation_rp(P([[d * 67, -20], [d * 68, -56], [d * 96, -54], [d * 92, -12]]), 5 * s), C.grip], [aviation_rp(P([[d * 82, -16], [d * 86, -55], [d * 96, -54], [d * 92, -12]]), 4 * s), C.gripDk]); });
  L.push([aviation_rr(-88 * s, -70 * s, 10 * s, 7 * s, 3 * s), C.cap], [aviation_c(84 * s, -65 * s, 4 * s), C.levR]);
  L.push([aviation_rr(-31 * s, -19 * s, 62 * s, 40 * s, 11 * s), C.yokeDk], [aviation_rr(-28.5 * s, -17 * s, 57 * s, 34 * s, 9 * s), C.yoke]);
  L.push([aviation_c(0, 2 * s, 6 * s) + aviation_pg(P([[-6, -2], [-23, -4], [-19, 0], [-20, 1.4], [-15, 4], [-6, 5.4]])) + aviation_pg(P([[6, -2], [23, -4], [19, 0], [20, 1.4], [15, 4], [6, 5.4]])), C.gold], [aviation_c(0, 2 * s, 3.4 * s), C.yokeDk]);
  return L; }
// the shadow it throws on the panel behind it
function aviation_yokeShade(C, s) { return [[aviation_yoke(C, s).filter(function (q) { return q[1] === C.yokeDk && !q[2]; }).slice(1, 2).map(function (q) { return q[0]; }).join(''), C.shade]]; }
// what each dial reads: a0 the angle of its first tick, sw the sweep, v where the needle stands
var aviation_DIALS = {
  asi: {a0: 0.35, sw: 5.6, n: 20, big: 4, nums: ['', '40', '80', '120', '160', '200'], arcs: [[0.24, 0.66, 'gGreen'], [0.66, 0.86, 'gYel'], [0.855, 0.868, 'gRed', 1]], wh: [0.2, 0.44], w: ['KT', -0.3], v: 0.52},
  alt: {a0: 0, sw: Math.PI * 2, n: 50, big: 5, nums: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], v: 0},
  vsi: {a0: -Math.PI / 2, sw: Math.PI * 2, n: 40, big: 5, nums: ['0', '5', '10', '15', '20', '15', '10', '5'], v: 0},
  rpm: {a0: -2.3, sw: 4.6, n: 30, big: 5, nums: ['0', '5', '10', '15', '20', '25', '30'], arcs: [[0.6, 0.87, 'gGreen'], [0.895, 0.91, 'gRed', 1]], w: ['RPM', 0.66], v: 0.77},
  oil: {a0: -1.9, sw: 3.8, n: 8, big: 4, nums: ['', '', ''], arcs: [[0.3, 0.75, 'gGreen'], [0.87, 0.89, 'gRed', 1]], w: ['OIL', 0.5], v: 0.55},
  fuel: {a0: -1.15, sw: 2.3, n: 4, big: 2, nums: ['E', '', 'F'], arcs: [[0, 0.09, 'gRed']], w: ['FUEL', 0.42], v: 0.71},
  adi: {}, dg: {}, tc: {}, clk: {}
};
// n ticks round a dial from angle a0 (0 = up) over sw: a dashed arc at radius q, as wide as the ticks are long
function aviation_ticks(B, x, y, r, a0, sw, n, q, len, w, col) { var R = r * q, full = sw > 6.2, L = R * sw, g = L / n, tk = Math.max(0.7, r * w), p = function (a) { return PT(x + Math.sin(a) * R, y - Math.cos(a) * R); }, rr = n1(R) + ' ' + n1(R);
  B.push(['M' + p(a0) + 'A' + rr + ' 0 ' + (sw / 2 > Math.PI ? 1 : 0) + ' 1 ' + p(a0 + sw / 2) + 'A' + rr + ' 0 0 1 ' + p(a0 + sw * (full ? 0.9999 : 1)), col, {w: r * len, butt: 1, da: n1(tk) + ' ' + (Math.round((g - n1(tk)) * 1000) / 1000), n: Math.round(L * 100) / 100, off: n1(tk) / 2}]); }
// words round a card, each facing out, turned by a (0 = up)
function aviation_ring(x, y, a, q, h, t) { var o = aviation_tx(t, 0, 0, h), s = Math.sin(a), c = Math.cos(a); return o.replace(/(-?[\d.]+) (-?[\d.]+)/g, function (m, X, Y) { X = +X; Y = +Y - q; return PT(x + X * c - Y * s, y + X * s + Y * c); }); }
// the heading card, turned so that head (degrees) is at the top
function aviation_card(B, x, y, r, head, C) { var o = '', a0 = -head * Math.PI / 180; aviation_ticks(B, x, y, r, a0, Math.PI * 2, 36, 0.87, 0.07, 0.026, C.tick); aviation_ticks(B, x, y, r, a0, Math.PI * 2, 12, 0.84, 0.13, 0.04, C.tick);
  for (var k = 0; k < 12; k++) o += aviation_ring(x, y, a0 + k * Math.PI / 6, r * 0.62, r * (k % 3 ? 0.145 : 0.23), {0: 'N', 3: 'E', 6: 'S', 9: 'W'}[k] || String(k * 3)); B.push([o, C.num, Math.max(0.8, r * 0.034)]); }
function aviation_dial(B, x, y, r, kind, C) { var D = aviation_DIALS[kind], a, o;
  B.push([aviation_c(x + r * 0.05, y + r * 0.09, r * 1.16), C.shade], [aviation_c(x, y, r * 1.14), C.bezSh], [aviation_c(x - r * 0.02, y - r * 0.03, r * 1.11), C.bez], ['M' + PT(x - r * 0.62, y - r * 0.87) + 'A' + n1(r * 1.05) + ' ' + n1(r * 1.05) + ' 0 0 1 ' + PT(x + r * 1.04, y - r * 0.12), C.bezHi, r * 0.06], [aviation_c(x, y, r * 1.0), C.bezIn], [aviation_c(x, y, r * 0.965), C.face]);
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
// the turn coordinator's little airplane, seen from behind
function aviation_tcp(r) { return aviation_rp([[-r * 0.66, -r * 0.035], [-r * 0.1, -r * 0.05], [r * 0.1, -r * 0.05], [r * 0.66, -r * 0.035], [r * 0.66, r * 0.035], [r * 0.1, r * 0.07], [-r * 0.1, r * 0.07], [-r * 0.66, r * 0.035]], r * 0.03) + aviation_c(0, 0, r * 0.12) + aviation_r(-r * 0.025, -r * 0.27, r * 0.05, r * 0.2) + aviation_r(-r * 0.17, -r * 0.2, r * 0.34, r * 0.045); }
// ---------- where everything sits: we're in the left seat, so the middle of the flight deck is off to our right ----------
function aviation_geo(W, H) { var ph = H > W, cx, g, w;
  if (ph) { cx = W * 0.52; g = {ph: ph, S: 0.62, cx: cx, vx: W * 0.36, hz: H * 0.35, gs: H * 0.565, gsE: H * 0.585, post: W * 0.665, top: H * 0.09, side: 13, ovh: [W * 0.27, W * 0.2, H * 0.072], sun: [W * 0.845, H * 0.165, 18], bp: [W * 0.34, H * 0.19, 0.9]};
    g.dials = [['asi', W * 0.17, H * 0.703, 41], ['adi', W * 0.475, H * 0.706, 48], ['alt', W * 0.78, H * 0.703, 41]];
    g.scr = [[W * 0.32 - 52, H * 0.786, 104, H * 0.09]]; g.ped = [W * 0.8, H * 0.782, W * 0.15, W * 0.185]; g.yokes = [[W * 0.32, H * 0.908, 0.92]]; g.mcp = [cx, W * 0.21, 26]; }
  else { w = Math.min(W, 1500); cx = W * 0.545; g = {ph: ph, S: 1, cx: cx, vx: cx - w * 0.115, hz: H * 0.352, gs: H * 0.582, gsE: H * 0.617, post: cx, top: H * 0.112, side: 26, ovh: [W * 0.215, W * 0.17, H * 0.094], sun: [W * 0.735, H * 0.205, 31], bp: [W * 0.405, H * 0.215, 0.96]};
    var lx = cx - w * 0.318, rx = cx + w * 0.322, d = 98, y1 = H * 0.722, y2 = H * 0.85;
    g.dials = [['asi', lx - d, y1, 41], ['adi', lx, y1, 45], ['alt', lx + d, y1, 41], ['tc', lx - d, y2, 38], ['dg', lx, y2, 41], ['vsi', lx + d, y2, 38], ['rpm', rx - 131, y1 + 1, 41], ['rpm', rx - 35, y1 + 1, 41], ['fuel', rx + 49, y1 - 4, 31], ['fuel', rx + 119, y1 - 4, 31], ['oil', rx - 137, y2 + 1, 28], ['oil', rx - 69, y2 + 1, 28], ['clk', rx + 84, y2 - 2, 37]];
    g.sub = [[lx - 158, H * 0.654, 316, H * 0.272], [rx - 184, H * 0.654, 340, H * 0.272], [cx - 196, H * 0.662, 392, H * 0.17]];
    g.scr = [[cx - 187, H * 0.678, 132, 104], [cx - 35, H * 0.678, 222, 104]]; g.ped = [cx, H * 0.842, 116, 172]; g.yokes = [[lx, H * 0.981, 0.93], [rx - 14, H * 0.981, 0.93]]; g.mcp = [cx, 178, 34]; }
  // the glareshield's top edge at x
  g.gy = function (x) { var u = (x - cx) / (W / 2); return g.gs + (g.gsE - g.gs) * u * u; };
  return g; }
// a cloud over (x, y), the middle of its foot: heaps [dx, up, rx, ry] behind and in front of each other, on a foot w wide and h high
function aviation_cloud(M, x, y, s, w, h, back, front, g, c) {
  var E = function (q) { return aviation_e(x + q[0] * s, y - q[1] * s, q[2] * s, q[3] * s); };
  if (back.length) M.push([back.map(E).join(''), 'url(#' + g + 'b)'], '');
  M.push([aviation_rr(x - w * s / 2, y - h * s, w * s, h * s, h * s / 2) + front.map(E).join(''), 'url(#' + g + 'a)'], '');
  // the foot in shade: its upper edge follows the heaps
  if (c) { var x0 = x - w * s * 0.485, st = w * s * 0.97, d = 'M' + PT(x0, y - h * s * 0.42), n = front.length, i; for (i = 0; i < n; i++) { var a = x0 + st * i / n, b = x0 + st * (i + 1) / n; d += 'Q' + PT((a + b) / 2, y - h * s * (i % 2 ? 0.2 : 0.95)) + ' ' + PT(b, y - h * s * 0.45); } M.push([d + 'Q' + PT(x0 + st, y) + ' ' + PT(x0 + st - h * s * 0.5, y) + 'L' + PT(x0 + h * s * 0.5, y) + 'Q' + PT(x0, y) + ' ' + PT(x0, y - h * s * 0.42) + 'Z', c], ''); } }

// ---------- the scene ----------
SCENES.aviation = function (W, H, dk, rnd) {
  var G = aviation_geo(W, H), ph = G.ph, S = G.S, C = aviation_C[dk ? 'D' : 'L'], far = Lay(0), mid = Lay(0), near = Lay(0), i, j, k, a, x, y, o, o2, o3, o4, cx = G.cx, hz = G.hz, X = 'av' + (dk ? 'd' : 'l') + (ph ? 'p' : 'c');
  var P = PT, u = ph ? 0.72 : 1, df = aviation_lg(X + 'hz', [[0, C.haze], [0.2, C.haze, 0.8], [1, C.haze, 0]]);

  // ---- the sky (far): a plain sun or moon, small stars at night
  var F = [], sx = G.sun[0], sy = G.sun[1], sr = G.sun[2];
  if (dk) { o = ''; o2 = ''; for (k = 0; k < (ph ? 40 : 66); k++) { x = rnd() * W; y = 40 + rnd() * (hz - 70); if (Math.hypot(x - sx, y - sy) < sr * 1.7) continue; if (rnd() < 0.72) o += aviation_d(x, y); else o2 += aviation_d(x, y); } F.push([o, C.star, 1.6], [o2, C.star, 2.7]); }
  F.push([aviation_c(sx, sy, sr), C.sunC]);
  aviation_paint(far, F);

  // ---- far below (mid): fields to the horizon, a river, the airfield and what the clouds shade; then the clouds, back to front
  var M = [], vx = G.vx, yb = H * 0.615, Hh = yb - hz, K = 46 * (ph ? 0.72 : 1), Xo = -0.8, gx = ph ? vx - 6 : vx - 34;
  var pj = function (X0, Z) { return [Math.round(vx + (X0 + Xo) * K / Z), Math.round((hz + Hh / Z) * 2) / 2]; }, quad = function (xa, xb, za, zb, sh) { sh = sh || 0; return aviation_pg([pj(xa + (za - 1) * sh, za), pj(xb + (za - 1) * sh, za), pj(xb + (zb - 1) * sh, zb), pj(xa + (zb - 1) * sh, zb)]); };
  // a ridge of hills on the horizon, higher on one side
  o = []; for (k = 0; k <= 22; k++) { x = -40 + (W + 80) * k / 22; o.push([x, hz + 4 - (5 + 13 * Math.pow(Math.sin(k * 0.21 + 0.4), 2) + 6 * hash(k * 3.3)) * u]); } M.push([aviation_pg(o.concat([[W + 40, hz + 12], [-40, hz + 12]])), C.haze]);
  M.push([aviation_r(-40, hz + 5, W + 80, H * 0.7 - hz), C.land]);
  var Zs = [0.86, 1.06, 1.3, 1.6, 2, 2.5, 3.2, 4.2], hed = '', fq = [], wd = ['', '', ''], lim = [-40, W + 50 - gx];
  for (j = 0; j < Zs.length - 1; j++) for (i = -14 - j * 3; i < 16; i++) { var w0 = i * 2.6 + (hash(j * 5) - 0.5) * 2, w1 = w0 + 2.6, sh = 1.4, pa = pj(w0, Zs[j]); if (pa[0] < lim[0] - 40 || pa[0] - gx > lim[1]) continue;
    var fc = Math.floor(hash(i * 7.3 + j * 3.1 + 40) * 7); fq[fc] = (fq[fc] || '') + quad(w0, w1, Zs[j], Zs[j + 1], sh); if (j < 6) { var A = pj(w0 + (Zs[j] - 1) * sh, Zs[j]), B1 = pj(w0 + (Zs[j + 1] - 1) * sh, Zs[j + 1]), D1 = pj(w1 + (Zs[j] - 1) * sh, Zs[j]); if (hash(i + j * 11) > 0.3) hed += 'M' + P(B1[0], B1[1]) + 'L' + P(A[0], A[1]); if (hash(i * 2 + j * 7) > 0.35) hed += 'M' + P(A[0], A[1]) + 'L' + P(D1[0], D1[1]);
      if (hash(i * 3 + j) > 0.64) { var t0 = pj(w0 + (Zs[j] - 1) * sh + hash(i + j * 9) * 1.6, Zs[j] + 0.05), tw = (1.2 + hash(i * 5 + j)) * K / Zs[j] * 0.55; wd[Math.min(2, j >> 1)] += 'M' + P(t0[0], t0[1]) + 'Q' + P(t0[0] + tw * 0.1, t0[1] - tw * 0.3) + ' ' + P(t0[0] + tw * 0.36, t0[1] - tw * 0.2) + 'Q' + P(t0[0] + tw * 0.62, t0[1] - tw * 0.46) + ' ' + P(t0[0] + tw * 0.76, t0[1] - tw * 0.16) + 'Q' + P(t0[0] + tw * 1.02, t0[1] - tw * 0.2) + ' ' + P(t0[0] + tw, t0[1]) + 'Z'; } } }
  fq.forEach(function (d, n) { M.push([d, C.fields[n]]); }); M.push([hed, C.hedge, 0.9 * u]);
  o = []; o2 = []; for (k = 0; k <= 15; k++) { var zz = 0.9 + k * 0.2, rx0 = -7.4 + k * 0.42 + Math.sin(k * 0.62) * 1.5, rw = 0.5 + 0.12 * Math.sin(k); o.push(pj(rx0 - rw, zz)); o2.unshift(pj(rx0 + rw, zz)); }
  M.push([aviation_pg(o.concat(o2)), C.river], [wd.join(''), C.wood]);
  M.push([aviation_r(-40, hz + 5, W + 80, 60 * u), 'url(#' + X + 'hz)']);
  // the airfield: mown grass, the runway with its paint, a taxiway, an apron with a control tower and hangars
  M.push([quad(-2.6, 5.6, 1.02, 4.3), C.grass]);
  M.push([quad(1.9, 2.4, 1.2, 3.5) + quad(0.6, 2.2, 1.24, 1.33) + quad(0.6, 2.2, 2.9, 3.3) + quad(2.2, 4.8, 1.58, 2.15), C.taxi]);
  M.push([quad(-1.12, 1.12, 1.06, 3.92), C.rwyEdge], [quad(-1, 1, 1.075, 3.84), C.rwy]);
  o = ''; for (k = 0; k < 8; k++) { var kx = -0.86 + k * 0.215 + (k > 3 ? 0.115 : 0); o += quad(kx, kx + 0.1, 1.1, 1.22); }
  for (k = 0; k < 9; k++) o += quad(-0.05, 0.05, 1.5 + k * 0.25 + k * k * 0.008, 1.6 + k * 0.25 + k * k * 0.012);
  [-0.72, -0.5, 0.36, 0.58].forEach(function (q) { o += quad(q, q + 0.14, 1.62, 1.74) + quad(q, q + 0.14, 1.98, 2.12); }); M.push([o, C.mark]);
  // 09: the runway we fly along, toward the morning sun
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
    for (k = 0; k < 38; k++) lamp(-4 - rnd() * 5.4, 1.1 + rnd() * 1.6, 1); for (k = 0; k < 16; k++) lamp(6.4 + rnd() * 5, 1.1 + rnd() * 2.4, 1); M.push([o, C.street, 2.1 * u], [o2, '#FFDFA0', 1.7 * u]); }
  // the clouds' shadows on the ground, on our side of them because the sun is ahead
  var shd = function (x0, y0, w, h) { return aviation_rp([[x0, y0], [x0 + w * 0.2, y0 - h * 0.5], [x0 + w * 0.46, y0 - h * 0.34], [x0 + w * 0.72, y0 - h * 0.6], [x0 + w, y0 - h * 0.1], [x0 + w * 0.8, y0 + h * 0.4], [x0 + w * 0.34, y0 + h * 0.5]], h * 0.3); };
  M.push([ph ? shd(-14, hz + 128, 86, 20) + shd(210, hz + 150, 80, 20) : shd(W * 0.2, hz + 92, 190, 22) + shd(W * 0.555, hz + 116, 170, 24) + shd(W * 0.3, hz + 38, 120, 9), C.shadow], '');
  // the clouds: each has its own heaps; far ones thin and pale, near ones larger
  var bands = function (n, y0, y1) { df += '<linearGradient id="' + X + n + 'a" gradientUnits="userSpaceOnUse" x1="0" y1="' + n1(y0) + '" x2="0" y2="' + n1(y1) + '"><stop offset="0" stop-color="' + (n === 'f' ? C.clF : C.clA)[0] + '"/><stop offset="1" stop-color="' + (n === 'f' ? C.clF : C.clA)[1] + '"/></linearGradient><linearGradient id="' + X + n + 'b" gradientUnits="userSpaceOnUse" x1="0" y1="' + n1(y0) + '" x2="0" y2="' + n1(y1) + '"><stop offset="0" stop-color="' + C.clB[0] + '"/><stop offset="1" stop-color="' + C.clB[1] + '"/></linearGradient>'; };
  var cl = function (n, f, d, s, w, h, b, fr) { aviation_cloud(M, W * f, hz + d, s, w, h, b, fr, X + n, n === 'f' || n === 't' ? null : C.clS); };
  // up in the sky, small and flat
  if (ph) { bands('f', hz - 190, hz + 14); cl('f', 0.08, -150, 0.6, 150, 15, [], [[-34, 14, 26, 15], [6, 20, 30, 20], [44, 11, 20, 11]]); cl('f', 0.36, -52, 0.5, 170, 13, [], [[-40, 11, 24, 11], [2, 16, 34, 16]]); }
  else { bands('f', hz - 190, hz + 16); cl('f', 0.13, -118, 1, 150, 18, [], [[-46, 15, 26, 14], [-8, 24, 32, 23], [28, 19, 26, 18], [56, 12, 18, 11]]); cl('f', 0.615, -84, 0.72, 190, 15, [], [[-70, 11, 24, 10], [-30, 17, 34, 15], [22, 24, 34, 22], [66, 14, 28, 13]]); cl('f', 0.285, -48, 0.6, 220, 14, [], [[-80, 11, 30, 10], [-28, 17, 42, 15], [34, 13, 40, 12], [82, 10, 28, 9]]); }
  // on the horizon: a thin broken line of them
  (ph ? [[0.12, 3, 0.6, 150], [0.6, 5, 0.5, 210]] : [[0.045, 4, 0.8, 210], [0.265, 6, 0.7, 260], [0.475, 3, 0.6, 170], [0.665, 7, 0.75, 250]]).forEach(function (q, n) { cl('f', q[0], q[1], q[2], q[3], 9, [], [[-q[3] * 0.3, 7, 34, 8 + n % 2 * 3], [-q[3] * 0.05, 9, 44, 9 + n % 3 * 2.4], [q[3] * 0.27, 6, 38, 7]]); });
  // the one tall cloud, off to the side
  var T = ph ? [0.955, 40, 0.62] : [0.92, 44, 1.06]; bands('t', hz + T[1] - 236 * T[2], hz + T[1] - 40 * T[2]); bands('T', hz + T[1] - 118 * T[2], hz + T[1] + 16 * T[2]);
  cl('t', T[0], T[1], T[2], 230, 40, [[-86, 84, 40, 38], [-50, 142, 38, 36], [-32, 190, 32, 29], [70, 156, 46, 44], [112, 96, 46, 48], [24, 214, 38, 30]], [[-60, 96, 52, 46], [-4, 100, 44, 34], [-34, 128, 42, 38], [8, 156, 46, 44], [10, 198, 34, 30], [46, 118, 50, 50], [84, 72, 58, 50]]);
  cl('T', T[0], T[1] + 6 / T[2], T[2], 300, 36, [[-62, 74, 44, 36], [44, 88, 50, 40]], [[-124, 24, 34, 24], [-84, 42, 42, 36], [-22, 58, 50, 46], [50, 46, 56, 42], [108, 34, 44, 32], [146, 18, 24, 17]]);
  // the long low layers in between, with the sea showing through
  var R = ph ? [['1', 34, 20, [[0.12, 32, 0.5, 190, 13, [], [[-50, 12, 30, 10], [4, 15, 38, 13], [58, 10, 24, 9]]]]], ['2', 74, 34, [[0.03, 84, 0.72, 200, 18, [[-20, 26, 36, 20]], [[-62, 17, 30, 15], [18, 22, 40, 22], [70, 13, 26, 12]]]]], ['3', 134, 52, [[0.97, 120, 0.9, 220, 26, [[-30, 38, 44, 26]], [[-78, 20, 32, 18], [16, 34, 50, 34], [80, 22, 34, 22]]]]]]
    : [['1', 34, 24, [[0.075, 34, 0.86, 260, 16, [[40, 20, 44, 15]], [[-88, 12, 34, 11], [-26, 20, 44, 19], [78, 13, 40, 12]]], [0.685, 40, 0.78, 300, 14, [[80, 19, 40, 14]], [[-110, 10, 32, 9], [-40, 16, 50, 15], [44, 12, 36, 12], [112, 10, 30, 9]]]]],
      ['2', 80, 40, [[0.225, 74, 0.86, 300, 21, [[-34, 30, 44, 22]], [[-112, 16, 34, 15], [-62, 24, 38, 22], [16, 30, 50, 29], [94, 19, 44, 18]]], [0.835, 92, 1, 380, 20, [[-70, 28, 46, 20], [92, 26, 40, 19]], [[-152, 14, 34, 13], [-100, 21, 40, 19], [-14, 27, 56, 25], [66, 18, 38, 18], [136, 14, 40, 13]]]]],
      ['3', 150, 56, [[0.035, 150, 1.12, 300, 27, [[30, 42, 46, 28]], [[-40, 34, 56, 34], [44, 28, 46, 27], [108, 17, 36, 16]]]]],
      ['5', 168, 60, [[0.655, 168, 1, 340, 25, [[-60, 38, 50, 28], [70, 34, 40, 24]], [[-134, 18, 36, 17], [-92, 29, 44, 27], [8, 38, 58, 36], [92, 24, 44, 23], [140, 14, 26, 13]]]]],
      ['4', 212, 74, [[0.93, 208, 1.15, 340, 32, [[-40, 50, 52, 34]], [[-134, 22, 32, 20], [-86, 34, 42, 33], [2, 48, 56, 45], [80, 30, 40, 29]]]]]];
  R.forEach(function (r) { bands(r[0], hz + r[1] - r[2] * (ph ? 0.9 : 1.05), hz + r[1] + 8); r[3].forEach(function (q) { cl(r[0], q[0], q[1], q[2], q[3], q[4], q[5], q[6]); }); });
  aviation_paint(mid, M, df);
  // the biplane keeps us company
  var bp = G.bp; if (!ANIM) mid.raw += aviation_group(aviation_plane(C).concat([[aviation_e(53.4, 0.5, 2.2, 21), C.disc], [aviation_c(53, 0.5, 3), C.bodyHi]]), bp[0], bp[1], bp[2], -4);

  // ---- the flight deck (near): the shell with its two panes cut out, a slim post between them
  var N = [], pt = G.top, pw = ph ? 5 : 8, e = G.side, px0 = G.post, tl = ph ? 5 : 26, pane = [[[e + tl, pt], [px0 - pw, pt], [px0 - pw, H * 0.7], [e - tl * 0.3, H * 0.7]], [[px0 + pw, pt], [W - e - tl, pt], [W - e + tl * 0.3, H * 0.7], [px0 + pw, H * 0.7]]], pr = ph ? 14 : 26, hole = pane.map(function (p) { return aviation_rp(p, pr); }).join('');
  var grown = function (d) { return pane.map(function (p) { return aviation_rp(aviation_grow(p, d), pr + d * 0.8); }).join(''); };
  N.push([aviation_r(-60, -60, W + 120, H * 0.74 + 60) + hole, C.shell, {eo: 1}]);
  N.push([grown((ph ? 4 : 6)) + hole, C.shellSh, {eo: 1}], [grown(ph ? 2 : 3) + hole, C.seal, {eo: 1}]);
  N.push([aviation_r(px0 + 1 * u, pt + 8 * u, 3.4 * u, G.gs - pt), C.shellHi], [aviation_r(px0 - pw + 1.5, pt + 20 * u, 3 * u, G.gs - pt), C.shellSh]);

  // the roof: two seams, a grab handle and an air vent
  if (!ph) { var hx = W * 0.17, hy = 36, vx1 = W * 0.86; N.push([aviation_ln([[W * 0.268, -10], [W * 0.274, pt - 8]]) + aviation_ln([[W * 0.8, -10], [W * 0.794, pt - 8]]), C.shellSh, 2], [aviation_ln([[hx - 44, hy - 10], [hx - 36, hy + 6], [hx + 36, hy + 6], [hx + 44, hy - 10]]), C.shellDk, 10], [aviation_ln([[hx - 44, hy - 11], [hx - 36, hy + 4], [hx + 36, hy + 4], [hx + 44, hy - 11]]), C.shellHi, 5], [aviation_c(hx - 45, hy - 11, 7) + aviation_c(hx + 45, hy - 11, 7), C.shellSh], [aviation_c(hx - 45, hy - 11, 2.4) + aviation_c(hx + 45, hy - 11, 2.4), C.shellDk]);
    N.push([aviation_c(vx1, 36, 17), C.shellSh], [aviation_c(vx1, 36, 12.6), C.seal], [aviation_ln([[vx1 - 9, 32], [vx1 + 9, 32]]) + aviation_ln([[vx1 - 9.6, 39], [vx1 + 9.6, 39]]), C.shellDk, 2.6]); }
  // the overhead panel, only its lower edge in view: bays of switches, knobs and little lights; most of the lights are out
  var ov = G.ovh, oh = ov[2], ox = function (f, v) { return cx + f * lerp(ov[0], ov[1], v); }, oq = function (f0, f1, v0, v1, r) { return aviation_rp([[ox(f0, v0), oh * v0], [ox(f1, v0), oh * v0], [ox(f1, v1), oh * v1], [ox(f0, v1), oh * v1]], r); };
  N.push([aviation_rp([[ox(-1.1, 0), -20], [ox(1.1, 0), -20], [ox(1.08, 1), oh * 1.1], [ox(-1.08, 1), oh * 1.1]], 14 * u), C.shellDk], [aviation_rp([[ox(-1.06, 0), -20], [ox(1.06, 0), -20], [ox(1.04, 1), oh * 1.03], [ox(-1.04, 1), oh * 1.03]], 12 * u), C.ovh], [aviation_ln([[ox(-0.98, 1), oh * 1.0], [ox(0.98, 1), oh * 1.0]]), C.ovhHi, 2 * u]);
  var bays = ph ? [[-0.97, 0.1], [0.14, 0.97]] : [[-0.98, -0.42], [-0.39, 0.42], [0.45, 0.98]], ncol = ph ? [6, 5] : [6, 10, 6];
  bays.forEach(function (b) { N.push([oq(b[0], b[1], -0.2, 0.9, 5 * u), C.ovhIn]); });
  o = ''; o2 = ''; o3 = ''; var oG = '', oY = '', oN = '', oT = '', oK = '', oKh = '', oGd = '', oGs = '';
  bays.forEach(function (b, n) { var cols = ncol[n], s = u * (ph ? 0.8 : 1);
    for (k = 0; k < cols; k++) { var f = lerp(b[0], b[1], (k + 0.7) / (cols + 0.4)), tx = ox(f, 0.2), ty = oh * 0.2, on = hash(k + n * 9) > 0.35 ? 1 : -1;
      if (n === 1 && !ph && (k === 4 || k === 5)) { if (k === 4) { var kx1 = ox(lerp(b[0], b[1], 5.2 / 10.4), 0.3); oK += aviation_c(kx1, oh * 0.36, 15); oKh += 'M' + P(kx1, oh * 0.36) + 'l' + P(-7, -9); } continue; }
      o += aviation_d(tx, ty); o3 += aviation_pg([[tx - 1.6 * s, ty], [tx + 1.6 * s, ty], [tx + 2.6 * s, ty + on * 9 * s], [tx - 2.6 * s, ty + on * 9 * s]]); o2 += aviation_d(tx, ty + on * 9 * s); oT += aviation_r(tx - 4 * s, ty + 14.4 * s, 8 * s, 1.2 * s);
      if (!ph && ((n === 0 && k === 1) || (n === 2 && k === 4))) { oGd += aviation_rr(tx - 6, ty - 13, 12, 20, 3); oGs += aviation_r(tx - 6, ty + 2, 12, 3); }
      var fx0 = ox(f, 0.66), fy = oh * 0.64; if (n === 1 ? (k === 1 || k === 8) : k % 3 === 1) { oK += aviation_c(fx0, fy, 6.8 * u); oKh += 'M' + P(fx0, fy) + 'l' + P(Math.cos(k * 1.7 + n) * 5.4 * u, Math.sin(k * 1.7 + n) * 5.4 * u); }
      else { var li = aviation_rr(fx0 - 6 * u, fy - 4 * u, 12 * u, 7 * u, 1.4 * u); if (n === 1 ? k === 2 || k === 3 : n === 0 && k === 3) oG += li; else if (n === 2 && k === 2) oY += li; else oN += li; } } });
  var sk = u * (ph ? 0.8 : 1); N.push([o, C.ovhDk, 9.2 * sk], [oT, C.tag], [o3, C.swSh], [o2, C.sw, 5.4 * sk], [oGd, C.guard], [oGs, C.guardSh], [oK, C.ovh], [oKh, C.sw, 1.8 * u], [oN, C.ledOff], [oG, C.ledG], [oY, C.led]);

  // the standby compass on the post. It floats in oil and is read off its near side, so its numbers grow to the left; we're flying east
  var qx = px0, cy0 = pt, cw = 62 * u, chh = 34 * u, ccy = cy0 + 24 * u; N.push([aviation_r(qx - 7 * u, cy0 - 8 * u, 14 * u, 16 * u), C.seal], [aviation_rr(qx - cw / 2 - 5 * u, ccy - chh / 2 - 5 * u, cw + 10 * u, chh + 10 * u, 11 * u), C.glareDk], [aviation_rr(qx - cw / 2, ccy - chh / 2, cw, chh, 5 * u), C.face]);
  if (!ANIM) { o = ''; o2 = ''; for (k = 6; k <= 12; k++) { var hd = k * 10, xx = qx - (hd - 90) * 1.05 * u; if (Math.abs(xx - qx) > cw / 2 - 4 * u) continue; o += 'M' + P(xx, ccy + chh * 0.4) + 'V' + n1(ccy + (hd % 30 ? chh * 0.24 : chh * 0.12)); if (hd % 30 === 0 && Math.abs(xx - qx) < cw / 2 - 7 * u) o2 += aviation_tx(hd === 90 ? 'E' : String(k), xx, ccy - chh * 0.12, 10 * u); } N.push([o, C.tick, 1.1 * u], [o2, C.num, 1.4 * u], [aviation_ln([[qx, ccy - chh / 2], [qx, ccy - chh * 0.34]]) + aviation_ln([[qx, ccy + chh / 2], [qx, ccy + chh * 0.4]]), C.needle, 1.8 * u]); }

  // the panel, then the glareshield over its top edge
  var edge = function (dy0, k0) { var p = []; for (var z = -1; z <= 15; z++) { var xx = W * z / 14; p.push([xx, G.gy(xx) + dy0 + (k0 || 0) * Math.pow((xx - cx) / cx, 2)]); } return p; };
  N.push([aviation_pg(edge(20 * u).concat([[W + 60, H + 60], [-60, H + 60]])), C.panel]);
  N.push([aviation_r(-60, H * 0.955, W + 120, H * 0.045 + 60), C.panelSh], [aviation_r(-60, H * 0.955 - 2 * u, W + 120, 2 * u), C.panelDk]);
  // an eyeball vent wherever the panel runs on past the dials, and a set of louvers on each side of the pedestal
  if (!ph) { var vent = function (x0) { var y0 = H * 0.735; N.push([aviation_c(x0 + 1, y0 + 3, 30), C.panelSh], [aviation_c(x0, y0, 29), C.panelDk], [aviation_c(x0, y0, 25), C.sub], [aviation_c(x0 - 3, y0 + 2, 17), C.knob], [aviation_ln([[x0 - 18, y0 + 2], [x0 + 12, y0 + 2]]) + aviation_ln([[x0 - 15, y0 - 6], [x0 + 9, y0 - 6]]) + aviation_ln([[x0 - 15, y0 + 10], [x0 + 9, y0 + 10]]), C.panelDk, 2.6]); }; for (x = G.sub[0][0] - 44; x > -30; x -= 92) vent(x); for (x = G.sub[1][0] + G.sub[1][2] + 44; x < W + 10; x += 92) vent(x);
    o = ''; [-1, 1].forEach(function (d) { for (k = 0; k < 4; k++) o += aviation_rr(cx + d * 170 - 19, H * 0.862 + k * 11, 38, 5, 2.5); }); N.push([o, C.panelDk]); }
  o = ''; o2 = ''; o3 = ''; var o5 = ''; (G.sub || []).forEach(function (q, n) { o += aviation_rr(q[0], q[1] + 3, q[2], q[3], 11); o2 += aviation_rr(q[0], q[1], q[2], q[3], 11); [[9, 9], [q[2] - 9, 9], [9, q[3] - 9], [q[2] - 9, q[3] - 9]].forEach(function (z, m) { var x0 = q[0] + z[0], y0 = q[1] + z[1], an = hash(n * 4 + m) * 3; o3 += aviation_c(x0, y0, 3.2); o5 += 'M' + P(x0 - Math.cos(an) * 2.2, y0 - Math.sin(an) * 2.2) + 'L' + P(x0 + Math.cos(an) * 2.2, y0 + Math.sin(an) * 2.2); }); });
  N.push([o, C.panelSh], '', [o2, C.subHi], '', [(G.sub || []).map(function (q) { return aviation_rr(q[0], q[1] + 2, q[2], q[3] - 2, 11); }).join(''), C.sub], [o3, C.screw], [o5, C.screwDk, 1]);
  // glareshield: a plain cowl with a shadow under it
  N.push([aviation_pg(edge(30 * u, 2).concat(edge(62 * u, 4).reverse())), C.shade]);
  N.push([aviation_pg(edge(0).concat(edge(52 * u, 4).reverse())), C.glare], [aviation_pg(edge(41 * u, 4).concat(edge(52 * u, 4).reverse())), C.glareDk], [aviation_pg(edge(0).concat(edge(4 * u).reverse())), C.glareHi], [aviation_ln(edge(17 * u, 1)), C.stitch, {w: 1.4 * u, da: '1 1', n: 240}]);
  o = []; o2 = []; for (k = 0; k <= 12; k++) { x = lerp(ph ? W * 0.34 : W * 0.42, ph ? W * 1.02 : W * 0.93, k / 12); o.push([x, G.gy(x)]); o2.unshift([x, G.gy(x) + (0.6 + 6.4 * Math.sin(k / 12 * Math.PI)) * u]); } N.push([aviation_pg(o.concat(o2)), C.warm]);
  // the strip of radio and autopilot windows set into it: the tower's frequency, heading, height, speed
  var mx = G.mcp[0], mw = G.mcp[1], mh = G.mcp[2], my = G.gs + (ph ? 7 : 11);
  N.push([aviation_rr(mx - mw - 3 * u, my - 2 * u, mw * 2 + 6 * u, mh + 6 * u, 8 * u), C.glareDk], [aviation_rr(mx - mw, my, mw * 2, mh, 6 * u), C.mcp], [aviation_r(mx - mw + 5 * u, my + mh - 3 * u, mw * 2 - 10 * u, 2 * u), C.mcpDk]);
  var tx4 = ph ? ['090', '3500', '104'] : ['118.3', '090', '3500', '104'], nc = tx4.length; o = ''; o2 = ''; o3 = ''; o4 = ''; oG = ''; oN = '';
  tx4.forEach(function (s, n) { var bx = mx - mw + mw * 2 * (n + 0.36) / nc, w = mw * 2 / nc * 0.52, hh = mh * 0.5; o += aviation_rr(bx - w / 2, my + mh * 0.2, w, hh, 2.4 * u); o2 += aviation_tx(s, bx, my + mh * 0.2 + hh / 2, hh * (s.length > 4 ? 0.52 : 0.58)); var kx = bx + w / 2 + mw * 2 / nc * 0.24; o3 += aviation_c(kx, my + mh * 0.46, mh * 0.23); o4 += 'M' + P(kx, my + mh * 0.46) + 'l' + P(Math.cos(n * 2 + 4) * mh * 0.18, Math.sin(n * 2 + 4) * mh * 0.18); var lt = aviation_rr(bx - w * 0.3, my + mh * 0.77, w * 0.6, mh * 0.1, 1 * u); if (n === nc - 3 || n === nc - 2) oG += lt; else oN += lt; });
  N.push([o, C.lcd], [o2, C.lcdTx, 1.5 * u], [o3, C.knob], [o4, C.sw, 1.6 * u], [oG, C.ledG], [oN, C.mcpDk]);

  // two dials of a kind are drawn once and shown twice
  G.dials.forEach(function (d, n) { var p = G.dials[n - 1], q = G.dials[n + 1], id = X + d[0]; if (p && p[0] === d[0]) { N.push('<use href="#' + id + '" x="' + n1(d[1] - p[1]) + '"/>'); return; }
    var tw = q && q[0] === d[0]; if (tw) N.push('<g id="' + id + '">'); aviation_dial(N, d[1], d[2], d[3], d[0], C); if (tw) N.push('</g>'); });
  // the two screens: engines on the left, the map on the right; still figures here, live ones in the engine
  G.scr.forEach(function (q, n) { N.push([aviation_rr(q[0] - 6 * u, q[1] - 6 * u, q[2] + 12 * u, q[3] + 14 * u, 6 * u), C.panelDk], [aviation_rr(q[0] - 6 * u, q[1] - 7 * u, q[2] + 12 * u, q[3] + 13 * u, 6 * u), C.scrFr], [aviation_rr(q[0], q[1], q[2], q[3], 3 * u), C.scr]); o = ''; for (k = 0; k < (n ? 8 : 5); k++) o += aviation_rr(q[0] + q[2] * (0.06 + k * (n ? 0.118 : 0.18)), q[1] + q[3] + 1.6 * u, q[2] * 0.06, 2.6 * u, 1 * u); N.push([o, C.scrLn]); });
  if (!ph) { // a row of warning lights under the screens, all out but one
    o = ''; o2 = ''; for (k = 0; k < 8; k++) { var wl = aviation_rr(cx - 182 + k * 46.4, H * 0.82, 38, 8, 2); if (k === 2) o2 += wl; else o += wl; } N.push([o, C.panelDk], [o2, C.ledG]); }

  // the pedestal between the seats: throttles, propellers, mixtures, in that order
  var pd = G.ped, px = pd[0], pwd = function (yy) { return lerp(pd[2], pd[3], (yy - pd[1]) / (H + 20 - pd[1])); }, tz = function (y0, y1, m, r) { return aviation_rp([[px - pwd(y0) + m, y0], [px + pwd(y0) - m, y0], [px + pwd(y1) - m, y1], [px - pwd(y1) + m, y1]], r); };
  N.push([tz(pd[1], H + 60, -5, 12), C.pedDk], [tz(pd[1], H + 60, 0, 12), C.ped], [tz(pd[1] + 13 * u, H + 60, 12 * u, 8), C.pedDk]);
  var lv = ph ? [['thr', -0.4], ['thr', 0.4]] : [['thr', -0.78], ['thr', -0.47], ['blue', -0.13], ['blue', 0.15], ['red', 0.5], ['red', 0.78]], q0 = pd[1] + 20 * u, q1 = H * (ph ? 0.93 : 0.985);
  o = ''; o2 = ''; lv.forEach(function (l) { var a0 = px + l[1] * pwd(q0), a1 = px + l[1] * pwd(q1) * 1.02; o += aviation_rp([[a0 - 4 * u, q0], [a0 + 4 * u, q0], [a1 + 5 * u, q1], [a1 - 5 * u, q1]], 3 * u); }); N.push([o, C.slot]);
  (ph ? [-0.94, 0, 0.94] : [-0.96, -0.3, 0.33, 0.96]).forEach(function (f, n) { for (k = 0; k < 6; k++) { var yy = lerp(q0, q1, (k + 0.5) / 6), xx = px + f * (pwd(yy) - 14 * u); o2 += aviation_r(xx - (k % 2 ? 3 : 5) * u, yy, (k % 2 ? 6 : 10) * u, 1.4 * u); } }); N.push([o2, C.tag]);
  var levs = lv.map(function (l, n) { var f = l[0] === 'thr' ? 0.5 : l[0] === 'red' ? 0.3 : 0.24, yy = lerp(q0, q1, f); return {k: l[0], x: px + l[1] * pwd(yy), y: yy, bx: px + l[1] * pwd(lerp(q0, q1, f + 0.22)), by: lerp(q0, q1, f + 0.22) + 8 * u, tx: px + l[1] * pwd(q0 + 6 * u), ty: q0 + 4 * u}; });
  if (!ANIM) levs.forEach(function (l) { N.push(aviation_group(aviation_lever(C, l.k, l.bx - l.x, l.by - l.y, u * (ph ? 1.12 : 1.02)), l.x, l.y, 1, 0)); });
  if (!ANIM) {
    // the still picture's needles, horizon ball, heading card, clock and screens
    G.dials.forEach(function (d) { var D = aviation_DIALS[d[0]], X0 = d[1], Y0 = d[2], r = d[3];
      if (d[0] === 'adi') { var hY = r * 0.06; N.push([aviation_c(X0, Y0, r * 0.93), C.adSky], [aviation_pg(aviation_arc(X0, Y0, r * 0.93, r * 0.93, Math.asin(hY / (r * 0.93)), Math.PI - Math.asin(hY / (r * 0.93)), 22)), C.adGnd]);
        o = aviation_ln([[X0 - r * 0.91, Y0 + hY], [X0 + r * 0.91, Y0 + hY]]); for (k = 1; k < 4; k++) [-1, 1].forEach(function (q) { var yy = Y0 + hY + q * k * r * 0.17, w = r * (k % 2 ? 0.14 : 0.28); if (Math.abs(yy - Y0) < r * 0.66) o += aviation_ln([[X0 - w, yy], [X0 + w, yy]]); });
        N.push([o, C.adLn, Math.max(1, r * 0.03)]); }
      else if (d[0] === 'dg') aviation_card(N, X0, Y0, r, 90, C);
      else if (d[0] === 'tc') N.push(aviation_group([[aviation_tcp(r), C.needleB]], X0, Y0 - r * 0.08, 1, 0));
      else if (d[0] === 'clk') { var hr = dk ? [9, 24] : [8, 10]; N.push([aviation_needle(X0, Y0, (hr[0] + hr[1] / 60) * Math.PI / 6, r * 0.46, r * 0.07, r * 0.1) + aviation_needle(X0, Y0, hr[1] * Math.PI / 30, r * 0.72, r * 0.05, r * 0.12), C.needleB], [aviation_needle(X0, Y0, 3.4, r * 0.78, r * 0.02, r * 0.2), C.needle], [aviation_c(X0, Y0, r * 0.08), C.hub]); }
      else { a = d[0] === 'alt' ? Math.PI : D.a0 + D.sw * D.v; if (d[0] === 'alt') N.push([aviation_needle(X0, Y0, Math.PI * 0.7, r * 0.46, r * 0.06, r * 0.1), C.needleB]); N.push([aviation_needle(X0, Y0, a, r * 0.78, r * 0.05, r * 0.2), C.needle], [aviation_c(X0, Y0, r * 0.13), C.hub]); } });
  }
  // what the screens show: fixed scales always, their moving figures only in the still picture
  G.scr.forEach(function (q, n) { var x0 = q[0], y0 = q[1], w = q[2], h = q[3], map = n || ph;
    if (map) { var ax = x0 + w * 0.5, ay = y0 + h * 0.8;
      if (!ANIM) N.push([aviation_rp([[x0 + w * 0.02, y0 + h * 0.5], [x0 + w * 0.16, y0 + h * 0.4], [x0 + w * 0.26, y0 + h * 0.58], [x0 + w * 0.18, y0 + h * 0.84], [x0 + w * 0.02, y0 + h * 0.9]], 6), C.land2], [aviation_rp([[x0 + w * 0.72, y0 + h * 0.06], [x0 + w * 0.92, y0 + h * 0.05], [x0 + w * 0.97, y0 + h * 0.3], [x0 + w * 0.8, y0 + h * 0.36]], 6), C.land2]);
      o = ''; [0.62, 0.36].forEach(function (f) { o += aviation_ln(aviation_arc(ax, ay, h * f, h * f, -Math.PI * 0.86, -Math.PI * 0.14, 14)); }); N.push([o, C.scrLn, 1.2 * u]);
      if (!ANIM) N.push([aviation_ln([[ax, ay], [ax, y0 + h * 0.5], [ax + w * 0.13, y0 + h * 0.3], [ax + w * 0.1, y0 + h * 0.07]]), C.mag, 2 * u], [aviation_c(ax, y0 + h * 0.5, 2.8 * u) + aviation_c(ax + w * 0.13, y0 + h * 0.3, 2.8 * u), C.white]);
      N.push([ANIM ? '' : aviation_tx('090', x0 + 17 * u, y0 + h * 0.13, 8 * u), C.green, 1.2 * u], [aviation_pg([[ax, ay - 8 * u], [ax + 5.6 * u, ay + 6 * u], [ax, ay + 3 * u], [ax - 5.6 * u, ay + 6 * u]]), C.white]); }
    else { [0.27, 0.73].forEach(function (f, m) { var ax = x0 + w * f, ay = y0 + h * 0.34, r = h * 0.22; N.push([aviation_ln(aviation_arc(ax, ay, r, r, -Math.PI * 1.15, Math.PI * 0.15, 18)), C.scrLn, 4.4 * u], [aviation_ln(aviation_arc(ax, ay, r, r, Math.PI * 0.03, Math.PI * 0.15, 4)), C.gRed, 4.4 * u]);
        if (!ANIM) { var ag = -Math.PI * 1.15 + Math.PI * 1.3 * 0.68; N.push([aviation_ln(aviation_arc(ax, ay, r, r, -Math.PI * 1.15, ag, 14)), C.green, 4.4 * u], [aviation_ln([[ax, ay], [ax + Math.cos(ag) * r * 0.86, ay + Math.sin(ag) * r * 0.86]]), C.white, 2 * u], [aviation_tx(m ? '74' : '75', ax, ay + r * 0.76, 9 * u), C.green, 1.4 * u]); } });
      o = ''; for (k = 0; k < 6; k++) o += aviation_r(x0 + w * (0.1 + k * 0.145), y0 + h * 0.68, w * 0.055, h * 0.22); N.push([o, C.scrLn]);
      if (!ANIM) [0.7, 0.72, 0.5, 0.52, 0.84, 0.82].forEach(function (b, k) { N.push([aviation_r(x0 + w * (0.1 + k * 0.145), y0 + h * (0.68 + 0.22 * (1 - b)), w * 0.055, h * 0.22 * b), k > 3 ? C.amber : C.green]); }); } });
  G.dials.forEach(function (d) { N.push.apply(N, aviation_dialTop(C, d)); });
  if (!ANIM) G.yokes.forEach(function (q, n) { if (n) { N.push('<use href="#' + X + 'yk" x="' + n1(q[0] - G.yokes[0][0]) + '"/>'); return; }
    N.push('<g id="' + X + 'yk">', aviation_group(aviation_yokeShade(C, q[2]), q[0] - 9 * u, q[1] + 9 * u, 1, 0), aviation_group(aviation_yoke(C, q[2]), q[0], q[1], 1, 0), '</g>'); });
  aviation_paint(near, N);
  if (ANIM) { ANIM.ph = ph; ANIM.S = S; ANIM.u = u; ANIM.cx = cx; ANIM.hz = hz; ANIM.sun = G.sun; ANIM.bp = bp; ANIM.dials = G.dials; ANIM.scr = G.scr; ANIM.levs = levs; ANIM.yokes = G.yokes; ANIM.card = [qx, ccy, cw, chh]; ANIM.gs = G.gs; ANIM.gsE = G.gsE; ANIM.warn = ph ? [] : [cx - 182 + 5 * 46.4, H * 0.82, 38, 8]; }
  return {sky: C.sky, far: far, mid: mid, near: near};
};
// what sits still on top of a dial's moving parts
function aviation_dialTop(C, d) { var x = d[1], y = d[2], r = d[3], L = [], k, o = '';
  if (d[0] === 'adi') { for (k = -3; k <= 3; k++) { var a = k * Math.PI / 6; o += 'M' + PT(x + Math.sin(a) * r * 0.92, y - Math.cos(a) * r * 0.92) + 'L' + PT(x + Math.sin(a) * r * (k ? 0.82 : 0.76), y - Math.cos(a) * r * (k ? 0.82 : 0.76)); }
    var bar = aviation_ln([[x - r * 0.56, y], [x - r * 0.24, y], [x - r * 0.12, y + r * 0.12], [x, y], [x + r * 0.12, y + r * 0.12], [x + r * 0.24, y], [x + r * 0.56, y]]); L.push([o, C.adLn, Math.max(1, r * 0.034)], [aviation_pg([[x, y - r * 0.72], [x - r * 0.07, y - r * 0.58], [x + r * 0.07, y - r * 0.58]]), C.ac], [bar, C.ink, r * 0.13], [bar, C.ac, r * 0.075]); }
  if (d[0] === 'dg') L.push([aviation_rp([[x, y - r * 0.4], [x + r * 0.05, y - r * 0.14], [x + r * 0.32, y + r * 0.02], [x + r * 0.32, y + r * 0.09], [x + r * 0.05, y + r * 0.05], [x + r * 0.04, y + r * 0.22], [x + r * 0.13, y + r * 0.3], [x - r * 0.13, y + r * 0.3], [x - r * 0.04, y + r * 0.22], [x - r * 0.05, y + r * 0.05], [x - r * 0.32, y + r * 0.09], [x - r * 0.32, y + r * 0.02], [x - r * 0.05, y - r * 0.14]], r * 0.03), C.ac], [aviation_pg([[x, y - r * 0.8], [x - r * 0.08, y - r * 0.98], [x + r * 0.08, y - r * 0.98]]), C.needle]);
  return L; }
