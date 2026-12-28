// -- batch uk
// ---------- drawing helpers: a pen collects finished SVG for a layer's raw part ----------
function uk_pen(uid) {
  var o = '', defs = '', n = 0, memo = {}, sq = function (d) { return d.replace(/\s*([A-Za-z,])\s*/g, '$1').replace(/ -/g, '-').replace(/(^|[^0-9.])0\./g, '$1.').replace(/-0\./g, '-.'); };
  var P = {
    c: function (f) { if (typeof f === 'string') return f; var k = JSON.stringify(f); if (memo[k]) return memo[k]; var id = uid + (++n), a = f.v || f.h;
      defs += '<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" ' + (f.v ? 'x1="0" x2="0" y1="' + n1(a[0]) + '" y2="' + n1(a[1]) : 'y1="0" y2="0" x1="' + n1(a[0]) + '" x2="' + n1(a[1])) + '">' + a[2].map(function (q) { return '<stop offset="' + q[0] + '" stop-color="' + q[1] + '"' + (q[2] == null ? '' : ' stop-opacity="' + q[2] + '"') + '/>'; }).join('') + '</linearGradient>'; return (memo[k] = 'url(#' + id + ')'); },
    f: function (d, c, op) { if (d) o += '<path d="' + sq(d) + '" fill="' + P.c(c) + '"' + (op == null ? '' : ' opacity="' + op + '"') + '/>'; return P; },
    s: function (d, c, w, op) { if (d) o += '<path d="' + sq(d) + '" stroke="' + P.c(c) + '" stroke-width="' + Math.round(w * 100) / 100 + '"' + (op == null ? '' : ' opacity="' + op + '"') + '/>'; return P; },
    parts: function (L) { L.forEach(function (p) { if (p.s) P.s(p.d, p.s, p.w, p.o); else P.f(p.d, p.f, p.o); }); return P; },
    g: function (tf, fn, ex) { o += '<g transform="' + tf + '"' + (ex || '') + '>'; fn(); o += '</g>'; return P; },
    def: function (k, fn) { var was = o; o = ''; fn(); defs += '<g id="' + uid + k + '">' + o + '</g>'; o = was; return P; },
    clip: function (d, fn) { var id = uid + 'c' + (++n); defs += '<clipPath id="' + id + '"><path d="' + sq(d) + '"/></clipPath>'; o += '<g clip-path="url(#' + id + ')">'; fn(); o += '</g>'; return P; },
    at: function (k, tf, ex) { o += '<use href="#' + uid + k + '" transform="' + tf + '"' + (ex || '') + '/>'; return P; },
    out: function () { return '<defs>' + defs + '</defs><g fill="none" stroke-linecap="round" stroke-linejoin="round">' + o + '</g>'; }
  };
  return P;
}
function uk_r(x, y, w, h) { return rect(x, y, w, h); }
function uk_e(x, y, a, b) { return 'M' + PT(x - a, y) + 'a' + n1(a) + ' ' + n1(b) + ' 0 1 1 ' + n1(2 * a) + ' 0a' + n1(a) + ' ' + n1(b) + ' 0 1 1 ' + n1(-2 * a) + ' 0Z'; }
function uk_c(x, y, r) { return uk_e(x, y, r, r); }
function uk_pg(p) { return 'M' + p.map(function (q) { return PT(q[0], q[1]); }).join('L') + 'Z'; }
function uk_ln(p) { return 'M' + p.map(function (q) { return PT(q[0], q[1]); }).join('L'); }
// a smooth curve through points (z: closed)
function uk_sm(p, z) { var n = p.length, g = function (i) { return z ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; }, d = 'M' + PT(p[0][0], p[0][1]);
  for (var i = 0; i < (z ? n : n - 1); i++) { var a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2); d += 'C' + PT(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6) + ' ' + PT(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6) + ' ' + PT(c[0], c[1]); } return d + (z ? 'Z' : ''); }
// a hand that is a little unsure: a box with its corners off true
function uk_hand(seed) { var r = SR(seed), j = function (a) { return (r() - 0.5) * 2 * a; }; return {r: r, j: j,
  q: function (x, y, w, h, a) { a = a == null ? 0.7 : a; return uk_pg([[x + j(a), y + j(a)], [x + w + j(a), y + j(a)], [x + w + j(a), y + h + j(a)], [x + j(a), y + h + j(a)]]); }}; }
// lettering, drawn with a pen on a 4 x 6 grid
function uk_word(s, x, y, h, gap) { var G = {A: 'M0 6L2 0L4 6M.8 4H3.2', E: 'M3.4 0H0V6H3.4M0 2.9H2.8', H: 'M0 0V6M4 0V6M0 2.9H4', L: 'M0 0V6H3.2', M: 'M0 6V0L2 3.6L4 0V6', N: 'M0 6V0L4 6V0', O: 'M2 0C.6 0 0 1.4 0 3C0 4.6 .6 6 2 6C3.4 6 4 4.6 4 3C4 1.4 3.4 0 2 0Z', P: 'M0 6V0H2C4.4 0 4.4 3.3 2 3.3H0', R: 'M0 6V0H2C4.4 0 4.4 3.2 2 3.2H0M2 3.2L4 6', S: 'M3.7 1C3.2 -.3 .3 -.4 .3 1.5C.3 3.3 3.8 2.7 3.8 4.5C3.8 6.4 .6 6.4 .1 4.9', T: 'M0 0H4M2 0V6', 1: 'M1 1.2L2.4 0V6', 2: 'M.2 1.4C.6 -.5 3.8 -.5 3.8 1.6C3.8 3 1.6 4.2 0 6H4'}, u = h / 6;
  return s.split('').map(function (k, i) { if (!G[k]) return ''; var ox = x + i * (4 + gap) * u; return G[k].replace(/([MLCHVZ])([^A-Z]*)/g, function (m, c, a) { var v = a.trim() ? a.trim().split(/\s+/).map(Number) : []; return c + v.map(function (n, q) { return n1(c === 'H' ? ox + n * u : c === 'V' ? y + n * u : q % 2 ? y + n * u : ox + n * u); }).join(' '); }); }).join(''); }

// ---------- six inks (and mustard once) ----------
var uk_C = {
  L: {sky: ['#A9C3C6', '#D6DDCF', '#F1E5CA'], cl: ['#F5ECD8', '#C9D2C8', '#87A1A8', '#6B8890'], hill: ['#A3B6AE', '#93A588', '#7E9264', '#657C52'], hs: ['#8FA59F', '#7C9174', '#667B50', '#4F6644'], wall: '#D9D0B2', sheep: '#F5ECD8',
    riv: '#B4C8C2', rivHi: '#E6E7D3', rivDk: '#86A3A4', st: ['#EADBB6', '#C3B591', '#8E927F'], slate: ['#7F9699', '#56707A', '#3B5661'], key: '#1E3B47', cream: ['#F4EAD2', '#E0D0AB', '#BCA981'],
    brick: ['#C27557', '#A95B42', '#82443A', '#D79A7A'], red: ['#C8352B', '#96252A', '#651A20', '#E05B45'], sage: ['#94A470', '#6E8257', '#4C6548'], flag: ['#1C3D86', '#C8352B', '#FBF5E4'], must: ['#E3A73E', '#B77D28', '#F4C869'], blue: ['#4E7685', '#335968', '#1E3B47'],
    gl: '#4C6E79', glHi: '#86A5A8', litw: '#F6DFA0', cur: '#E9DFC4', road: '#6C878C', roadDk: '#52707A', roadHi: '#A6BBB6', kerb: '#D7D2B8', pave: '#C2C3AC', paveLn: '#9DA491', paveHi: '#DEDDC6', sh: '#1E3B47', shO: 0.26, tar: '#7C8E8C', pud: '#D9DFCF', fox: '#C9793F', skin: '#E3B48E', cap: '#1E3B47', ink2: '#2E4C57', wood: '#8A5A3C', box: ['#CFC6A6', '#B3AB8C'], pan: '#FBF3DD'},
  D: {sky: ['#0A222B', '#14404B', '#3A6C70'], cl: ['#4B7D80', '#2B5B63', '#173F49', '#12343E'], hill: ['#2F626A', '#215058', '#194249', '#12343B'], hs: ['#28575F', '#1B454D', '#13363D', '#0D2930'], wall: '#4C7A7B', sheep: '#8FB0A8',
    riv: '#255863', rivHi: '#5E9391', rivDk: '#163F4A', st: ['#6F918B', '#436A6D', '#234B54'], slate: ['#26505B', '#173B46', '#0E2A33'], key: '#06171E', cream: ['#8FA596', '#5F7F7C', '#38585C'],
    brick: ['#6B4A42', '#4E3B3B', '#2F2E33', '#8A604E'], red: ['#A62D28', '#6A2025', '#3A181F', '#D25A3E'], sage: ['#46685A', '#2C4F4A', '#1A3A3A'], flag: ['#27509E', '#B5332C', '#CBD5C8'], must: ['#EFAA45', '#A86A2A', '#FFD684'], blue: ['#26525F', '#173C48', '#0B2630'],
    gl: '#0E2E39', glHi: '#2C5A64', litw: '#F2B352', cur: '#C98236', road: '#163943', roadDk: '#0E2B34', roadHi: '#2F5F68', kerb: '#456B6E', pave: '#22484F', paveLn: '#15363E', paveHi: '#3A666B', sh: '#04141A', shO: 0.4, tar: '#17363E', pud: '#2F6069', fox: '#A8693A', skin: '#C9966E', cap: '#8FA596', ink2: '#0E2831', wood: '#4F3A33', box: ['#F4BC5C', '#D08F3C'], pan: '#FFE9B4'}
};

// ---------- things that also move: lists of parts, the engine paints the very same lists. The bus faces left, wheels at y 0; we see its left side ----------
var uk_BUS = {len: 330, h: 206, w: [100, 252], r: 24}, uk_BUSm = [[0, 0], [0, -190], [30, -206], [310, -206], [330, -190], [330, 0]];
function uk_wheel(C, r) { var o = '', i, a; for (i = 0; i < 8; i++) { a = i / 8 * Math.PI * 2; o += uk_c(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, r * 0.06); }
  return [{d: uk_c(0, 0, r), f: C.key}, {d: uk_c(0, 0, r * 0.66), f: C.slate[1]}, {d: uk_c(0, 0, r * 0.58), f: C.cream[1]}, {d: 'M' + PT(0, -r * 0.58) + 'A' + n1(r * 0.58) + ' ' + n1(r * 0.58) + ' 0 0 1 ' + PT(0, r * 0.58) + 'Z', f: C.cream[2]}, {d: uk_c(0, 0, r * 0.24), f: C.red[0]}, {d: o, f: C.key}, {d: uk_c(0, 0, r * 0.09), f: C.key}]; }
// a box with round corners
function uk_rr(x, y, w, h, r) { return 'M' + PT(x + r, y) + 'h' + n1(w - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + r + 'v' + n1(h - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + -r + ' ' + r + 'h' + n1(2 * r - w) + 'a' + r + ' ' + r + ' 0 0 1 ' + -r + ' ' + -r + 'v' + n1(2 * r - h) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + -r + 'Z'; }
// the bus, our own: a full front with the driver behind the glass, doors at the front on the pavement side (the side we see), a closed back
function uk_bus(C, dk) {
  var L = [], F = function (d, f, o) { L.push({d: d, f: f, o: o}); }, T = function (d, s, w, o) { L.push({d: d, s: s, w: w, o: o}); }, H = uk_hand(41), r = C.red, k = C.key, g = dk ? C.litw : C.glHi;
  // underneath, the shell, its darker foot, the closed back turning away from the light
  F('M14 -34H316V-13H14Z', k); F('M2 -118L1 -42Q1 -26 12 -24H314Q329 -25 329.4 -42L329 -118Z', r[0]); F('M1 -47H329.4L329.4 -42Q329 -25 314 -24H12Q1 -26 1 -42Z', r[1]);
  F('M2 -118Q-1 -150 6 -182Q10 -202 34 -205Q160 -209 300 -205Q324 -203 328 -182Q332 -150 329 -118Z', r[0]); F('M10 -190Q16 -202 38 -204Q160 -208 298 -204Q318 -202 324 -190Q160 -196 10 -190Z', r[3]); F('M1 -132Q0 -124 2 -116H329L329.6 -132Z', r[1]);
  F('M320 -118H329L329.4 -42Q329 -25 314 -24H309Q321 -34 321 -60Z', r[1]); F('M64 -49H329.4V-46H64Z', C.cream[0]);
  F('M0.4 -143H330V-125H0.4Z', C.cream[0]); F('M306 -143H330V-125H306Z', C.cream[1]);
  // an advertisement: a cup of tea; the number over the doors
  F(H.q(96, -145, 122, 22), C.pan); F(H.q(99, -142.4, 116, 17), C.blue[1]); F('M146 -140H166Q166 -128 156 -128Q146 -128 146 -140Z', C.pan); T('M166 -138Q172 -138 170 -134Q168 -131 163 -131', C.pan, 2); F('M142 -127.6H170L167 -126H145Z', C.pan); F(H.q(106, -137, 28, 3) + H.q(110, -131, 20, 3) + H.q(180, -137, 28, 3) + H.q(180, -131, 21, 3), C.cream[2]);
  F(H.q(27, -142, 24, 16, 0.4), k); T(uk_word('12', 33, -138, 8, 1.8), C.pan, 1.7);
  // the front: a corner of windscreen, then two glass doors, the driver (a hare in a cap) at the wheel beyond them
  F('M3 -62L5.4 -106Q6 -111 10 -111H15V-62Z', r[2]); F('M5 -64L7.4 -105Q7.6 -109 11 -109H13.4V-64Z', g);
  F(uk_rr(17, -113, 46, 87, 4), r[2]); F('M20 -110H60V-29H20Z', dk ? C.box[1] : C.gl); F('M20 -110H60V-60H20Z', g); F('M20 -44H60V-36H20Z', dk ? C.wood : C.slate[1]); F('M20 -36H60V-29H20Z', dk ? C.box[0] : C.cream[2]);
  F('M22 -52V-66Q24 -75 32 -75Q42 -75 43 -62V-52Z', C.blue[1]); F('M22 -76Q21 -89 29 -91Q38 -91 38 -78Q34 -73 29 -73Q23 -73 22 -76Z', C.fox); F('M30.4 -90L33 -105L36 -104L35.4 -89ZM26 -90L26.8 -103.6L29.6 -104L30 -90Z', C.fox); F('M22 -88Q27 -96 36 -89L37 -86L19.6 -85Z', C.blue[2]); F(uk_e(25.6, -82.4, 1.2, 1.6), k); T('M20.6 -54L27 -66M22 -60L32 -62', k, 2);
  F('M38.4 -111H41.6V-28H38.4Z', r[0]); F('M20 -58H60V-55.4H20Z', r[0]); T('M44.6 -88V-64', C.must[1], 2.2); F('M20 -110H60V-106.6H20Z', dk ? C.cur : C.ink2, 0.7); T('M17.6 -112V-29', r[3], 1.6);
  // windows with round corners: five below, six above, each with somebody else in it (or nobody)
  var lw = [[70, 45], [121, 45], [172, 45], [223, 45], [274, 44]], uw = [[8, 44], [60, 46], [112, 46], [164, 46], [216, 46], [268, 52]];
  lw.forEach(function (w) { F(uk_rr(w[0] - 2, -110, w[1] + 4, 47, 6), r[2]); F(uk_rr(w[0], -108, w[1], 43, 5), g); F('M' + PT(w[0] + 1, -105) + 'q1 -3 4 -3h' + (w[1] - 10) + 'q3 0 4 3v2h' + (2 - w[1]) + 'Z', dk ? C.cur : C.gl, 0.8); });
  uw.forEach(function (w, j) { F(j === 5 ? 'M266 -183Q266 -188 271 -188H306Q318 -187 321 -175L323 -148H271Q266 -148 266 -153Z' : j ? uk_rr(w[0] - 2, -188, w[1] + 4, 40, 6) : 'M4 -148L7 -181Q8 -188 14 -188H49Q54 -188 54 -183V-153Q54 -148 49 -148Z', r[2]); F(j === 5 ? 'M268 -182Q268 -186 272 -186H306Q316 -185 319 -174L321 -150H272Q268 -150 268 -154Z' : j ? uk_rr(w[0], -186, w[1], 36, 5) : 'M7 -150L10 -180Q11 -186 15 -186H48Q52 -186 52 -182V-154Q52 -150 48 -150Z', g); });
  // the steamed-up window with a round hole wiped in it, a cat looking out
  F(uk_rr(164.6, -185.6, 45, 35.2, 5), dk ? '#F9D48C' : '#DDE3D6'); F('M176 -164Q174 -176 187 -177Q200 -176 199 -165Q198 -155 187 -155Q177 -155 176 -164Z', dk ? C.box[1] : C.gl); F('M179 -157Q178 -170 188 -171Q198 -170 197 -157Q188 -153 179 -157Z', C.cream[1]); F(uk_e(185, -164, 1.7, 2.2) + uk_e(192, -164, 1.7, 2.2), k); F('M181 -168L181 -176L187 -170ZM190 -171L195 -175L196 -167Z', C.cream[1]);
  // the others: a sheep, a badger with a paper, a heron upstairs; a mole, a cat in a scarf and a duck below
  F('M122 -150Q120 -170 134 -171Q149 -170 149 -150Z', C.sheep); F('M126 -160Q126 -167 133 -167Q140 -167 139 -159Q138 -152 132 -152Q126 -152 126 -160Z', k); F('M125 -163L119 -161L125 -158Z', k);
  F('M26 -150Q27 -159 37 -159Q48 -159 49 -150Z', C.blue[1]); F('M26 -163Q26 -175 37 -176Q48 -175 48 -163Q46 -156 37 -155.4Q28 -156 26 -163Z', C.cream[0]); F('M29.4 -173L34 -175.6L33 -158L29 -160ZM40 -175.6L44.6 -173L45 -160L41 -158Z', k); F('M25.6 -170Q24 -176 29 -175.6ZM45 -175.6Q50 -176 48.4 -170Z', k); F(uk_e(37, -158.6, 2.4, 1.7), k); F(H.q(10, -163, 13, 13), C.cream[0]); T('M12 -160H20M12 -157H20M12 -154H18', C.slate[0], 1);
  F('M278 -150Q277 -176 285 -178Q292 -177 292 -150Z', C.slate[1]); F('M284 -178L268.6 -171L283 -172Z', C.must[1]);
  F('M129 -65Q127 -85 140 -86Q153 -85 153 -65Z', k); F('M132 -75L123 -72L132 -70Z', C.brick[3]); F('M231 -65Q230 -83 240 -84Q251 -83 251 -65Z', C.cream[2]); F('M232 -79L231 -90L239 -84ZM243 -84L250 -90L249 -78Z', C.cream[2]); F('M231 -73H250V-65H231Z', C.red[1]);
  F('M289 -65Q288 -72 292 -77Q287 -81 289 -87Q293 -93 299 -90Q304 -86 301 -78Q306 -73 306 -65Z', C.pan); F('M289.6 -86L281 -83.6Q284 -80.6 290 -81.4Z', C.must[1]); F(uk_e(293, -86, 1.3, 1.6), k);
  // bars, seams, the engine's louvres and a tail lamp at the back
  T('M70 -98H115M121 -98H166M172 -98H217M223 -98H268M274 -98H318M60 -176H106M112 -176H158M164 -176H210M216 -176H262', r[1], 1.8); T('M292 -41H314M292 -36.6H314M292 -32.2H312', r[2], 2); F(H.q(166, -42, 14, 10), r[2]); F(uk_rr(322.4, -60, 5, 10, 2), C.must[0]);
  // mirror, headlamp, bumpers
  T('M8 -113L-4 -116V-109', k, 2.2); F(uk_rr(-7.4, -111, 6.6, 18, 2), k); F(uk_c(5.4, -48, 5.4), C.cream[1]); F(uk_c(5, -48, 3.8), dk ? C.pan : C.cream[0]); F(uk_rr(-3, -34, 20, 9, 3) + uk_rr(311, -34, 22, 9, 3), k);
  uk_BUS.w.forEach(function (c) { F('M' + (c - 31) + ' -18Q' + (c - 30) + ' -52 ' + c + ' -52Q' + (c + 30) + ' -52 ' + (c + 31) + ' -18Z', k); });
  T('M69 -20Q70 -53 100 -53Q130 -53 131 -20', r[3], 3); T('M221 -20Q222 -53 252 -53Q282 -53 283 -20', r[2], 2.4);
  return L;
}
// a river launch, facing right, water at y 0
function uk_boat(C, dk) { var L = [], F = function (d, f) { L.push({d: d, f: f}); }, g = dk ? C.litw : C.glHi;
  F('M-56 -12L62 -15L50 3H-46Z', C.blue[2]); F('M-56 -12L62 -15L60.6 -11.6L-54.6 -8.6Z', C.red[0]); F('M-40 -13V-31H30L36 -14Z', C.cream[0]); F('M-40 -13V-19L34 -20L36 -14Z', C.cream[1]); F('M-36 -28H-24V-20H-36ZM-20 -28H-8V-20.4H-20ZM-4 -28H8V-20.6H-4ZM12 -28H26L29 -21H12Z', g); F('M-45 -34L34 -35L37 -31L-45 -30Z', C.blue[1]); F('M-28 -34H-17V-48H-28Z', C.red[0]); F('M-28 -44H-17V-48H-28Z', C.key); L.push({d: 'M56 -14V-30M-54 -12V-26', s: C.key, w: 1.6}); F('M-54 -26L-68 -23.4L-54 -20Z', C.red[0]);
  F('M41.2 -13.6L41.6 -21.4Q42.4 -25 46 -25Q49.6 -24.8 50 -21L50.6 -14.2Z', C.brick[1]); F('M44.8 -26H48V-23.6H44.8Z', C.skin); F('M43 -29Q43 -32 46.4 -32Q49.8 -32 49.8 -29.4L51.4 -27.6L49.8 -27.2Q49.6 -24.8 46.8 -24.8Q43 -25 43 -29Z', C.skin); F('M42.4 -28.8Q42 -34 46.6 -34Q50.2 -33.8 50.4 -30.8L53.8 -30L53.6 -28.8Z', C.cap); L.push({d: 'M53.2 -21.6V-14.6', s: C.key, w: 1.5}); F('M44.6 -22.6L47.4 -22.8L49 -19.6L53.4 -19.8V-17.6L47.4 -17.2Z', C.brick[2]); return L; }
// one leaf of the bridge: hinge at 0,0, reaching right
function uk_leaf(C) { return [{d: 'M-4 -5L78 -3V2L60 4L0 13Z', f: C.st[2]}, {d: 'M-4 -6L78 -4V-1L-4 -2Z', f: C.red[0]}, {d: 'M2 10L14 0L26 8L38 0L50 5L60 0', s: C.key, w: 1.4}, {d: 'M2 -6V-13M20 -6V-12.6M38 -5.4V-12M56 -5V-11.6M74 -4.4V-11M2 -12.6L76 -10.6', s: C.key, w: 1.1}]; }
// an umbrella from behind, rib tips at y 0, 100 to each side; three tones
function uk_umb(c, k) { return [{d: 'M-100 6C-98 -40 -56 -70 2 -71C56 -70 97 -38 100 8Q82 -7 62 9Q42 -4 20 13Q-4 -2 -24 12Q-44 -5 -64 9Q-84 -6 -100 6Z', f: c[0]},
  {d: 'M2 -71C56 -70 97 -38 100 8Q82 -7 62 9Q56 -44 2 -71Z', f: c[1]}, {d: 'M2 -71C-20 -48 -28 -18 -24 12Q-44 -5 -64 9Q-54 -46 2 -71Z', f: c[1], o: 0.55}, {d: 'M2 -71C-54 -46 -64 -20 -64 9M2 -71C-22 -46 -26 -18 -24 12M2 -71C16 -46 22 -14 20 13M2 -71C54 -44 60 -16 62 9', s: c[2], w: 1.6}, {d: 'M0.6 -84H3.8L4.6 -69H-0.4Z', f: k}]; }
function uk_umbC(C) { return [[C.red[0], C.red[1], C.red[2]], [C.cream[0], C.cream[1], C.cream[2]], [C.blue[1], C.blue[2], C.key], [C.sage[1], C.sage[2], C.key], [C.must[0], C.must[1], C.wood]]; }

// ---------- the terrace: each house drawn from its own bottom left corner, y up. K collects what the engine needs (windows, chimneys) ----------
function uk_win(q, x, y, w, h, o) { // a sash window: o.b panes across, o.l lit, o.c curtains (1 drawn back, 2 a blind half down), o.t trim
  var p = q.p, C = q.C, H = q.H, i, d = '', gx = x + 3, gy = y + 3, gw = w - 6, gh = h - 6, lit = q.dk && o.l;
  p.f(H.q(x, y, w, h, 0.6), o.t || C.cream[0]).f(H.q(gx + 0.8, gy + 0.6, gw, gh, 0.4), lit ? C.litw : C.gl); if (!lit) p.f('M' + PT(gx + 0.8, gy + 0.6) + 'h' + n1(gw) + 'v' + n1(gh * 0.34) + 'L' + PT(gx + 4, gy + gh * 0.2) + 'V' + n1(gy + gh * 0.8) + 'L' + PT(gx + 0.8, gy + gh) + 'Z', C.ink2);
  if (o.c === 1) p.f('M' + PT(gx, gy) + 'h' + n1(gw * 0.42) + 'Q' + PT(gx + gw * 0.36, gy + gh * 0.6) + ' ' + PT(gx + 2, gy + gh * 0.86) + 'L' + PT(gx, gy + gh) + 'ZM' + PT(gx + gw, gy) + 'h' + n1(-gw * 0.4) + 'Q' + PT(gx + gw * 0.7, gy + gh * 0.55) + ' ' + PT(gx + gw - 1.4, gy + gh * 0.84) + 'L' + PT(gx + gw, gy + gh) + 'Z', C.cur);
  if (o.c === 2) p.f(H.q(gx, gy, gw, gh * (o.d || 0.45), 0.8), C.cur);
  if (o.in) o.in(gx, gy, gw, gh);
  for (i = 1; i < (o.b || 2); i++) d += seg(gx + gw * i / (o.b || 2), gy, gx + gw * i / (o.b || 2), gy + gh); if (o.b > 2) d += seg(gx, gy + gh * 0.25, gx + gw, gy + gh * 0.25) + seg(gx, gy + gh * 0.76, gx + gw, gy + gh * 0.76);
  p.s(d, o.t || C.cream[0], 1.3).s(seg(gx, gy + gh * 0.5, gx + gw, gy + gh * 0.5), o.t || C.cream[0], 2.4).f(H.q(x - 3, y + h, w + 6, 4, 0.5), C.cream[1]).f(uk_pg([[x - 1, y + h + 4], [x + w + 5, y + h + 4], [x + w + 3, y + h + 7], [x + 2, y + h + 7]]), C.sh, C.shO);
  q.K.wn.push([q.x + gx, q.y + gy, gw, gh, o.b || 2, lit ? 1 : 0]); }
function uk_stack(q, x, y, w, h, pots) { // a chimney stack: brick, a cap, clay pots (pots: [offset, height, lean]); light from the left
  var p = q.p, C = q.C, H = q.H; p.f(uk_pg([[x, y + 14], [x, y - h], [x + w, y - h], [x + w, y + 14]]), C.brick[1]).f(uk_pg([[x + w * 0.62, y + 14], [x + w * 0.62, y - h], [x + w, y - h], [x + w, y + 14]]), C.brick[2]).f(H.q(x - 3, y - h - 5, w + 6, 6, 0.6), C.brick[3]).f(H.q(x + w * 0.62, y - h - 5, w * 0.38 + 3, 6, 0.3), C.brick[1]).f(H.q(x - 1, y - h + 6, w + 2, 3, 0.4), C.brick[2]);
  pots.forEach(function (t) { var a = x + t[0], b = y - h - 4, e = t[2] || 0; p.f(uk_pg([[a - 4, b], [a - 3 + e, b - t[1]], [a + 3.4 + e, b - t[1]], [a + 4.4, b]]), C.brick[0]).f(uk_pg([[a + 1, b], [a + 1 + e, b - t[1]], [a + 3.4 + e, b - t[1]], [a + 4.4, b]]), C.brick[2]).f(uk_pg([[a - 4.6 + e, b - t[1]], [a - 4.4 + e, b - t[1] - 3.4], [a + 4.8 + e, b - t[1] - 3], [a + 4.6 + e, b - t[1] + 0.6]]), C.brick[3]); q.K.ch.push([q.x + a + e, q.y + b - t[1] - 4]); }); }
function uk_roof(q, w, y, h, l, r, seed) { // slates: one flat tone, a lit edge, some courses and a few odd slates
  var p = q.p, C = q.C, H = uk_hand(seed), i, d = '', k, x; p.f(uk_pg([[-5, y + 3], [l, y - h], [w - r, y - h + H.j(2)], [w + 5, y + 3]]), C.slate[1]); for (i = 1; i < 5; i++) { var t = i / 5, yy = y - h * t; x = lerp(0, l, t) + 4 + H.r() * 20; while (x < w - r * t - 14) { k = 8 + H.r() * 34; d += seg(x, yy, Math.min(w - r * t - 4, x + k), yy + H.j(0.5)); x += k + 8 + H.r() * 40; } }
  p.s(d, C.slate[2], 1.4).f(H.q(l + (w - l - r) * 0.56, y - h * 0.56, 9, h * 0.17) + H.q(l + (w - l - r) * 0.56 + 11, y - h * 0.56, 7, h * 0.17) + H.q(l + (w - l - r) * 0.3, y - h * 0.8, 8, h * 0.18), C.slate[0]).f(H.q(l - 2, y - h - 3, w - r - l + 4, 4.4, 0.8), C.brick[1]); }
function uk_courses(q, x0, y0, x1, y1, n, seed, no) { var H = uk_hand(seed), a = '', b = '', i, x, y; for (i = 0; i < n; i++) { x = x0 + H.r() * (x1 - x0 - 12); y = y0 + Math.round(H.r() * (y1 - y0) / 5) * 5; if (no.some(function (r) { return x + 14 > r[0] && x < r[1] && y + 4 > r[2] && y - 2 < r[3]; })) continue; if (i % 3) a += H.q(x, y, 7 + H.r() * 5, 3, 0.4); else b += H.q(x, y, 8, 3, 0.4); } q.p.f(a, q.C.brick[1]).f(b, q.C.brick[3]); }

// the tea room: red brick over a sage shopfront, a striped awning, a brown teapot and a cake stand in the window
function uk_tea(q) { var p = q.p, C = q.C, H = q.H, dk = q.dk, i, d, e, w = 190;
  uk_stack(q, 10, -272, 40, 44, [[7, 13], [17, 17, 0], [27, 12], [36, 15, 3]]);
  p.f(uk_pg([[0, 6], [0, -232], [w, -232], [w, 6]]), C.brick[0]); uk_courses(q, 2, -226, w - 2, -134, 34, 5, [[18, 56, -208, -140], [80, 116, -208, -140], [138, 176, -208, -140]]);
  uk_roof(q, w, -230, 44, 8, 5, 12); p.f(H.q(-3, -233, w + 6, 6, 0.6), C.cream[1]).f(uk_pg([[0, -227], [w, -227], [w, -221], [0, -217]]), C.sh, C.shO);
  // the dormer
  p.f(uk_pg([[106, -230], [106, -262], [122, -276], [140, -262], [140, -230]]), C.cream[1]).f(uk_pg([[101, -258], [122, -280], [146, -258], [143, -255], [122, -273], [104, -255]]), C.slate[2]); uk_win(q, 111, -258, 23, 26, {b: 2, l: 0, c: 1}); p.f(uk_pg([[140, -230], [140, -258], [152, -234], [152, -230]]), C.sh, C.shO);
  uk_win(q, 20, -206, 33, 60, {b: 3, l: 1, c: 1}); uk_win(q, 82, -206, 32, 60, {b: 3, l: 0, c: 2, d: 0.62}); uk_win(q, 141, -206, 33, 60, {b: 3, l: 1, c: 1});
  // geraniums in the box under the right hand window
  p.f(H.q(139, -146, 38, 9), C.sage[2]).f('M138 -146C139 -153 145 -155 149 -151C152 -158 159 -156 161 -151C165 -156 172 -154 173 -150L179 -146Z', C.sage[0]).f('M142 -152l5 -4l3 4l-4 3ZM155 -156l5 -2l2 5l-6 1ZM166 -154l5 -1l1 4l-5 2Z', C.red[0]);
  // the shopfront
  p.f(H.q(0, -134, w, 140, 0.4), C.sage[1]).f(H.q(-2, -136, w + 4, 6, 0.6), C.sage[0]).f(H.q(6, -127, w - 12, 20, 0.6), C.sage[2]).s(uk_word('TEA ROOMS', 49, -122.6, 11, 1.9), C.pan, 2.1).f(H.q(0, -106, 7, 112, 0.4) + H.q(w - 7, -106, 7, 112, 0.4), C.sage[0]);
  d = H.q(12, -84, 114, 66, 0.4); p.f(H.q(9, -87, 120, 72, 0.6), C.cream[0]).f(d, dk ? C.litw : C.ink2); q.K.wn.push([q.x + 12, q.y - 58, 114, 40, 0, dk ? 1 : 0]);
  p.f('M12 -46H126V-18H12Z', dk ? C.box[1] : C.blue[1]);
  // what's in it: net curtain, the cake stand, the brown teapot, cups, a pile of scones
  p.f('M12 -26H126V-18H12Z', C.cream[1]); var tk = dk ? C.wood : C.cream[0], t2 = dk ? C.brick[2] : C.cream[2];
  p.s('M38 -27V-62', t2, 1.8).f('M20 -29H56L52 -26H24ZM25 -42H51L48 -39.4H28ZM30 -54H46L44 -51.6H32Z', tk).f('M22 -29Q22 -35 27 -35Q31 -35 31 -29ZM33 -29V-34H41V-29ZM43 -29Q44 -36 48.6 -35Q53 -34 53 -29ZM27 -42Q28 -47 32 -47Q36 -46 36 -42ZM40 -42V-47H48V-42ZM34 -54Q35 -60 38 -60Q42 -59 42 -54Z', C.brick[3]).f('M33 -34H41V-32H33ZM40 -47H48V-45H40ZM36.6 -61.6L39.6 -62L39 -59.4Z', C.red[0]);
  p.f('M72 -27Q64 -30 65 -40Q67 -50 80 -50Q93 -50 95 -40Q96 -30 88 -27Z', dk ? '#3E2A26' : C.wood).f('M94 -38Q99 -40 100 -47L104 -48Q104 -36 94 -31ZM66 -44Q57 -46 57 -39Q57 -32 67 -31V-34Q61 -34 61 -39Q61 -42 66 -41Z', dk ? '#3E2A26' : C.wood).f('M72 -49.6Q80 -55 88 -49.6ZM77.6 -54.6H82.4V-52H77.6Z', dk ? '#3E2A26' : C.brick[2]).f('M70 -42Q71 -46 76 -47L75 -43Q72 -41 72 -37Z', C.brick[3]);
  p.f('M106 -26V-31H118V-26ZM108 -31.6V-36H120V-31.6ZM107 -37V-41H117V-37Z', C.pan).f('M104 -20H122L120 -26H106Z', t2);
  q.K.steam = [q.x + 104, q.y - 48];
  p.s('M69 -84V-18', C.cream[0], 2);
  // stallriser, door with a shade, step, milk
  p.f(H.q(8, -15, 122, 17), C.sage[2]).f(H.q(14, -12, 50, 11) + H.q(72, -12, 50, 11), C.sage[1]);
  p.f(H.q(138, -96, 42, 100, 0.5), C.cream[1]).f(H.q(142, -92, 34, 94, 0.4), C.red[0]).f(H.q(147, -84, 24, 48, 0.4), dk ? C.litw : C.gl).f(H.q(147, -84, 24, 17, 0.6), C.cur).f(H.q(147, -30, 24, 24, 0.5), C.red[1]).f(uk_c(172, -40, 1.8), C.must[2]).f(H.q(153, -60, 13, 8, 0.6), C.pan).s('M159 -68L154 -60M159 -68L165 -60', C.key, 0.9); q.K.wn.push([q.x + 147, q.y - 67, 24, 31, 0, dk ? 1 : 0]);
  p.f(H.q(134, 1, 48, 7, 0.4), C.st[0]);
  // the awning, its shadow on the glass
  p.f('M10 -84H182L184 -62L128 -66L10 -60Z', C.sh, dk ? 0.3 : 0.42);
  d = ''; e = ''; for (i = 0; i < 12; i++) { var a = 4 + i * 15.2, b = -3 + i * 16.4 + H.j(0.8), n = b + 16.4; if (i % 2) d += uk_pg([[a, -106], [a + 15.2, -106], [n, -74], [b, -74]]); (i % 2 ? function (s) { d += s; } : function (s) { e += s; })('M' + PT(b, -74.4) + 'H' + n1(n) + 'V' + n1(-66 + H.j(0.8)) + 'Q' + PT((b + n) / 2, -58 + H.j(1.6)) + ' ' + PT(b, -66 + H.j(0.8)) + 'Z'); }
  p.f('M3 -106H187L194.6 -74H-3.6Z', C.cream[0]).f(d, C.red[0]).f(e, C.cream[1]).f('M140 -106H187L194.6 -74H150Z', C.sh, 0.12).s('M-3 -74H194', C.sh, 1.4, 0.35); }

// the stucco house: a canted bay, a petrol door, the cat upstairs
function uk_stucco(q, o) { var p = q.p, C = q.C, H = q.H, w = 118, W = o.wall || C.cream, D = o.door || C.blue, bw = function (y, h, l) { // a canted bay's three lights
    p.f(uk_pg([[12, y], [24, y], [24, y + h], [12, y + h]]), W[1]).f(H.q(24, y, 34, h, 0.3), W[0]).f(uk_pg([[58, y], [70, y], [70, y + h], [58, y + h]]), W[2]); uk_win(q, 25.5, y + 5, 31, h - 12, {b: 2, l: l, c: 1}); [[14, 9], [60, 8]].forEach(function (s, j) { p.f(uk_pg([[s[0], y + 7], [s[0] + s[1], y + 5.4], [s[0] + s[1], y + h - 7], [s[0], y + h - 6]]), q.dk && l ? C.litw : j ? C.ink2 : C.gl).s('M' + PT(s[0], y + h / 2) + 'H' + (s[0] + s[1]), W[0], 2); q.K.wn.push([q.x + s[0], q.y + y + 6.4, s[1], h - 13, 1, q.dk && l ? 1 : 0]); }); };
  p.f(uk_pg([[0, 8], [0, -186], [w, -186], [w, 8]]), W[0]); uk_roof(q, w, -186, 46, 4, 4, o.seed || 31);
  // a wide dormer with its cheeks hung in slate
  p.f(uk_pg([[30, -192], [30, -222], [72, -224], [72, -192]]), W[1]).f(uk_pg([[26, -221], [76, -224], [77, -229], [25, -226]]), C.slate[2]); uk_win(q, 35, -219, 31, 27, {b: 3, l: 0, c: 2, d: 0.3}); p.f(uk_pg([[72, -192], [72, -221], [84, -192]]), C.sh, C.shO);
  p.f(H.q(-2, -191, w + 4, 8, 0.6), W[1]).f(uk_pg([[0, -183], [w, -183], [w, -177], [0, -174]]), C.sh, C.shO).f(H.q(0, -104, w, 4, 0.6), W[1]);
  bw(-168, 66, 1); bw(-88, 78, o.lo || 0); p.f(uk_pg([[8, -168], [22, -176], [60, -176], [74, -168]]), C.slate[2]).f(H.q(10, -103, 62, 15, 0.4), W[1]).f(uk_pg([[58, -103], [72, -103], [72, -88], [58, -88]]), W[2]).f(uk_pg([[12, -10], [70, -10], [70, 8], [12, 8]]), W[1]).f(uk_pg([[58, -10], [70, -10], [70, 8], [58, 8]]), W[2]).f(uk_pg([[70, -168], [82, -150], [82, 8], [70, 8]]), C.sh, C.shO);
  // the small window over the door, and the cat in it with the net pushed aside
  uk_win(q, 86, -160, 24, 40, {b: 1, l: 1, c: 0, in: function (x, y, a, b) { p.f('M' + PT(x, y) + 'h' + n1(a) + 'v' + n1(b * 0.3) + 'Q' + PT(x + a * 0.5, y + b * 0.42) + ' ' + PT(x, y + b * 0.9) + 'Z', C.cur); if (o.cat) { q.K.cat = [q.x + x + 11, q.y + y + b]; p.f('M' + PT(x + 5, y + b) + 'q-1 -13 5 -15l-1 -7l4 3l4 -3l0 7q6 4 4 15Z', C.key).f(uk_e(x + 10.6, y + b - 16, 1, 1.3) + uk_e(x + 14.6, y + b - 16, 1, 1.3), C.must[2]); } }});
  // door, fanlight, hood on brackets, steps, a letterbox
  p.f(H.q(82, -86, 33, 94, 0.5), W[1]).f(H.q(86, -68, 25, 70, 0.4), D[0]).f(H.q(86, -84, 25, 13, 0.3), q.dk ? C.litw : C.gl).s('M98.5 -71V-84M98.5 -71L89 -83M98.5 -71L108 -83', W[0], 1.3).f(H.q(89, -64, 8, 27, 0.4) + H.q(100, -64, 8, 27, 0.4) + H.q(89, -24, 8, 21, 0.4) + H.q(100, -24, 8, 21, 0.4), D[1]).f(uk_c(98.5, -47, 2.6) + H.q(94.5, -33, 8, 3, 0.2), C.must[2]).f(uk_pg([[79, -90], [118, -91], [115, -85], [82, -84]]), C.slate[2]).f(H.q(80, 1, 38, 7, 0.4), C.st[0]);
  p.s('M' + (w - 2) + ' -184V6', C.slate[1], 2.6).f(H.q(w - 6, -188, 8, 7, 0.4), C.slate[1]); }

// the tall brick house: one window bricked up long ago, a door that needs paint, milk on the step, an aerial
function uk_tall(q, o) { var p = q.p, C = q.C, H = q.H, w = 106, B = o.b || C.brick;
  uk_stack(q, 60, -300, 38, 40, [[8, 14], [19, 11], [30, 16, 5]]);
  p.f(uk_pg([[0, 10], [0, -266], [w, -266], [w, 10]]), B[1]); uk_courses({p: p, C: {brick: [0, B[0], 0, B[2]]}}, 2, -258, w - 2, -4, 44, o.seed || 77, [[10, 42, -250, -8], [56, 100, -250, -20]]);
  uk_roof(q, w, -265, 40, 6, 6, o.seed || 8);
  p.f(H.q(-2, -271, w + 4, 8, 0.5), C.cream[1]).f(uk_pg([[0, -263], [w, -263], [w, -256], [0, -253]]), C.sh, C.shO);
  uk_win(q, 58, -246, 34, 46, {b: 3, l: 1, c: 1}); uk_win(q, 12, -180, 32, 58, {b: 3, l: 1, c: 2, d: 0.2}); uk_win(q, 58, -180, 34, 58, {b: 3, l: 0, c: 1});
  // the blind window
  p.f(H.q(11, -247, 33, 48, 0.5), B[2]).f(H.q(13.6, -244, 29, 43, 0.4), B[0]).s('M14 -236H42M14 -228H42M14 -220H42M14 -212H42M14 -205H42M24 -244V-236M33 -236V-228M22 -228V-220M34 -220V-212M25 -212V-205', B[1], 1.2).f(H.q(8, -199, 39, 4, 0.5), C.cream[1]);
  [[58, 34, -246], [12, 32, -180], [58, 34, -180], [12, 32, -247]].forEach(function (l) { p.f(uk_pg([[l[0] - 4, l[2] - 1], [l[0] - 6, l[2] - 9], [l[0] + l[1] + 6, l[2] - 9.6], [l[0] + l[1] + 4, l[2] - 1]]), C.cream[1]); });
  p.f(H.q(0, -112, w, 5, 0.6), C.cream[1]);
  uk_win(q, 56, -92, 40, 58, {b: 3, l: 0, c: 2, d: 0.5}); p.f(H.q(52, -30, 48, 40, 0.3), B[2], 0.5);
  // the door: green paint gone in flakes
  p.f(H.q(8, -100, 38, 110, 0.5), C.cream[1]).f(H.q(13, -78, 28, 82, 0.4), C.sage[1]).f(H.q(13, -96, 28, 15, 0.3), q.dk ? C.litw : C.gl).f(H.q(16.6, -73, 9, 28, 0.4) + H.q(29, -73, 9, 28, 0.4) + H.q(16.6, -30, 21, 26, 0.4), C.sage[2]).f('M14 -20l5 -4l3 5l-2 7l3 6l-5 8l-4 -3ZM30 -10l5 -3l5 4v10l-8 1ZM34 -60l4 2l-1 7l-4 -3ZM18 -38l5 1l-2 4l-4 -1ZM36 -34l4 -2v8l-3 -1Z', C.cream[2]).f('M15 -12l4 -2l-1 9l-3 1ZM33 -5l4 -1l0 6l-4 0Z', C.wood).f(uk_c(36, -39, 1.8) + H.q(22, -37, 9, 3, 0.2), C.must[1]).s('M27 -81V-96', C.cream[1], 1.4).f(H.q(6, 3, 42, 8, 0.4), C.st[0]);
  // two bottles of milk; the tit has been at one of them
  p.f('M44 3V-7L46 -10V-13H49V-10L51 -7V3ZM52 5V-5L54 -8V-11H57V-8L59 -5V5Z', C.pan).f('M46 -13H49V-11.4H46Z', C.red[0]).f('M54 -11L57 -12.6L58 -11Z', C.slate[0]);
  p.s('M4 -262V8', C.slate[2], 2.8).f(H.q(0, -266, 9, 8, 0.4), C.slate[2]).s('M4 -140L10 -132', C.slate[2], 2.4);
  // the aerial, not quite straight
  p.s('M92 -300L89 -350M70 -346L106 -352M74 -339V-354M88 -342V-358M101 -345V-360', C.key, 1.6); }

// the pub on the corner: gable end to the street, petrol and cream, its clock, its sign with a hare on it over the river side
function uk_pub(q, o) { var p = q.p, C = q.C, H = q.H, dk = q.dk, w = 150, i;
  uk_stack(q, 100, -214, 26, 52, [[7, 13], [19, 15, -2]]);
  p.f(uk_pg([[0, 6], [0, -160], [75, -246], [w, -160], [w, 6]]), C.cream[0]);
  // timbers under the gable: a tie beam, king post, two braces
  p.s('M4 -157H146M75 -157V-232M38 -157L62 -196M112 -157L88 -196', C.blue[2], 6);
  p.f(uk_c(75, -188, 21), C.blue[2]).f(uk_c(75, -188, 17.4), dk ? C.pan : C.cream[0]); for (i = 0; i < 12; i++) { var a = i * Math.PI / 6; p.s(seg(75 + Math.sin(a) * (i % 3 ? 14 : 12), -188 - Math.cos(a) * (i % 3 ? 14 : 12), 75 + Math.sin(a) * 15.6, -188 - Math.cos(a) * 15.6), C.key, i % 3 ? 1.3 : 2.2); }
  q.K.clock = [q.x + 75, q.y - 188, 17.4];
  // barge boards: they sag a little
  p.f('M-9 -152Q36 -200 74 -256L82 -250Q44 -198 -3 -146Z', C.blue[1]).f('M159 -152Q116 -198 76 -256L69 -249Q106 -196 153 -146Z', C.blue[2]).f('M-3 -146Q40 -194 75 -243Q40 -186 2 -140Z', C.sh, C.shO);
  uk_win(q, 16, -138, 36, 50, {b: 3, l: 1, c: 1}); uk_win(q, 60, -138, 32, 50, {b: 3, l: 0, c: 2, d: 0.35}); uk_win(q, 100, -138, 36, 50, {b: 3, l: 1, c: 1});
  // the pub front
  p.f(H.q(0, -80, w, 86, 0.4), C.blue[1]).f(H.q(-3, -84, w + 6, 8, 0.6), C.blue[0]).f(H.q(6, -72, w - 12, 13, 0.5), C.blue[2]).s('M10 -65.6H140', C.must[1], 1.6);
  [[8, 44], [98, 44]].forEach(function (s, j) { p.f(H.q(s[0] - 2, -56, s[1] + 4, 40, 0.4), C.blue[2]).f(H.q(s[0], -54, s[1], 36, 0.4), dk ? C.litw : C.gl).f(H.q(s[0], -36, s[1], 18, 0.4), dk ? C.cur : C.glHi).s(seg(s[0] + s[1] / 2, -54, s[0] + s[1] / 2, -18), C.blue[0], 2).f('M' + PT(s[0] + s[1] * 0.25 - 5, -27) + 'l5 -6l5 6l-5 6ZM' + PT(s[0] + s[1] * 0.75 - 5, -27) + 'l5 -6l5 6l-5 6Z', dk ? C.litw : C.cream[1]); q.K.wn.push([q.x + s[0], q.y - 54, s[1], 36, 2, dk ? 1 : 0]); });
  p.f(H.q(60, -56, 30, 62, 0.4), C.blue[2]).f(H.q(62, -53, 12.6, 56, 0.3) + H.q(75.6, -53, 12.6, 56, 0.3), C.red[1]).f(H.q(64, -50, 8.4, 22, 0.3) + H.q(78, -50, 8.4, 22, 0.3), dk ? C.litw : C.glHi).f(uk_r(72, -24, 1.6, 8) + uk_r(76.6, -24, 1.6, 8), C.must[2]).f(H.q(56, 2, 38, 6, 0.4), C.st[0]).f(H.q(2, -14, 54, 20, 0.3) + H.q(94, -14, 54, 20, 0.3), C.blue[2]);
  p.f(uk_pg([[0, -160], [10, -152], [6, -84], [0, -84]]), C.sh, C.shO); }
// the pub sign's post, standing at 0,0; the sign itself hangs from 0,0
function uk_post(C) { return [{d: 'M-3.4 5L-2.6 -246H2.4L3.4 5Z', f: C.blue[2]}, {d: 'M-3.4 5L-2.6 -246H-0.6V5Z', f: C.blue[0]}, {d: 'M0 -238H43M2 -214Q13 -218 15 -237', s: C.blue[2], w: 3}, {d: uk_c(0, -249, 4), f: C.must[1]}]; }
function uk_sign(C, dk) { return [{d: 'M-13 -6V2M13 -6V2', s: C.key, w: 1.8}, {d: 'M-20 1L19 0L20 46Q0 53 -20 47Z', f: C.blue[2]}, {d: 'M-17 4L16 3L17 43.6Q0 49 -17 44Z', f: C.blue[0]}, {d: uk_c(5, 16, 9), f: C.cream[0]}, {d: 'M-17 38Q-4 32 17 37V43.6Q0 49 -17 44Z', f: C.sage[2]}, {d: 'M-11 39Q-13 30 -5 27Q0 25 3 28Q3 22 8 21Q7 12 10 8Q12 14 10.6 20Q12 13 15.6 11Q15 18 12.4 22Q15 25 13 28L9 30Q10 35 9 40L6 40L5 34L-1 35L2 40H-5L-7 36L-8 40Z', f: C.key}]; }

// ---------- the telephone box, our own: a flat roof in two steps, two columns of four big round-cornered panes, a plain sign; its front 0..176, its left side going back to the horizon hz (in its own units) ----------
var uk_ROW = 76.4;
function uk_box(p, C, dk, hz) {
  var H = uk_hand(6), r = C.red, i, k, d = '', e = '', h = '', sx = function (u) { return -44 * u; }, sy = function (u, y) { return hz + (y - hz) * (1 - 0.075 * u); }, S = function (u0, u1, y0, y1) { return uk_pg([[sx(u0), sy(u0, y0)], [sx(u1), sy(u1, y0)], [sx(u1), sy(u1, y1)], [sx(u0), sy(u0, y1)]]); };
  var top = -384, bot = top + 4 * uk_ROW, cols = [27, 91], sc = [[0.15, 0.47], [0.55, 0.87]], sg = dk ? C.blue[2] : C.key;
  // the wedge it stands on, since the hill isn't level
  p.f(uk_pg([[sx(1) - 6, sy(1, -6)], [-6, -7], [182, -7], [184, 3], [-8, 12], [sx(1) - 8, sy(1, 6)]]), C.st[1]).f(uk_pg([[sx(1) - 6, sy(1, -6)], [-6, -7], [-8, 12], [sx(1) - 8, sy(1, 6)]]), C.st[0]);
  // the side that has the light
  p.f(S(0, 1, -6, -438), r[3]).f(S(0.09, 0.93, -66, -392), r[0]);
  sc.forEach(function (c) { for (i = 0; i < 4; i++) d += S(c[0], c[1], top + i * uk_ROW + 5, top + (i + 1) * uk_ROW - 4); }); uk_box.side = d; p.f(d, dk ? C.box[1] : C.glHi); if (!dk) { d = ''; sc.forEach(function (c, j) { for (i = 0; i < 4; i++) { var y = top + i * uk_ROW + 5, w = c[1] - c[0]; d += uk_pg([[sx(c[0] + w * 0.1), sy(c[0], y)], [sx(c[0] + w * 0.62), sy(c[0], y)], [sx(c[1]), sy(c[1], y + 26 + j * 6)], [sx(c[1]), sy(c[1], y + 52 + j * 6)]]); } }); p.f(d, C.rivHi); }
  p.f(S(0.1, 0.93, -402, -426), sg).f(S(0, 1, -6, -40), dk ? C.blue[1] : C.blue[0]);
  // the front: posts, then the inside seen through the door: back wall, telephone, and the far side's panes
  p.f(uk_pg([[0, -6], [0, -438], [176, -438], [176, -6]]), r[0]).f(uk_r(161, -438, 15, 432), r[1]).s('M4.6 -44V-394M171 -44V-394', r[1], 1.6);
  p.clip(uk_r(24, top, 128, bot - top), function () {
    p.f(uk_r(20, top - 4, 140, bot - top + 8), C.box[0]).f(uk_pg([[122, top - 4], [170, top - 4], [170, bot + 4], [122, bot + 4]]), dk ? C.gl : C.rivHi);
    if (dk) p.f(uk_pg([[20, top], [122, top], [122, top + 60], [20, top + 110]]), C.pan); else p.f(uk_pg([[20, top], [122, top], [122, top + 38], [20, top + 70]]), C.box[1]);
    // the backboard, the coin box, the dial, a notice; the receiver hangs by its cord
    p.f(H.q(36, -318, 70, 176, 0.5), dk ? C.wood : C.key).f(H.q(50, -302, 42, 78, 0.6), dk ? C.key : C.blue[1]).f(H.q(56, -296, 30, 8, 0.4), C.st[1]).f(uk_c(71, -262, 14), dk ? C.box[0] : C.st[0]).f(uk_c(71, -262, 6), C.key); for (d = '', i = 0; i < 10; i++) { k = 0.6 + i * 0.52; d += uk_c(71 + Math.cos(k) * 10, -262 + Math.sin(k) * 10, 1.9); } p.f(d, C.key);
    p.f(H.q(54, -218, 36, 22, 0.6), dk ? C.key : C.blue[1]).f(H.q(66, -212, 12, 7, 0.3), C.st[2]).f(H.q(64, -190, 32, 40, 0.8) , C.pan).s('M69 -181H90M69 -174H91M69 -167H83M69 -160H88', C.st[2], 1.6).s('M46 -290h-6v9h6', C.st[1], 2.4);
    p.s('M43 -286C36 -250 52 -240 44 -214C38 -196 46 -184 44 -168', C.st[2], 1.7).f('M38 -170Q34 -172 34 -166L36 -138Q37 -131 44 -132L50 -133L49 -140L44 -141L41 -163L46 -164L45 -171Z', dk ? C.key : C.ink2);
    p.f(H.q(20, -122, 104, 7, 0.4), dk ? C.wood : C.blue[1]).f(H.q(34, -134, 40, 12, 0.7), C.red[1]).f(H.q(38, -139, 34, 5, 0.5), C.sage[1]);
    d = ''; for (i = 0; i <= 4; i++) { k = top + i * uk_ROW; d += seg(122, hz + (k - hz) * 0.925, 176, k); } p.s(d + 'M122 -400V-60M137 -400V-60', dk ? C.must[1] : r[2], 3.6);
  });
  // the door in one piece round its eight panes: the shade inside each, then the frame, a lit edge to the left of each opening
  for (i = 0; i < 4; i++) cols.forEach(function (x) { var y = top + 4 + i * uk_ROW, w = 58, g = uk_ROW - 8; h += uk_rr(x, y, w, g, 7); d = x === cols[0] && !i ? '' : d; d += 'M' + PT(x, y + g) + 'V' + n1(y + 7) + 'a7 7 0 0 1 7 -7h' + n1(w - 7) + 'v5h' + n1(8 - w) + 'q-3 0 -3 3v' + n1(g - 8) + 'Z'; });
  p.f(d, C.sh, dk ? 0.3 : 0.32).f(uk_r(18, -392, 140, 336) + h, r[0] + '" fill-rule="evenodd').s('M18 -392H158V-56H18Z', r[1], 2.4);
  e = ''; for (i = 0; i < 4; i++) cols.forEach(function (x) { var y = top + 4 + i * uk_ROW; e += 'M' + PT(x + 58.8, y + 8) + 'v' + n1(uk_ROW - 24); }); p.s(e, r[3], 1.8);
  uk_box.front = h;
  // handle, hinges, a foot in petrol, chipped paint
  p.f(uk_rr(19.6, -250, 4.6, 54, 2.2), C.st[0]).f(uk_r(19, -240, 6, 5) + uk_r(19, -211, 6, 5), C.st[2]).f(uk_r(153.4, -350, 4.4, 16) + uk_r(153.4, -112, 4.4, 16), r[2]).f(uk_r(0, -40, 176, 34), dk ? C.blue[1] : C.blue[1]).f(uk_r(161, -40, 15, 34), C.blue[2]).f(uk_r(0, -40, 176, 2.6), C.blue[0]);
  p.f('M2 -47l3 -7l4 1l1 5l7 3l-6 3l-4 1l-4 -2ZM138 -47l8 -5l3 -6l3 7l-1 7l-7 1ZM166 -78l4 5l-1 13l-3 -6ZM8 -300l3 3l-1 11l-3 -4Z', r[2]).f('M57 -12l12 -2l8 2l-9 3ZM14 -9l5 -4l6 2l-4 3ZM126 -8l7 -3l5 2l-5 2Z', C.st[1]);
  // the sign, plain
  p.f(uk_r(0, -438, 176, 44), r[0]).f(uk_r(161, -438, 15, 44), r[1]).f(H.q(12, -431, 144, 32, 0.4), sg).s(uk_word('TELEPHONE', 27, -421.2, 12.2, 2.5), dk ? '#FFF1C8' : C.pan, 2.5).f(uk_r(0, -396, 176, 3), r[2]);
  // the roof: a flat slab over the edge, a smaller one on it
  p.f(uk_pg([[-8, -436], [sx(1) - 8, sy(1, -435)], [sx(1) - 8, sy(1, -449)], [-8, -452]]), r[3]).f(uk_pg([[-8, -436], [-8, -452], [185, -452], [185, -436]]), r[0]).f(uk_pg([[158, -436], [158, -452], [185, -452], [185, -436]]), r[1]).f(uk_r(-8, -437.6, 193, 2.6), r[2]);
  p.f(uk_pg([[-8, -452], [sx(1) - 8, sy(1, -449)], [sx(1) + 8, sy(1, -455)], [170, -457], [185, -452]]), r[3]).f(uk_pg([[8, -454], [sx(1) + 14, sy(1, -451.6)], [sx(1) + 14, sy(1, -465)], [8, -470]]), r[3]).f(uk_pg([[8, -454], [8, -470], [160, -470], [164, -454]]), r[0]).f(uk_pg([[136, -454], [136, -470], [160, -470], [164, -454]]), r[1]).f(uk_pg([[8, -470], [sx(1) + 14, sy(1, -465)], [sx(1) + 26, sy(1, -470)], [146, -474], [160, -470]]), r[3]).s('M10 -453.6H164', r[2], 1.8).s('M' + PT(sx(1) + 14, sy(1, -451.6)) + 'L8 -454V-469', r[0], 1.6); }

// ---------- the lamp: cast iron, 0,0 at its foot ----------
function uk_lamp(p, C, dk) { var k = C.blue; p.f('M-13 0L-11 -12H-8L-7 -60L-4.4 -70V-404H4.4V-70L7 -60L8 -12H11L13 0Z', k[2]).f('M-13 0L-11 -12H-8L-7 -60L-4.4 -70V-404H-1.6V-68L-3 -58L-2 0Z', k[0]).f('M-9 -78H9V-70H-9ZM-7 -258H7V-251H-7ZM-9 -408H9V-400H-9Z', k[1]);
  p.s('M-34 -388H34M0 -388', k[2], 3.4).f(uk_c(-36, -388, 3.4) + uk_c(36, -388, 3.4), k[2]);
  p.f('M-12 -408L-23 -452H23L12 -408Z', dk ? C.pan : C.glHi).f('M2 -408L4 -452H23L12 -408Z', dk ? C.litw : C.gl).f('M-4 -412Q-7 -424 0 -432Q7 -424 4 -412Z', dk ? '#FFFFFF' : C.pan).s('M-12 -408L-23 -452M12 -408L23 -452M2 -408L4 -452', k[2], 2.4).f('M-28 -451H28L15 -470Q8 -473 6 -480H-6Q-8 -473 -15 -470Z', k[2]).f('M-28 -451H-6L-5 -480H-6Q-8 -473 -15 -470Z', k[0]).f(uk_c(0, -485, 4.6), k[1]); }
// the hanging basket (its ring hooks over the end of the lamp's cross-bar, 0,0): three chains to the rim, a wire bowl lined with moss, geraniums on top, ivy trailing down the sides
function uk_basket(C) { var F = function (d, f, o) { return {d: d, f: f, o: o}; }, T = function (d, s, w, o) { return {d: d, s: s, w: w, o: o}; }, g = C.sage, k = C.key;
  return [T(uk_c(0, 1.5, 2.6), k, 1.6), T('M0 4L4 38', k, 1.3), F('M-24 40H24Q23 58 11 64.5Q0 69.5 -11 64.5Q-23 58 -24 40Z', C.wood), F('M7 40H24Q23 58 11 64.5L3 67Q8 54 7 40Z', k, 0.24), T('M-13.5 41Q-12.5 56 -4 66.5M0 41V67.5M13.5 41Q12.5 56 4 66.5M-23 49Q0 54 23 49M-18.6 57.4Q0 62 18.6 57.4', k, 1.1, 0.7),
    F('M-28 41.6L-31 36L-27 33.6L-29 27.6L-22.4 27.4L-21 20.6L-14.6 23.6L-10.4 17L-5 21.6L1 15.6L5.4 21L12 17.4L14.6 23.8L21.6 21.4L22 28L28.6 29L26.6 34.8L31 37.6L27 42.4Q0 46 -28 41.6Z', g[1]), F('M8 43.6L10.4 34L5.6 29L13.6 27.6L14.6 23.8L21.6 21.4L22 28L28.6 29L26.6 34.8L31 37.6L27 42.4Q18 43.8 8 43.6Z', g[2]), F('M-24 37L-20 30.4L-15 33L-12 26.4L-6.4 31.4L-9 37.4L-16 36Z', g[0]),
    F('M-28 40L-33.4 46L-29.4 49.4L-34.6 55.6L-30 58.6L-34 65.6L-29.4 68L-31.4 76L-26.4 83.4L-24.4 75.4L-26.8 69.4L-22.6 64.6L-26.2 59.4L-21.8 53.8L-25 48.8L-20 42.6Z', g[1]), F('M27.6 40L32.4 45.4L28.6 49.4L33 55.4L28.4 59L29.6 66.6L25.6 60.4L22.4 55L26 50L21.6 42.6Z', g[2]), F('M-13.4 42L-16.6 47L-13 50.4L-15.6 56.6L-11 52.6L-9 47.4L-6 43.4Z', g[1]), F('M12 43L9 48.4L13 51.6L15.6 47L18.6 43Z', g[2]),
    T('M-25.6 43Q-31 56 -28.4 77M25.6 43Q30 52 28 62', g[0], 1),
    F('M-22 27Q-25.6 22.4 -20.8 20.4Q-16.4 18.6 -14.6 22.4Q-12.6 27 -17 28.4Q-20.4 29.4 -22 27ZM-5.4 21Q-7.8 15.4 -2.4 13.4Q2.6 12 4.6 16.4Q6 21.4 1 23Q-3.6 24.2 -5.4 21ZM12.6 26Q10 21 15 18.6Q20 17 21.8 21.4Q23 26.4 18.4 28Q14.4 28.8 12.6 26ZM-8.6 35Q-10.4 30.4 -5.8 29Q-1.4 28 -.4 32Q.2 36.4 -4 37Q-7.4 37.4 -8.6 35Z', C.red[0]), F('M-20.6 23.6Q-18.6 20.4 -16 22L-17.4 24.4ZM-3 17.4Q-.6 13.8 2 16L.4 18.8ZM15.2 22.4Q17.4 19.4 19.6 21.2L18 23.4Z', C.red[3]),
    F('M-27.6 34.6l4 -1.4l.6 3.6l-3.8 1zM6.6 33.4l4 -1.6l1 3.6l-3.8 1.4zM22 35.6l3.6 -1l.8 3.2l-3.4 .8zM-29 62l3 -.6l.2 2.8l-2.8 .4zM27.6 52.6l2.8 -.4l.2 2.6l-2.6 .4z', C.cream[0]), T('M0 4L-25 39M0 4L25.4 39.6', k, 1.4)]; }
// a pigeon facing right, feet at y 0: body, then head (pivot 7,-15)
function uk_pigeon(C) { var s = C.slate; return {body: [{d: 'M1 -6V0H4M5 -6V0H8', s: C.red[3], w: 1.5}, {d: 'M-20 -4L-12 -12Q-4 -20 6 -18Q14 -15 11 -8Q6 -3 -4 -5L-14 -3Z', f: s[0]}, {d: 'M-14 -7Q-6 -14 4 -11Q0 -6 -8 -6Z', f: s[1]}, {d: 'M-11 -8L-4 -11L-3 -9L-9 -6.4ZM-6 -7L1 -10L2 -8.4L-3 -6Z', f: C.key}], head: [{d: 'M4 -13Q4 -24 11 -25Q17 -24 16 -19Q14 -12 12 -8Q5 -8 4 -13Z', f: s[2]}, {d: 'M5 -15Q9 -12 14 -14L12.6 -9.6Q7 -8 4.6 -12Z', f: C.sage[1]}, {d: 'M16 -21L21 -19L16 -18Z', f: C.cream[2]}, {d: uk_c(12.6, -20.6, 1.1), f: C.red[3]}]}; }

// ---------- where everything sits, in the picture's own units: 800 high on a computer, 844 on a phone; D is how wide that makes it ----------
function uk_geo(W, H) { var ph = H > W, G, x, y;
  if (ph) { var S = H / 844, D = W / S, T = Math.min(D * 0.385, 330); G = {ph: ph, S: S, oy: 0, D: D, T: T, hz: 372, base: 514, kt: 0.86, busY: 634, nk: 654, by: 746, br: [Math.max(T + (D - T) * 0.5, T + 104), 0.76], box: [D - 118, 0.76], lamp: null, bus: [D * 0.02 + Math.max(0, T - 160), 0.74], pig: [[D * 0.56, 812, 0.9, 1], [D * 0.66, 822, 0.9, -1]], bot: 844, sl: 0.07, list: ['tea', 'tall', 'stucco', 'pub', 'tall2', 'stucco2']}; }
  else { S = Math.min(H / 800, W / 1100); D = W / S; T = Math.min(D * 0.42, 780); G = {ph: ph, S: S, oy: H - 800 * S, D: D, T: T, hz: 398, base: 572, kt: 1, busY: 636, nk: 660, by: 714, br: [T + (D - 195 - T) * 0.55, 1.06], box: [D - 150, 1], lamp: [D - 268, 684], bus: [T - 64, 1], pig: [[T * 0.42, 742, 1.15, 1], [T * 0.52, 756, 1.15, -1], [T * 0.36, 764, 1.15, 1]], bot: 800, sl: 0.085, list: ['pub', 'tea', 'tall', 'stucco', 'tall2', 'stucco2', 'tea', 'tall']}; }
  G.boat = ph ? [T + 60, G.hz + 58, 0.8] : [T + (D - T) * 0.45, G.hz + 86, 1.05]; G.top = -G.oy / G.S;
  x = T - (ph ? 150 : 340); y = ph ? G.base : G.base + uk_sl(G, x - ph * 13 + 114); G.flag = ph ? [T - 19, y - 314, 1.26, 80] : [x + 168, y - 392, 2.1, 122]; return G; }
// how far the street has dropped at x (0 at the pub's corner, less up the hill)
function uk_sl(G, x) { return x < G.T ? (x - G.T) * G.sl : Math.min(7, (x - G.T) * 0.014); }
function uk_busAt(G, x) { var s = G.bus[1], a = uk_BUS.w[0], b = uk_BUS.w[1], y0 = uk_sl(G, x + a * s) * 0.72, y1 = uk_sl(G, x + b * s) * 0.72, k = (y1 - y0) / ((b - a) * s); return {y: G.busY + y0 - k * a * s, a: Math.atan(k)}; }
// strips across the picture between y0 and y1, for a reflection to be cut into: every other one goes to the second list, some are missing
function uk_bands(x0, x1, y0, y1, seed, h0, gap) { var H = uk_hand(seed), y = y0, o = ['', ''], i = 0; while (y < y1) { var h = (h0 || 5) * (0.7 + (y - y0) * 0.012 + H.r() * 0.6); if (H.r() > (gap || 0.12)) o[i % 2] += uk_pg([[x0, y + H.j(1.4)], [x1, y + H.j(1.4)], [x1, y + h - 0.8 + H.j(1)], [x0, y + h - 0.8 + H.j(1)]]); y += h; i++; } return o; }

SCENES.uk = function (W, H, dk, rnd) {
  var C = uk_C[dk ? 'D' : 'L'], G = uk_geo(W, H), S = G.S, D = G.D, T = G.T, ph = G.ph, hz = G.hz, far = Lay(0), mid = Lay(0), near = Lay(0), still = !ANIM, uid = 'uk' + (dk ? 'd' : 'l') + Math.round(W) + 'x' + Math.round(H), i, k, x, y, d, e;
  var R = function (a, b) { return a + (b - a) * rnd(); }, K = {wn: [], ch: [], clock: null, steam: null, cat: null}, X = function (t) { return T + (D - T) * t; }, all = 'translate(0 ' + n1(G.oy) + ') scale(' + S.toFixed(4) + ')', bk = Math.max(1, Math.min(1.5, D / 1280));
  var sl = function (x) { return uk_sl(G, x); };

  // ---- the sky: a big wet cloud going away to the right with its shower under it, a dry one coming
  var p = uk_pen(uid + 'a'); p.g(all, function () {
    var c1 = function () { p.f('M-26 86L30 71C52 67 56 51 82 50L97 54C103 30 141 21 169 31L175 20C197 -8 254 -24 301 -7C331 3 343 15 346 30L363 24C393 21 419 37 431 57L486 67C446 73 426 85 398 86L371 81C349 99 301 97 268 91L235 105C199 101 177 91 150 99L117 93C83 101 34 97 -26 86Z', C.cl[2])
      .f('M36 93C68 74 108 82 137 71L153 77C175 56 229 63 251 66L262 57C301 46 349 54 377 47C401 44 422 48 431 57L486 67C446 73 426 85 398 86L371 81C349 99 301 97 268 91L235 105C199 101 177 91 150 99L117 93C92 99 62 98 36 93Z', C.cl[3]).f('M97 54C103 30 141 21 169 31L175 20C197 -8 254 -24 301 -7C267 -10 223 -2 203 27L186 38C161 29 133 33 114 57Z', C.cl[1]); };
    var c2 = function () { p.f('M-18 60L27 50C41 47 43 37 58 33L71 37C75 17 105 3 133 12C151 17 158 26 159 35L175 29C197 28 206 38 211 46L274 53C238 59 223 63 204 62L181 57C160 71 127 67 108 63L83 71C59 66 24 67 -18 60Z', C.cl[0]).f('M38 65C64 52 97 59 116 49L131 55C156 41 189 46 211 46L274 53C238 59 223 63 204 62L181 57C160 71 127 67 108 63L83 71C66 67 52 67 38 65Z', C.cl[1]); };
    var c3 = function () { p.f('M0 10L43 3C61 -7 93 -9 109 1L129 -1C151 1 161 8 205 12C163 18 131 13 104 20L79 15C51 21 25 16 0 10Z', C.cl[0]).f('M52 17C70 8 92 13 112 7L132 9C152 6 170 9 205 12C163 18 131 13 104 20L79 15Z', C.cl[1]); };
    var cx = ph ? D * 0.36 : X(0.42), cy = ph ? 74 : 62, cs = (ph ? 0.7 : 1.16) * (ph ? 1 : bk);
    // the shower: long slanting strokes from the cloud to the hills
    d = ''; e = ''; for (i = 0; i < (ph ? 34 : 62); i++) { x = cx + (40 + R(0, 350)) * cs; y = cy + 96 * cs + R(0, 0.5) * (hz - cy - 96 * cs - 40); k = R(30, 100) * (ph ? 0.8 : 1); k = Math.min(k, hz - 50 - y); (i % 3 ? function (s) { d += s; } : function (s) { e += s; })(seg(x, y, x - k * 0.24, y + k)); }
    p.s(d, C.cl[2], 1.8, 0.62).s(e, C.cl[1], 2.6, 0.7);
    p.g('translate(' + PT(cx, cy) + ') scale(' + cs.toFixed(2) + ')', c1);
    p.g('translate(' + PT(ph ? -58 : T * 0.05, ph ? 34 : 34) + ') scale(' + (ph ? 0.86 : 1.18) + ')', c2); if (!ph) p.g('translate(' + PT(X(0.08), 150) + ') scale(0.8)', c3);
    // ---- the hills across the water: three tones each, drystone walls, a barn, sheep
    var h1 = uk_sm([[-60, hz - 70], [X(-0.3), hz - 82], [X(0.06), hz - 88], [X(0.26), hz - 124], [X(0.44), hz - 92], [X(0.62), hz - 104], [X(0.84), hz - 146], [X(1.1), hz - 116]]);
    p.f(h1 + 'V' + (hz + 4) + 'H-60Z', C.hill[0]).clip(h1 + 'V' + (hz + 4) + 'H-60Z', function () { p.f(uk_pg([[X(0.262), hz - 132], [X(0.285), hz - 106], [X(0.3), hz - 100], [X(0.33), hz - 74], [X(0.37), hz - 66], [X(0.4), hz - 40], [X(0.66), hz - 40], [X(0.5), hz - 132]]) + uk_pg([[X(0.845), hz - 152], [X(0.86), hz - 122], [X(0.885), hz - 112], [X(0.9), hz - 88], [X(0.95), hz - 66], [X(1.2), hz - 60], [X(1.2), hz - 152]]), C.hs[0]); });
    p.f(uk_sm([[-60, hz - 40], [X(-0.1), hz - 50], [X(0.14), hz - 64], [X(0.36), hz - 50], [X(0.6), hz - 68], [X(0.8), hz - 84], [X(1.1), hz - 96]]) + 'V' + (hz + 4) + 'H-60Z', C.hill[1]);
    p.f(uk_pg([[X(0.62), hz - 68], [X(0.79), hz - 82], [X(0.83), hz - 56], [X(0.68), hz - 44]]) + uk_pg([[X(0.04), hz - 58], [X(0.16), hz - 63], [X(0.2), hz - 42], [X(0.08), hz - 38]]), C.hill[2]).f(uk_pg([[X(0.83), hz - 56], [X(0.8), hz - 82], [X(1.02), hz - 92], [X(1.02), hz - 62]]), C.hs[1]).f(uk_pg([[X(0.28), hz - 54], [X(0.42), hz - 53], [X(0.45), hz - 34], [X(0.3), hz - 34]]), C.hs[1]);
    p.f(uk_sm([[-60, hz - 22], [X(0), hz - 30], [X(0.2), hz - 24], [X(0.42), hz - 32], [X(0.66), hz - 24], [X(0.86), hz - 40], [X(1.1), hz - 50]]) + 'V' + (hz + 4) + 'H-60Z', C.hill[3]);
    p.s(uk_ln([[X(0.62), hz - 69], [X(0.66), hz - 53], [X(0.69), hz - 43], [X(0.735), hz - 32]]) + uk_ln([[X(0.69), hz - 43], [X(0.76), hz - 50], [X(0.835), hz - 56], [X(0.92), hz - 60], [X(1.04), hz - 62]]) + uk_ln([[X(0.797), hz - 83], [X(0.81), hz - 70], [X(0.835), hz - 56], [X(0.85), hz - 40]]) + uk_ln([[X(0.03), hz - 58], [X(0.08), hz - 38], [X(0.2), hz - 42], [X(0.3), hz - 34]]) + uk_ln([[X(0.165), hz - 63], [X(0.2), hz - 42], [X(0.21), hz - 26]]) + uk_ln([[X(0.42), hz - 53], [X(0.45), hz - 34]]), C.wall, 1.7);
    [[0.725, -60], [0.745, -66], [0.76, -58], [0.875, -70], [0.895, -76], [0.115, -50], [0.135, -54]].forEach(function (q, j) { x = X(q[0]); y = hz + q[1]; p.f('M' + PT(x - 4, y) + 'q-1 -5 3 -5q5 -1 5 3l-.6 2l-1 2h-1v-2h-3v2h-1Z', C.sheep).f(j % 2 ? 'M' + PT(x + 3, y - 4.6) + 'l3 1l-2 2Z' : 'M' + PT(x - 4, y - 4.4) + 'l-3 1l2 2Z', C.key); });
    x = X(0.935); y = hz - 64; p.f(uk_pg([[x, y], [x, y - 9], [x + 22, y - 9], [x + 22, y]]), C.st[1]).f(uk_pg([[x - 2, y - 8], [x + 3, y - 16], [x + 20, y - 16], [x + 24, y - 8]]), C.slate[2]).f(uk_r(x + 9, y - 6, 4, 6), dk ? C.litw : C.key);
    // hedges and planes along the far bank, one ragged line
    d = 'M' + PT(-60, hz + 4) + 'V' + n1(hz - 10); x = -60; while (x < D + 60) { k = R(16, 54); y = R(8, 26); d += 'Q' + PT(x + k * R(0, 0.3), hz - y - R(4, 12)) + ' ' + PT(x + k * 0.55, hz - y) + 'L' + PT(x + k * R(0.7, 0.9), hz - y + R(2, 6)) + 'Q' + PT(x + k, hz - y - 2) + ' ' + PT(x + k, hz - R(5, 12)); x += k; } p.f(d + 'V' + n1(hz + 4) + 'Z', C.hs[3]);
  }); far.raw = p.out();

  // ---- the river, the bridge, the terrace, the street
  p = uk_pen(uid + 'm'); p.g(all, function () {
    var emb = G.base + 6, B = G.br, bx = B[0], bs = B[1], by = hz + 10;
    p.f(uk_r(-60, hz + 1, D + 120, emb - hz + 40), C.riv).f(uk_r(-60, hz + 1, D + 120, 4), C.rivDk);
    // the bridge upside down in the water, cut into strips
    p.def('br', function () { uk_bridge(p, C, dk, still); });
    uk_bands(T - 40, D + 60, by + 6, emb, 21, 5).forEach(function (b, j) { p.clip(b, function () { p.at('br', 'translate(' + PT(bx + (j ? 3.4 : -2.4), by + 8) + ') scale(' + n1(bs * 100) / 100 + ' ' + n1(-bs * 82) / 100 + ')', ' opacity="' + (dk ? 0.55 : 0.5) + '"'); }); });
    d = ''; for (i = 0; i < (ph ? 14 : 34); i++) { x = R(T, D + 20); y = hz + 10 + R(0, 1) * (emb - hz - 40); k = R(12, 60) * (0.5 + (y - hz) / 160); d += uk_pg([[x, y], [x + k * 0.3, y - 1], [x + k, y + 0.4], [x + k * 0.6, y + 1.6]]); } p.f(d, C.rivHi);
    p.at('br', 'translate(' + PT(bx, by) + ') scale(' + n1(bs * 100) / 100 + ')').g('translate(' + PT(bx, by) + ') scale(' + n1(bs * 100) / 100 + ')', function () { uk_bridgeTop(p, C, dk); });
    if (still) p.g('translate(' + PT(G.boat[0], G.boat[1]) + ') scale(' + G.boat[2] + ')', function () { p.parts(uk_boat(C, dk)); });
    // the near bank's wall: coping, stones, a lit top
    var wt = emb - 32; p.f(uk_pg([[T - 30, wt + 5], [D + 50, wt + 5 + sl(D)], [D + 50, emb + 20], [T - 30, emb + 20]]), C.st[1]); d = ''; e = ''; for (i = 0; i < (ph ? 9 : 26); i++) { x = R(T + 10, D + 10); y = wt + 8 + Math.floor(R(0, 3)) * 8 + sl(x); (i % 3 ? function (s) { d += s; } : function (s) { e += s; })(uk_pg([[x, y + R(-1, 1)], [x + R(14, 26), y + R(-1, 1)], [x + R(14, 26), y + 6], [x + 1, y + 6]])); } p.f(d, C.st[2], 0.55).f(e, C.st[0], 0.7).f(uk_pg([[T - 30, wt], [D + 50, wt + sl(D)], [D + 50, wt + 7 + sl(D)], [T - 30, wt + 7]]), C.st[0]).f(uk_pg([[T - 30, wt + 7], [D + 50, wt + 7 + sl(D)], [D + 50, wt + 10 + sl(D)], [T - 30, wt + 10]]), C.st[2]);
    // the pub's side wall, going away round the corner
    // the flag on its pole, which stands behind the tea rooms' roof: the cloth is in points of its own (uk_FLAG), so it can wave
    var fl = G.flag; p.g('translate(' + PT(fl[0], fl[1]) + ')', function () { p.f(uk_r(0.6, -7, 3.6, fl[3] + 7), C.cream[0]).f(uk_r(2.7, -7, 1.5, fl[3] + 7), C.cream[2]).f(uk_r(-0.4, -8.6, 5.6, 2.2), C.cream[2]).f(uk_c(2.4, -11.4, 3), C.must[0]);
      if (still) { var o, g = {moveTo: function (x, y) { o += 'M' + PT(x * fl[2], y * fl[2]); }, quadraticCurveTo: function (a, b, x, y) { o += 'Q' + PT(a * fl[2], b * fl[2]) + ' ' + PT(x * fl[2], y * fl[2]); }, closePath: function () { o += 'Z'; }}; uk_flag(C, dk, uk_FLAG0, function (f, a, d) { o = ''; d(g); p.f(o, f, a < 1 ? a : null); }); if (dk) { o = ''; uk_cloth(g, uk_FLAG[0][1], uk_FLAG0); p.f(o, {v: [0, 32 * fl[2], [[0, C.litw, 0], [1, C.litw, 0.24]]]}); } } });
    // ---- the terrace, down the hill
    p.def('ter', function () { x = T; G.list.forEach(function (n, j) { var kt = G.kt, w = {pub: 150, tea: 190, tall: 106, stucco: 118, tall2: 106, stucco2: 118}[n], first = !j; if (x < -10) return; x -= w * kt; y = G.base + sl(x + w * kt * 0.6) ; if (first) y = G.base;
      var q = {p: p, C: C, H: uk_hand(100 + j * 7), dk: dk, K: {wn: [], ch: [], clock: null, steam: null, cat: null}, x: 0, y: 0}, mk = function () {
        if (first) { var hh = n === 'pub' ? 160 : 232; p.f(uk_pg([[w - 1, 8], [w - 1, -hh], [w + 21, -hh + (n === 'pub' ? 2 : 10)], [w + 21, -5]]), n === 'pub' ? C.cream[2] : C.brick[2]).f(uk_pg([[w - 1, 8], [w - 1, n === 'pub' ? -80 : -20], [w + 21, n === 'pub' ? -77 : -26], [w + 21, -5]]), n === 'pub' ? C.blue[2] : C.key, n === 'pub' ? 1 : 0.35); }
        if (n === 'pub') uk_pub(q, {}); else if (n === 'tea') uk_tea(q); else if (n === 'tall') uk_tall(q, {}); else if (n === 'stucco') uk_stucco(q, {cat: 1}); else if (n === 'tall2') uk_tall(q, {seed: 19, b: [C.sage[0], C.slate[0], C.slate[1], C.cream[1]]}); else uk_stucco(q, {seed: 44, wall: [C.cream[1], C.cream[2], C.st[2]], door: [C.red[0], C.red[1]], lo: 1}); };
      p.g('translate(' + PT(x, y) + ') scale(' + kt + ')', mk); var ox = x, oy = y;
      q.K.wn.forEach(function (o) { K.wn.push([ox + o[0] * kt, oy + o[1] * kt, o[2] * kt, o[3] * kt, o[4], o[5]]); }); q.K.ch.forEach(function (o) { K.ch.push([ox + o[0] * kt, oy + o[1] * kt]); }); ['clock', 'steam', 'cat'].forEach(function (s) { var o = q.K[s]; if (o && !K[s]) K[s] = [ox + o[0] * kt, oy + o[1] * kt, (o[2] || 0) * kt]; }); }); });
    p.at('ter', '');
    [[-104, -81, 8, 8, 2], [90.6, -93, 8.8, 10, 0]].forEach(function (o) { K.wn.push([bx + o[0] * bs, by + o[1] * bs, o[2] * bs, o[3] * bs, o[4], dk ? 1 : 0]); });
    if (K.clock && still) uk_hands(p, K.clock, C, dk ? [4, 20] : [3, 40]);
    if (!ph) { x = T + 46; y = G.base; G.sign = [x, y]; p.f(uk_pg([[x + 2, y + 5], [x + 5, y + 2], [x + 70, y + 7], [x + 66, y + 10]]), C.sh, C.shO); if (still) p.g('translate(' + PT(x, y) + ')', function () { p.parts(uk_post(C)).g('translate(24 -230)', function () { p.parts(uk_sign(C, dk)); }); }); }

    // ---- pavement, kerb, road, near pavement
    var line = function (f, o) { var q = [], x; for (x = -60; x <= D + 90; x += 60) q.push([x, f(x) + o]); return q; }, bandOf = function (f, a, g, b) { return uk_pg(line(f, a).concat(line(g, b).reverse())); }, fk = function (x) { return G.base + 13 + sl(x); }, nk = function (x) { return G.nk + sl(x) * 0.55; }, bt = function () { return G.bot + 60; };
    p.f(bandOf(fk, -9, fk, 0), C.pave).f(bandOf(fk, -1, fk, 4), C.kerb).f(bandOf(fk, 3, fk, 7), C.roadDk);
    var road = bandOf(fk, 6, nk, 2), pave = bandOf(nk, 0, bt, 0); G.road = road; G.pave = pave; G.kerb = [bandOf(nk, -1, nk, 6), bandOf(nk, 6, nk, 9)]; p.f(road, C.road);
    d = ''; for (i = 0; i < (ph ? 16 : 46); i++) { x = R(-20, D); y = lerp(fk(x) + 10, nk(x) - 3, R(0, 1)); k = R(20, 120); d += uk_pg([[x, y], [x + k * 0.4, y - R(0.8, 1.8)], [x + k, y + R(-0.6, 0.6)], [x + k * 0.5, y + R(1, 2)]]); } p.f(d, C.roadHi, dk ? 0.6 : 0.8);
    p.f(pave, C.pave);
    // the terrace in the wet road and on across the pavement, in strips that don't quite meet
    p.clip(road, function () { var m = G.sl, c = G.base + 14 - m * T; uk_bands(-60, T + 60, fk(0) - 6, nk(T) + 4, 5, 4).forEach(function (b, j) { p.clip(b, function () { p.at('ter', 'matrix(1 ' + n1(200 * m) / 100 + ' 0 -1 ' + (j ? 2.6 : -2) + ' ' + n1(2 * c) + ')', ' opacity="' + (dk ? 0.6 : 0.46) + '"'); }); }); });
    p.clip(pave, function () { var m = G.sl, c = G.base + 14 - m * T; uk_bands(-60, T + 60, nk(0), G.bot + 6, 15, 7, 0.3).forEach(function (b, j) { p.clip(b, function () { p.at('ter', 'matrix(1 ' + n1(200 * m) / 100 + ' 0 -1 ' + (j ? 4 : -3) + ' ' + n1(2 * c) + ')', ' opacity="' + (dk ? 0.34 : 0.2) + '"'); }); }); });
    // flagstones: a few joints only, one row patched with tarmac where the gas board dug
    var vx = D * 0.5, fl = [0.17, 0.42, 0.76].map(function (t) { return lerp(G.nk + 6, G.bot, t); }), Y = function (j) { return j < 0 ? G.nk + 6 : j > 2 ? G.bot + 20 : fl[j]; }; d = '';
    fl.forEach(function (y, j) { x = -40; while (x < D + 40) { k = R(80, 260); d += seg(x, y + sl(x) * 0.5 + R(-0.6, 0.6), x + k, y + sl(x + k) * 0.5 + R(-0.6, 0.6)); x += k + R(8, 40); } });
    for (i = 0; i < 4; i++) { k = (84 + i * 26) * (ph ? 0.75 : 1); for (x = vx - Math.ceil(vx / k + 1) * k - R(0, 40); x < D + 60; x += k * R(0.86, 1.16)) if (R(0, 1) < 0.78) { y = Y(i - 1); var y2 = Y(i), g = (x - vx) / (y - hz); d += seg(x, y + sl(x) * 0.5 + 1, vx + g * (y2 - hz), y2 + sl(x) * 0.5 - 1); } }
    p.s(d, C.paveLn, 1.5, 0.85); var tx = ph ? D * 0.06 : T * 0.62; k = ph ? 0.6 : 1; y = Y(0); y2 = Y(1); p.f(uk_pg([[tx, y - 4], [tx + 104 * k, y + 3], [tx + 98 * k, y2 + 4], [tx - 14 * k, y2 - 2]]), C.tar).s('M' + PT(tx + 2, y - 2) + 'L' + PT(tx + 102 * k, y + 4), C.paveHi, 1.4).f(uk_pg([[tx + 14 * k, y + 8], [tx + 30 * k, y + 7], [tx + 28 * k, y + 13], [tx + 11 * k, y + 13]]), C.roadDk);
    d = ''; e = ''; for (i = 0; i < (ph ? 40 : 110); i++) { x = R(-10, D); y = lerp(nk(x) + 12, G.bot, Math.pow(R(0, 1), 0.8)); k = R(1, 4.6); (i % 2 ? function (s) { d += s; } : function (s) { e += s; })(uk_pg([[x, y], [x + k, y - R(0.2, 1)], [x + k * 1.3, y + 0.8], [x + k * 0.3, y + 1.5]])); } p.f(d, C.paveHi).f(e, C.paveLn);
    // the dustbin left out, its lid on crooked
    var bnx = ph ? T * 0.02 : T - 356, bny = fk(bnx) - 2; p.g('translate(' + PT(bnx, bny) + ') scale(' + (ph ? 0.8 : 0.95) + ')', function () { p.f('M16 0L34 -4V-1L16 1Z', C.sh, 0.4).f('M-15 -30L-13 0H13L15 -30Z', C.slate[0]).f('M4 -30L4 0H13L15 -30Z', C.slate[1]).s('M-9 -27L-8 -2M-2 -27V-2', C.slate[1], 1.4).f('M-19 -29L16 -38L18 -34L-18 -25Z', C.slate[0]).f('M-6 -35Q0 -42 6 -38Z', C.slate[1]).f('M16 -38L18 -34L2 -30L1 -34Z', C.slate[2]); });
    if (still) { var bs2 = G.bus[1], ux = G.bus[0], ub = uk_busAt(G, ux), uy = ub.y, rot = 'rotate(' + (ub.a * 180 / Math.PI).toFixed(2) + ')', W2 = function () { uk_BUS.w.forEach(function (w) { p.g('translate(' + w + ' ' + -uk_BUS.r + ')', function () { p.parts(uk_wheel(C, uk_BUS.r)); }); }); };
      p.def('bus', function () { p.parts(uk_bus(C, dk)); W2(); });
      var tk = Math.tan(ub.a) * bs2; d = uk_pg(uk_BUSm.map(function (m) { return [ux + m[0] * bs2, uy + 3 + m[0] * tk - m[1] * bs2]; })); p.clip(road, function () { p.f(d, C.road, 0.93); }).clip(pave, function () { p.f(d, C.pave, 0.93); });
      uk_bands(-60, D + 60, uy - 4, G.bot + 6, 9, 5).forEach(function (b, j) { p.clip(b, function () { p.at('bus', 'matrix(' + [bs2, tk, 0, -bs2, ux + (j ? 3 : -3), uy + 3].map(function (v) { return Math.round(v * 1e4) / 1e4; }).join(' ') + ')', ' opacity="' + (dk ? 0.5 : 0.4) + '"'); }); });
      p.f(uk_pg([[20, -2], [336, -2], [350, 5], [30, 5]].map(function (m) { return [ux + m[0] * bs2, uy + m[1] + m[0] * tk]; })), C.sh, dk ? 0.6 : 0.45); p.f(G.kerb[0], C.kerb).f(G.kerb[1], C.paveLn).at('bus', 'translate(' + PT(ux, uy) + ') ' + rot + ' scale(' + bs2 + ')'); }
    else p.f(G.kerb[0], C.kerb).f(G.kerb[1], C.paveLn);
  }); mid.raw = p.out();

  // ---- in front: the lamp, the telephone box and what the pavement makes of them, the pigeons
  p = uk_pen(uid + 'n'); p.g(all, function () {
    var L = G.lamp, Q = G.box, bx = Q[0], bs = Q[1], by = G.by, hb = (hz - by) / bs, pd = ph ? [D * 0.36, 1.06] : [D - 452, 1.5];
    p.def('box', function () { uk_box(p, C, dk, hb); }); if (L) p.def('lamp', function () { uk_lamp(p, C, dk); if (still) p.g('translate(-31 -387)', function () { p.parts(uk_basket(C)); }); });
    var up = function (dx) { if (L) p.at('lamp', 'translate(' + PT(L[0] + dx, L[1] + 2) + ') scale(1 -1)'); p.at('box', 'translate(' + PT(bx + dx, by + 6) + ') scale(' + bs + ' ' + -bs + ')'); };
    if (dk && L) p.f(uk_e(L[0] + 6, L[1] + 14, 178, 25), C.litw, 0.13).f(uk_e(L[0], L[1] + 10, 118, 15), C.litw, 0.2);
    // wet paving: broken strips; the puddle: nearly a mirror
    uk_bands(-60, D + 60, by - 30, G.bot + 6, 33, 6).forEach(function (b, j) { p.clip(b, function () { p.g('translate(0 0)', function () { up(j ? 4 : -3); }, ' opacity="' + (dk ? 0.42 : 0.36) + '"'); }); });
    p.g('translate(' + PT(pd[0], by + (ph ? 26 : 20)) + ') scale(' + pd[1] + ')', function () { d = 'M4 26C-8 12 26 4 58 8C84 -2 120 6 150 1C190 -6 236 2 268 6L262 10C284 12 300 22 280 32C262 46 214 38 190 46C150 56 116 42 88 46C58 52 20 44 4 26Z'; p.f(d, C.paveLn).f(d, C.pud); });
    d = d.replace(/([MCL])([^A-Z]*)/g, function (m, c, a) { return c + a.trim().split(/[\s]+/).map(function (v, q) { return n1(q % 2 ? by + (ph ? 26 : 20) + (+v + 1) * pd[1] : pd[0] + (+v + 1) * pd[1]); }).join(' '); }); p.clip(d, function () { up(1.5); }); G.pud = [pd[0], by + (ph ? 26 : 20), pd[1], d];
    p.g('translate(' + PT(pd[0], by + (ph ? 26 : 20)) + ') scale(' + pd[1] + ')', function () { p.s('M4 26C-8 12 26 4 58 8C84 -2 120 6 150 1', C.paveHi, 1.4).s('M70 30h26M120 20h44M96 38h20M206 30h30', C.rivHi, 1.2, 0.8); });
    if (L) p.f(uk_pg([[L[0] - 8, L[1] - 4], [L[0] + 10, L[1] - 3], [L[0] + 96, L[1] - 22], [L[0] + 88, L[1] - 25]]), C.sh, dk ? 0.2 : 0.3).f(uk_e(L[0], L[1] + 1, 19, 4.4), C.st[1]).at('lamp', 'translate(' + PT(L[0], L[1]) + ')');
    if (dk) p.f(uk_pg([[bx - 44 * bs, by - 12], [bx + 200, by - 8], [bx + 210, by + 60], [bx - 120 * bs, by + 52]]), C.litw, 0.16);
    p.at('box', 'translate(' + PT(bx, by) + ') scale(' + bs + ')');
    if (still) { G.pig.forEach(function (q, j) { var P = uk_pigeon(C); p.g('translate(' + PT(q[0], q[1]) + ') scale(' + q[2] * q[3] + ' ' + q[2] + ')', function () { p.f('M-14 1h26l-3 2h-18Z', C.sh, 0.3).parts(P.body); p.g(j === 1 ? 'rotate(62 5 -11)' : '', function () { p.parts(P.head); }); }); }); }
  }); near.raw = p.out();
  if (ANIM) { ANIM.G = G; ANIM.K = K; ANIM.pud = G.pud; ANIM.pane = [uk_box.side, uk_box.front]; }
  return {sky: 'linear-gradient(180deg,' + C.sky[0] + ' 0%,' + C.sky[1] + ' ' + Math.round((G.oy + hz * 0.62 * S) / H * 100) + '%,' + C.sky[2] + ' ' + Math.round((G.oy + hz * S) / H * 100) + '%)', far: far, mid: mid, near: near};
};
function uk_hands(p, k, C, t) { var h = (t[0] % 12 + t[1] / 60) / 6 * Math.PI, m = t[1] / 30 * Math.PI, s = k[2] / 17.4; p.s(seg(k[0], k[1], k[0] + Math.sin(h) * 8 * s, k[1] - Math.cos(h) * 8 * s), C.key, 2.8 * s).s(seg(k[0], k[1], k[0] + Math.sin(m) * 12.4 * s, k[1] - Math.cos(m) * 12.4 * s), C.key, 1.8 * s).f(uk_c(k[0], k[1], 1.7 * s), C.key); }
// the bridge about 0,0 at the water, our own: old, low and stone, three arches a side and a span in the middle that opens for boats, the keeper's hut on one side of the gap and a lamp on the other. The leaves too when nothing moves
function uk_bridge(p, C, dk, leaves) { var a = C.st, top = function (x) { return -53 + (x - 112) * 0.03; };
  [1, -1].forEach(function (f) { p.g('scale(' + f + ' 1)', function () { var i, w = 'M112 8V' + n1(top(112)) + 'L424 ' + n1(top(424)) + 'V8Z', in_ = '', ring = '', cut = '', dkc = '', j = '', lt = '';
    for (i = 0; i < 3; i++) { var x0 = 122 + i * 100, x1 = x0 + 80, c = top(x0 + 40) + 17, h = -8 - c, rx = 40; w += 'M' + PT(x0, 8) + 'V-8A' + rx + ' ' + n1(h) + ' 0 0 1 ' + x1 + ' -8V8Z'; in_ += f > 0 ? 'M' + PT(x1, 8) + 'V-8A' + rx + ' ' + n1(h) + ' 0 0 0 ' + x0 + ' -8A36.5 ' + n1(h - 4) + ' 0 0 1 ' + (x1 - 7) + ' -8V8Z' : 'M' + PT(x0, 8) + 'V-8A' + rx + ' ' + n1(h) + ' 0 0 1 ' + x1 + ' -8A36.5 ' + n1(h - 4) + ' 0 0 0 ' + (x0 + 7) + ' -8V8Z'; ring += 'M' + PT(x0 - 1.6, -8) + 'A41.6 ' + n1(h + 1.8) + ' 0 0 1 ' + PT(x1 + 1.6, -8);
      cut += uk_pg([[x1, 9], [x1, -20], [x1 + 10, -29], [x1 + 20, -20], [x1 + 20, 9]]); dkc += f > 0 ? uk_pg([[x1 + 10, 9], [x1 + 10, -29], [x1 + 20, -20], [x1 + 20, 9]]) : uk_pg([[x1, 9], [x1, -20], [x1 + 10, -29], [x1 + 10, 9]]);
      [[4, 24], [26, 12.6], [62, 12.4], [84, 23], [92, 13]].forEach(function (s, n) { var X = x0 + s[0], Y = top(X) + s[1], q = uk_pg([[X, Y], [X + 9 + n % 3 * 2, Y + 0.4], [X + 9 + n % 3 * 2, Y + 3.6], [X, Y + 3.4]]); if (n % 2) lt += q; else j += q; }); }
    p.f(w, a[1] + '" fill-rule="evenodd').f(in_, a[2]).s(ring, a[0], 2.6).f(cut, a[0]).f(dkc, a[2]).f(j, a[2], 0.6).f(lt, a[0], 0.8);
    p.s(seg(112, top(112) + 9, 424, top(424) + 9), a[2], 1.8).f(uk_pg([[112, top(112) - 2], [424, top(424) - 2], [424, top(424) + 3], [112, top(112) + 3]]), a[0]);
    // the stout pier at the gap
    p.f(uk_pg([[74, 9], [76, -60], [114, -60], [116, 9]]), a[1]).f(f > 0 ? uk_pg([[100, 9], [99, -60], [114, -60], [116, 9]]) : uk_pg([[74, 9], [76, -60], [88, -60], [87, 9]]), a[2]).f(f > 0 ? uk_pg([[74, 9], [76, -60], [81, -60], [80, 9]]) : uk_pg([[110, 9], [109, -60], [114, -60], [116, 9]]), a[0]).f('M72 -65H118V-59H72Z', a[0]).f('M73 -59H117V-57H73ZM71 -6H119V-2H71Z', a[2]).f(uk_r(84, -48, 12, 4) + uk_r(88, -36, 11, 4) + uk_r(83, -23, 12, 4), a[2], 0.55); }); });
  if (leaves) { p.g('translate(-76 -42)', function () { p.parts(uk_leaf(C)); }).g('translate(76 -42) scale(-1 1)', function () { p.parts(uk_leaf(C)); }); } }
// what stands on it: a lamp on the right of the gap, the keeper's hut on the left
function uk_bridgeTop(p, C, dk) {
  p.f('M93.6 -65L94.2 -84H95.8L96.4 -65Z', C.key).f(uk_rr(90.6, -93, 8.8, 10, 2.4), dk ? C.litw : C.cream[0]).f('M89.4 -92.6H100.6L97 -96.6H93Z', C.key);
  p.f('M-108 -65V-85H-82V-65Z', C.st[0]).f('M-90 -65V-85H-82V-65Z', C.st[2]).f('M-112 -84L-106 -96H-84L-78 -84Z', C.slate[1]).f('M-92 -84L-93 -96H-84L-78 -84Z', C.slate[2]).f('M-104 -81H-96V-73H-104Z', dk ? C.litw : C.ink2).f('M-91 -102H-87V-94H-91Z', C.brick[1]).s('M-100 -81V-73M-104 -77H-96', C.cream[0], 1); }

// ---------- the Union Flag ----------
// on a 50 x 30 grid, u from the pole outwards and v down, after the Flag Institute's 3:5 drawing: red cross 6 wide with 2 of white each side; diagonals 6 wide from corner to corner, 3 white, 2 red, 1 white.
// The red lies below the middle line in the half by the pole and above it in the other, so the broad white is uppermost by the pole. [colour, points] in the order they are laid
var uk_FLAG = [[0, [[0, 0], [50, 0], [50, 30], [0, 30]]], [2, [[0, 0], [5.83, 0], [50, 26.5], [50, 30], [44.17, 30], [0, 3.5]]], [2, [[50, 0], [50, 3.5], [5.83, 30], [0, 30], [0, 26.5], [44.17, 0]]],
  [1, [[0, 0], [22, 13.2], [22, 15.53], [0, 2.33]]], [1, [[50, 30], [28, 16.8], [28, 14.47], [50, 27.67]]], [1, [[0, 30], [22, 16.8], [22, 19.13], [3.89, 30]]], [1, [[50, 0], [28, 13.2], [28, 10.87], [46.11, 0]]],
  [2, [[20, 0], [30, 0], [30, 10], [50, 10], [50, 20], [30, 20], [30, 30], [20, 30], [20, 20], [0, 20], [0, 10], [20, 10]]], [1, [[22, 0], [28, 0], [28, 12], [50, 12], [50, 18], [28, 18], [28, 30], [22, 30], [22, 18], [0, 18], [0, 12], [22, 12]]]];
// where a spot on the cloth is as it flies to the left, t: how far through a wave (0 to 1); the edge by the pole stays put
function uk_flagAt(u, v, t) { var a = 1 - Math.exp(-u / 13), k = 6.283 * (u / 24 - t) - v * 0.036; return [-u * 0.955 + 0.75 * a * Math.cos(k), v + 1.9 * a * Math.sin(k) + u * u * 0.0007]; }
// a shape on the cloth, bending with it, added to a canvas path or to anything else with the same three calls
function uk_cloth(c, pts, t) { pts.forEach(function (a, i) { var b = pts[(i + 1) % pts.length], n = Math.max(1, Math.round(Math.abs(b[0] - a[0]) / 6)), at = function (m) { return uk_flagAt(a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m, t); }, p = at(0), j, q, e; if (!i) c.moveTo(p[0], p[1]);
  for (j = 0; j < n; j++) { q = at((j + 0.5) / n); e = at((j + 1) / n); c.quadraticCurveTo(2 * q[0] - (p[0] + e[0]) / 2, 2 * q[1] - (p[1] + e[1]) / 2, e[0], e[1]); p = e; } }); c.closePath(); }
// the folds: strips down the cloth between two places in the wave
function uk_fold(c, c0, c1, t) { for (var i = -1; i < 4; i++) { var U = function (k, v) { return Math.max(0, Math.min(50, 24 * (i - 1 + t + (k + v * 0.036) / 6.283))); }, L = [[U(c0, 0), 0], [U(c1, 0), 0], [U(c1, 15), 15], [U(c1, 30), 30], [U(c0, 30), 30], [U(c0, 15), 15]]; if (L[1][0] + L[3][0] - L[0][0] - L[4][0] > 1) uk_cloth(c, L, t); } }
// everything the cloth is made of, in order: fn(colour, opacity, what to draw)
function uk_flag(C, dk, t, fn) { uk_FLAG.forEach(function (q) { fn(C.flag[q[0]], 1, function (c) { uk_cloth(c, q[1], t); }); }); [[-1.3, 1.3, C.sh, 0.2], [-0.2, 1.1, C.sh, 0.16], [2.5, 3.9, '#FFFFFF', dk ? 0.06 : 0.08]].forEach(function (f) { fn(f[2], f[3], function (c) { uk_fold(c, f[0], f[1], t); }); }); }
// how far through its wave it is in the picture that stands still
var uk_FLAG0 = 0.12;
