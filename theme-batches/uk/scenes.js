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
    brick: ['#C27557', '#A95B42', '#82443A', '#D79A7A'], red: ['#C8352B', '#96252A', '#651A20', '#E05B45'], sage: ['#94A470', '#6E8257', '#4C6548'], must: ['#E3A73E', '#B77D28', '#F4C869'], blue: ['#4E7685', '#335968', '#1E3B47'],
    gl: '#4C6E79', glHi: '#86A5A8', litw: '#F6DFA0', cur: '#E9DFC4', road: '#6C878C', roadDk: '#52707A', roadHi: '#A6BBB6', kerb: '#D7D2B8', pave: '#C2C3AC', paveLn: '#9DA491', paveHi: '#DEDDC6', sh: '#1E3B47', shO: 0.26, tar: '#7C8E8C', pud: '#D9DFCF', fox: '#C9793F', ink2: '#2E4C57', wood: '#8A5A3C', box: ['#CFC6A6', '#B3AB8C'], pan: '#FBF3DD'},
  D: {sky: ['#0A222B', '#14404B', '#3A6C70'], cl: ['#4B7D80', '#2B5B63', '#173F49', '#12343E'], hill: ['#2F626A', '#215058', '#194249', '#12343B'], hs: ['#28575F', '#1B454D', '#13363D', '#0D2930'], wall: '#4C7A7B', sheep: '#8FB0A8',
    riv: '#255863', rivHi: '#5E9391', rivDk: '#163F4A', st: ['#6F918B', '#436A6D', '#234B54'], slate: ['#26505B', '#173B46', '#0E2A33'], key: '#06171E', cream: ['#8FA596', '#5F7F7C', '#38585C'],
    brick: ['#6B4A42', '#4E3B3B', '#2F2E33', '#8A604E'], red: ['#A62D28', '#6A2025', '#3A181F', '#D25A3E'], sage: ['#46685A', '#2C4F4A', '#1A3A3A'], must: ['#EFAA45', '#A86A2A', '#FFD684'], blue: ['#26525F', '#173C48', '#0B2630'],
    gl: '#0E2E39', glHi: '#2C5A64', litw: '#F2B352', cur: '#C98236', road: '#163943', roadDk: '#0E2B34', roadHi: '#2F5F68', kerb: '#456B6E', pave: '#22484F', paveLn: '#15363E', paveHi: '#3A666B', sh: '#04141A', shO: 0.4, tar: '#17363E', pud: '#2F6069', fox: '#A8693A', ink2: '#0E2831', wood: '#4F3A33', box: ['#F4BC5C', '#D08F3C'], pan: '#FFE9B4'}
};

// ---------- things that also move: lists of parts, the engine paints the very same lists. The bus faces left, wheels at y 0; we see its left side ----------
var uk_BUS = {len: 330, h: 206, w: [78, 254], r: 24}, uk_BUSm = [[0, 0], [0, -190], [30, -206], [310, -206], [330, -190], [330, 0]];
function uk_wheel(C, r) { var o = '', i, a; for (i = 0; i < 8; i++) { a = i / 8 * Math.PI * 2; o += uk_c(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, r * 0.06); }
  return [{d: uk_c(0, 0, r), f: C.key}, {d: uk_c(0, 0, r * 0.66), f: C.slate[1]}, {d: uk_c(0, 0, r * 0.58), f: C.cream[1]}, {d: 'M' + PT(0, -r * 0.58) + 'A' + n1(r * 0.58) + ' ' + n1(r * 0.58) + ' 0 0 1 ' + PT(0, r * 0.58) + 'Z', f: C.cream[2]}, {d: uk_c(0, 0, r * 0.24), f: C.red[0]}, {d: o, f: C.key}, {d: uk_c(0, 0, r * 0.09), f: C.key}]; }
function uk_bus(C, dk) {
  var L = [], F = function (d, f, o) { L.push({d: d, f: f, o: o}); }, T = function (d, s, w, o) { L.push({d: d, s: s, w: w, o: o}); }, H = uk_hand(41), r = C.red, k = C.key, g = dk ? C.litw : C.glHi;
  // underneath, the open platform at the back, its stairs winding up inside
  F('M20 -34H322V-14H20Z', k); F('M276 -112H324V-20H276Z', dk ? C.box[1] : C.cream[2]); F('M276 -112H296Q292 -80 276 -56Z', r[2]); T('M280 -58L288 -58L288 -70L296 -70L296 -84L304 -84L304 -98L312 -98L312 -110', C.cream[0], 3);
  // the conductor, a badger with a ticket machine
  F('M291 -22V-58Q292 -70 301 -70Q312 -70 312 -58V-22Z', C.blue[1]); F('M301 -70Q312 -69 312 -58V-22H304Z', C.blue[2]); F('M292 -76Q290 -92 302 -93Q315 -93 314 -78Q312 -68 302 -67Q293 -67 292 -76Z', C.cream[0]); F('M294 -90L299 -92L298 -72L294 -74ZM306 -92L311 -89L311 -74L307 -72Z', k); F('M291 -90Q301 -100 313 -90L314 -87H290Z', C.blue[1]); F('M296 -46H307V-37H296Z', C.cream[2]); T('M294 -66L300 -46', C.cream[1], 1.6);
  // the half cab on the far (right hand) side with its driver, a hare in a cap, behind the bonnet
  F('M6 -122H62V-60H6Z', r[1]); F('M11 -116H36V-84H11Z', g); F('M40 -116H58V-84H40Z', k);
  F('M19 -84Q18 -97 26 -99Q35 -99 35 -86V-84Z', C.fox); F('M27 -98L30 -113L33 -112L32 -97Z', C.fox); F('M19 -96Q24 -104 33 -97L34 -94L17 -93Z', C.blue[2]); F(uk_e(22.6, -90.6, 1.2, 1.6), k);
  // the bonnet, the radiator's edge, mudguard and lamp
  F('M2 -86Q3 -90 10 -91L62 -94V-28H4Q1 -30 1 -40Z', r[0]); F('M4 -54L62 -58V-28H4Z', r[1]); F('M0 -88H8V-32H0Z', C.cream[2]); F('M0 -88H4V-32H0Z', C.cream[0]); F('M1 -92H7V-87H1Z', C.cream[1]); T('M18 -80L52 -82M18 -74L52 -76M18 -68L52 -70', r[2], 2.2);
  F('M-5 -56H5V-44H-5Z', C.cream[1]); F(uk_e(-5, -50, 3, 6.6), dk ? C.pan : C.cream[0]); F('M-4 -30H8V-20H-4Z', k);
  // the body: lower deck, the band between, the upper deck and its rounded dome
  F('M58 -120H278V-24H58Z', r[0]); F('M58 -46H278V-24H58Z', r[1]); F('M58 -48H278V-45H58Z', C.cream[0]); F('M318 -120H328V-22H318Z', r[0]); F('M270 -26H328V-18H270Z', k);
  F('M2 -118Q-1 -150 6 -182Q10 -202 34 -205Q160 -209 300 -205Q324 -203 328 -182Q332 -150 329 -118Z', r[0]); F('M10 -190Q16 -202 38 -204Q160 -208 298 -204Q318 -202 324 -190Q160 -196 10 -190Z', r[3]); F('M1 -132Q0 -124 2 -116H329L329.6 -132Z', r[1]);
  F('M0.4 -143H330V-125H0.4Z', C.cream[0]); F('M296 -143H330V-125H296Z', C.cream[1]);
  // an advertisement: a cup of tea
  F(H.q(96, -145, 122, 22), C.pan); F(H.q(99, -142.4, 116, 17), C.blue[1]); F('M146 -140H166Q166 -128 156 -128Q146 -128 146 -140Z', C.pan); T('M166 -138Q172 -138 170 -134Q168 -131 163 -131', C.pan, 2); F('M142 -127.6H170L167 -126H145Z', C.pan); F(H.q(106, -137, 28, 3) + H.q(110, -131, 20, 3) + H.q(180, -137, 28, 3) + H.q(180, -131, 21, 3), C.cream[2]);
  // windows: five below, six above, each with somebody else in it (or nobody)
  var lw = [[66, 38], [109, 38], [152, 38], [195, 38], [238, 34]], uw = [[8, 44], [60, 46], [112, 46], [164, 46], [216, 46], [268, 52]];
  lw.forEach(function (w) { F(H.q(w[0] - 2, -109, w[1] + 4, 45, 0.5), r[2]); F(H.q(w[0], -107, w[1], 41, 0.5), g); F('M' + PT(w[0], -107) + 'h' + w[1] + 'v5h' + -w[1] + 'Z', dk ? C.cur : C.gl, 0.8); });
  uw.forEach(function (w, j) { F(j ? H.q(w[0] - 2, -188, w[1] + 4, 40, 0.5) : 'M4 -148L7 -184Q8 -188 12 -188H54V-148Z', r[2]); F(j < 5 ? (j ? H.q(w[0], -186, w[1], 36, 0.5) : 'M7 -150L10 -182Q11 -186 14 -186H52V-150Z') : 'M268 -186H306Q317 -185 319 -174L321 -150H268Z', g); });
  // the steamed-up window with a round hole wiped in it, a cat looking out
  F('M164.6 -185.6H209.6V-150.4H164.6Z', dk ? '#F9D48C' : '#DDE3D6'); F('M176 -164Q174 -176 187 -177Q200 -176 199 -165Q198 -155 187 -155Q177 -155 176 -164Z', dk ? C.box[1] : C.gl); F('M179 -157Q178 -170 188 -171Q198 -170 197 -157Q188 -153 179 -157Z', C.cream[1]); F(uk_e(185, -164, 1.7, 2.2) + uk_e(192, -164, 1.7, 2.2), k); F('M181 -168L181 -176L187 -170ZM190 -171L195 -175L196 -167Z', C.cream[1]);
  // the others: a sheep, a fox with a paper, a mole, a heron, a cat
  F('M122 -150Q120 -170 134 -171Q149 -170 149 -150Z', C.sheep); F('M126 -160Q126 -167 133 -167Q140 -167 139 -159Q138 -152 132 -152Q126 -152 126 -160Z', k); F('M125 -163L119 -161L125 -158Z', k);
  F('M28 -150Q26 -168 36 -170Q48 -170 48 -150Z', C.fox); F('M29 -164L28 -176L36 -169ZM40 -169L47 -175L46 -163Z', C.fox); F('M28 -160L18 -156L30 -153Z', C.cream[0]); F(H.q(10, -163, 13, 13), C.cream[0]); T('M12 -160H20M12 -157H20M12 -154H18', C.slate[0], 1);
  F('M278 -150Q277 -176 285 -178Q292 -177 292 -150Z', C.slate[1]); F('M284 -178L268 -171L283 -172Z', C.must[1]);
  F('M116 -66Q114 -86 127 -87Q140 -86 140 -66Z', k); F('M119 -76L110 -73L119 -71Z', C.brick[3]); F('M204 -66Q203 -84 213 -85Q224 -84 224 -66Z', C.cream[2]); F('M205 -80L204 -91L212 -85ZM216 -85L223 -91L222 -79Z', C.cream[2]); F('M204 -74H223V-66H204Z', C.red[1]);
  // bars, the pole, filler cap, the number
  T('M66 -97H104M109 -97H147M152 -97H190M195 -97H233M238 -97H272M60 -176H106M112 -176H158M164 -176H210M216 -176H262', r[1], 1.8); T('M320 -112V-20', C.must[2], 3.2); F(H.q(222, -42, 14, 10), r[2]);
  F(H.q(300, -141, 18, 14, 0.4), k); T(uk_word('12', 304, -137.6, 7, 1.6), C.pan, 1.5);
  [78, 254].forEach(function (c) { F('M' + (c - 31) + ' -18Q' + (c - 30) + ' -52 ' + c + ' -52Q' + (c + 30) + ' -52 ' + (c + 31) + ' -18Z', k); });
  T('M47 -20Q48 -53 78 -53Q108 -53 109 -20', r[3], 3); T('M223 -20Q224 -53 254 -53Q284 -53 285 -20', r[2], 2.4);
  return L;
}
// a river launch, facing right, water at y 0
function uk_boat(C, dk) { var L = [], F = function (d, f) { L.push({d: d, f: f}); }, g = dk ? C.litw : C.glHi;
  F('M-56 -12L62 -15L50 3H-46Z', C.blue[2]); F('M-56 -12L62 -15L60.6 -11.6L-54.6 -8.6Z', C.red[0]); F('M-40 -13V-31H30L36 -14Z', C.cream[0]); F('M-40 -13V-19L34 -20L36 -14Z', C.cream[1]); F('M-36 -28H-24V-20H-36ZM-20 -28H-8V-20.4H-20ZM-4 -28H8V-20.6H-4ZM12 -28H26L29 -21H12Z', g); F('M-45 -34L34 -35L37 -31L-45 -30Z', C.blue[1]); F('M-28 -34H-17V-48H-28Z', C.red[0]); F('M-28 -44H-17V-48H-28Z', C.key); L.push({d: 'M56 -14V-30M-54 -12V-26', s: C.key, w: 1.6}); F('M-54 -26L-68 -23.4L-54 -20Z', C.red[0]);
  F('M42 -15Q41 -24 46 -24Q51 -24 51 -15.6Z', C.fox); F('M43 -23L42 -28L46 -24.6ZM47 -24.6L50 -28L50 -23Z', C.fox); return L; }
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

// ---------- the telephone box: front face 0..176, its left side going back to the horizon hz (in its own units), 8 rows of 3 panes a side ----------
var uk_ROW = 38.2;
function uk_box(p, C, dk, hz) {
  var H = uk_hand(6), r = C.red, i, k, d = '', e = '', sx = function (u) { return -44 * u; }, sy = function (u, y) { return hz + (y - hz) * (1 - 0.075 * u); }, S = function (u0, u1, y0, y1) { return uk_pg([[sx(u0), sy(u0, y0)], [sx(u1), sy(u1, y0)], [sx(u1), sy(u1, y1)], [sx(u0), sy(u0, y1)]]); };
  var top = -384, bot = top + 8 * uk_ROW, cols = [[26, 19], [49, 78], [131, 19]], sc = [[0.17, 0.3], [0.335, 0.7], [0.735, 0.87]];
  // the wedge it stands on, since the hill isn't level
  p.f(uk_pg([[sx(1) - 6, sy(1, -6)], [-6, -7], [182, -7], [184, 3], [-8, 12], [sx(1) - 8, sy(1, 6)]]), C.st[1]).f(uk_pg([[sx(1) - 6, sy(1, -6)], [-6, -7], [-8, 12], [sx(1) - 8, sy(1, 6)]]), C.st[0]);
  // the side that has the light
  p.f(S(0, 1, -6, -438), r[3]).f(S(0.12, 0.92, -72, -390), r[0]);
  sc.forEach(function (c) { for (i = 0; i < 8; i++) d += S(c[0], c[1], top + i * uk_ROW + 3.6, top + (i + 1) * uk_ROW - 1.4); }); uk_box.side = d; p.f(d, dk ? C.box[1] : C.glHi); if (!dk) { d = ''; sc.forEach(function (c, j) { for (i = 0; i < 8; i++) if ((i * 3 + j) % 4 < 2) d += S(c[0], c[1], top + i * uk_ROW + 3.6, top + (i + 1) * uk_ROW - 14); }); p.f(d, C.rivHi); }
  p.f(S(0.1, 0.94, -404, -424), dk ? C.litw : C.pan).f(S(0.1, 0.94, -12, -34), r[0]);
  // the front: posts, then the inside seen through the door: back wall, telephone, and the far side's panes
  p.f(uk_pg([[0, -6], [0, -438], [176, -438], [176, -6]]), r[0]).f(uk_r(161, -438, 15, 432), r[1]).s('M4.6 -14V-394M171 -14V-394', r[1], 1.6).f(H.q(20, -391, 136, 386, 0.2), r[1]);
  p.clip(uk_r(26, top, 124, bot - top), function () {
    p.f(uk_r(20, top - 4, 140, bot - top + 8), C.box[0]).f(uk_pg([[122, top - 4], [170, top - 4], [170, bot + 4], [122, bot + 4]]), dk ? C.gl : C.rivHi);
    if (dk) p.f(uk_pg([[20, top], [122, top], [122, top + 60], [20, top + 110]]), C.pan); else p.f(uk_pg([[20, top], [122, top], [122, top + 38], [20, top + 70]]), C.box[1]);
    // the backboard, the coin box, the dial, a notice; the receiver hangs by its cord
    p.f(H.q(36, -318, 70, 176, 0.5), dk ? C.wood : C.key).f(H.q(50, -302, 42, 78, 0.6), dk ? C.key : C.blue[1]).f(H.q(56, -296, 30, 8, 0.4), C.st[1]).f(uk_c(71, -262, 14), dk ? C.box[0] : C.st[0]).f(uk_c(71, -262, 6), C.key); for (d = '', i = 0; i < 10; i++) { k = 0.6 + i * 0.52; d += uk_c(71 + Math.cos(k) * 10, -262 + Math.sin(k) * 10, 1.9); } p.f(d, C.key);
    p.f(H.q(54, -218, 36, 22, 0.6), dk ? C.key : C.blue[1]).f(H.q(66, -212, 12, 7, 0.3), C.st[2]).f(H.q(64, -190, 32, 40, 0.8) , C.pan).s('M69 -181H90M69 -174H91M69 -167H83M69 -160H88', C.st[2], 1.6).s('M46 -290h-6v9h6', C.st[1], 2.4);
    p.s('M43 -286C36 -250 52 -240 44 -214C38 -196 46 -184 44 -168', C.st[2], 1.7).f('M38 -170Q34 -172 34 -166L36 -138Q37 -131 44 -132L50 -133L49 -140L44 -141L41 -163L46 -164L45 -171Z', dk ? C.key : C.ink2);
    p.f(H.q(20, -122, 104, 7, 0.4), dk ? C.wood : C.blue[1]).f(H.q(34, -134, 40, 12, 0.7), C.red[1]).f(H.q(38, -139, 34, 5, 0.5), C.sage[1]);
    d = ''; for (i = 0; i <= 8; i++) { k = top + i * uk_ROW; d += seg(122, hz + (k - hz) * 0.925, 176, k); } p.s(d + 'M122 -400V-60M129 -400V-60M150 -400V-60', dk ? C.must[1] : r[2], 3);
  });
  // the glazing bars, a lit edge on the left of each upright, the shade under each bar
  d = ''; for (i = 0; i <= 8; i++) d += uk_r(24, top - 2.4 + i * uk_ROW, 128, 4.8); [24, 45, 127, 150].forEach(function (x, j) { d += uk_r(x - (j === 3 ? 0 : 0), top - 2, j === 3 ? 4 : 4, bot - top + 4); }); p.f(d, r[0]);
  e = ''; for (i = 0; i < 8; i++) cols.forEach(function (c) { e += uk_r(c[0] + 2, top + 2.4 + i * uk_ROW, c[1] - 2, 3.4); }); p.f(e, C.sh, dk ? 0.3 : 0.32);
  d = ''; for (i = 0; i < 8; i++) cols.forEach(function (c) { d += uk_r(c[0] + 2, top + 2.4 + i * uk_ROW, c[1] - 2, uk_ROW - 4.8); }); uk_box.front = d;
  // kick panel, handle, hinges, chipped paint
  p.f(H.q(26, -70, 124, 54, 0.3), r[0]).f(H.q(32, -64, 112, 42, 0.3), r[1]).f(H.q(34, -61, 109, 38, 0.3), r[0]).f(H.q(20, -12, 136, 6, 0.3), r[2]).f(uk_r(24.6, -232, 4.4, 30), C.st[0]).f(uk_r(24, -236, 6, 5) + uk_r(24, -203, 6, 5), C.st[2]).f(uk_r(153, -340, 4.4, 14) + uk_r(153, -120, 4.4, 14), r[2]);
  p.f('M2 -19l3 -7l4 1l1 5l7 3l-6 3l-4 8l-4 -5ZM138 -18l8 -5l3 -6l3 7l-1 9l-7 1ZM57 -10l12 -2l8 2l-9 2ZM166 -52l4 5l-1 13l-3 -6ZM20 -300l3 3l-1 11l-3 -4Z', r[2]).f('M4 -18l2 -4l3 5l4 1l-5 3ZM144 -17l4 -4l1 7l-4 2Z', C.st[1]);
  // the lit panel over the door
  p.f(uk_r(0, -438, 176, 46), r[0]).f(uk_r(161, -438, 15, 46), r[1]).f(H.q(20, -428, 136, 28, 0.3), r[1]).f(H.q(23, -425.4, 130, 23, 0.3), dk ? '#FFF1C8' : C.pan).s(uk_word('TELEPHONE', 33, -419.6, 11.4, 2.44), C.key, 2.3).f(uk_r(0, -394, 176, 3), r[2]);
  // cornice, the curved pediments, the dome
  p.f('M' + PT(sx(1) + 6, sy(1, -442)) + 'C' + PT(-24, -474) + ' ' + PT(26, -483) + ' 84 -484C138 -483 158 -466 166 -446Z', r[1]).f('M' + PT(sx(1) + 6, sy(1, -442)) + 'C' + PT(-24, -474) + ' ' + PT(26, -483) + ' 84 -484C40 -478 16 -464 10 -446Z', r[3]);
  p.f('M' + PT(sx(1) - 4, sy(1, -430)) + 'L' + PT(sx(1) - 4, sy(1, -440)) + 'Q' + PT(-26, -459) + ' -4 -442V-430Z', r[3]).f('M-4 -430V-441Q88 -470 180 -441V-430Z', r[0]).f('M118 -458Q152 -451 180 -441V-430H130Z', r[1]).s('M10 -436Q88 -461 166 -436', r[2], 2.2).s('M-3 -441Q88 -470 179 -441', r[3], 2.2); }

// ---------- the lamp: cast iron, 0,0 at its foot ----------
function uk_lamp(p, C, dk) { var k = C.blue; p.f('M-13 0L-11 -12H-8L-7 -60L-4.4 -70V-404H4.4V-70L7 -60L8 -12H11L13 0Z', k[2]).f('M-13 0L-11 -12H-8L-7 -60L-4.4 -70V-404H-1.6V-68L-3 -58L-2 0Z', k[0]).f('M-9 -78H9V-70H-9ZM-7 -258H7V-251H-7ZM-9 -408H9V-400H-9Z', k[1]);
  p.s('M-34 -388H34M0 -388', k[2], 3.4).f(uk_c(-36, -388, 3.4) + uk_c(36, -388, 3.4), k[2]).s('M-46 -300C-40 -312 -20 -306 -5 -318M-5 -286C-18 -296 -34 -290 -46 -300', k[2], 3);
  p.f('M-12 -408L-23 -452H23L12 -408Z', dk ? C.pan : C.glHi).f('M2 -408L4 -452H23L12 -408Z', dk ? C.litw : C.gl).f('M-4 -412Q-7 -424 0 -432Q7 -424 4 -412Z', dk ? '#FFFFFF' : C.pan).s('M-12 -408L-23 -452M12 -408L23 -452M2 -408L4 -452', k[2], 2.4).f('M-28 -451H28L15 -470Q8 -473 6 -480H-6Q-8 -473 -15 -470Z', k[2]).f('M-28 -451H-6L-5 -480H-6Q-8 -473 -15 -470Z', k[0]).f(uk_c(0, -485, 4.6), k[1]); }
// the hanging basket (hook at 0,0): one ragged mass of leaves, geraniums and lobelia dabbed on
function uk_basket(C) { return [{d: 'M0 0L-22 30M0 0L24 30M0 0L2 28', s: C.key, w: 1.4}, {d: 'M-25 34Q-20 58 1 60Q23 58 27 33Z', f: C.wood}, {d: 'M-32 38C-40 30 -30 20 -23 24C-22 13 -9 12 -5 18C0 8 16 11 16 19C24 14 34 22 30 30C38 34 35 45 27 45C29 58 24 70 21 78C18 66 18 56 12 50C8 60 7 66 2 72C0 62 -2 54 -8 50C-13 62 -18 68 -25 86C-28 68 -24 56 -26 48C-34 50 -37 44 -32 38Z', f: C.sage[1]},
  {d: 'M12 50C22 50 28 40 24 28L30 30C38 34 35 45 27 45C29 58 24 70 21 78C18 66 18 56 12 50ZM-8 50C-13 62 -18 68 -25 86C-28 68 -24 56 -26 48C-20 52 -14 52 -8 50Z', f: C.sage[2]}, {d: 'M-24 30l7 -6l6 4l-1 7l-8 2ZM-4 20l7 -3l5 5l-4 6l-7 -1ZM16 28l6 -5l6 3l-1 7l-8 2ZM-32 42l5 -3l4 4l-4 5ZM-22 58l4 -3l4 4l-3 4ZM14 60l5 -2l2 5l-4 3Z', f: C.red[0]}, {d: 'M-14 38l6 -4l5 5l-5 4ZM6 38l5 -3l5 4l-4 5ZM-6 30l4 -2l3 3l-3 3ZM-28 68l4 0l1 4l-4 1Z', f: C.cream[0]}]; }

// ---------- the corgi, trotting right, ground at y 0: body, head, an ear, a leg ----------
var uk_CG = {ear: [44, -92], far: [57, -93], neck: [30, -60], legs: [[24, -27, 0], [-40, -27, 1], [33, -28, 0], [-31, -28, 1]]};
function uk_corgi(C) { var f = C.fox, fd = C.brick[1], y = C.must, c = C.cream; return {
  body: [{d: 'M-52 -50C-60 -58 -70 -56 -67 -48C-65 -42 -58 -42 -53 -43Z', f: fd}, {d: 'M-59 -40Q-61 -57 -44 -60L-22 -58V-20H-44Q-58 -23 -59 -40Z', f: f}, {d: 'M-59 -40Q-59 -22 -44 -19L-33 -21Q-45 -26 -48 -44Q-52 -38 -59 -40Z', f: c[0]},
    {d: 'M30 -58Q49 -50 47 -34Q43 -22 28 -20L18 -24Z', f: c[0]}, {d: 'M-46 -61Q-10 -69 22 -67Q37 -62 38 -46Q38 -31 26 -23Q-8 -15 -41 -21Q-50 -40 -46 -61Z', f: y[0]}, {d: 'M-45 -36Q-6 -27 37 -42Q36 -29 26 -23Q-8 -15 -41 -21Q-45 -29 -45 -36Z', f: y[1]}, {d: 'M-43 -59Q-10 -66 18 -64L17 -60Q-10 -62 -44 -54Z', f: y[2]}, {d: 'M-14 -65Q-19 -40 -12 -17.6M4 -30L14 -33L15 -26L6 -24Z', s: C.wood, w: 1.4, o: 0.7}],
  hood: [{d: 'M14 -66Q18 -80 34 -78Q50 -70 49 -55Q43 -44 33 -46Q18 -51 14 -66Z', f: y[0]}, {d: 'M49 -55Q43 -44 33 -46Q22 -49 16 -61Q30 -52 49 -62Z', f: y[1]}, {d: uk_c(39, -46.4, 2.2), f: C.key}],
  head: [{d: 'M30 -78Q30 -96 48 -98Q62 -98 67 -86L82 -79Q88 -75 84 -69Q74 -62 60 -62Q48 -58 38 -63Q30 -69 30 -78Z', f: f}, {d: 'M85 -73Q83 -65 73 -63.6Q66 -62 60 -62Q50 -58 41 -61.6Q47 -64 54 -69Q58 -78 68 -81L80 -80Q86 -77 85 -73Z', f: c[0]}, {d: 'M53 -97.6Q62 -96 66 -87L71 -83.6L66 -80Q58 -86 53 -97.6Z', f: c[0]}, {d: 'M60 -62Q48 -58 38 -63Q31 -68 30 -76Q38 -66 54 -66Z', f: fd}, {d: 'M78 -81Q86 -82 86.4 -77Q85 -73 80 -75Z' + uk_e(60.6, -82, 2.7, 3.1), f: C.key}, {d: uk_c(61.4, -83.2, 0.9), f: '#FFFFFF'}, {d: 'M80 -75Q78 -69 69 -69.4', s: C.key, w: 1.6}, {d: 'M70 -69Q76 -69 77 -71Q79 -60 73 -60Q69 -61 70 -69Z', f: C.red[3]}],
  ear: [{d: 'M-13.6 9Q-18 -14 -8.4 -24.6Q-6 -26 -3.6 -23.6Q7 -14 9.4 1Z', f: f}, {d: 'M-9.4 4Q-12.4 -10 -6.8 -18Q2 -11 4.4 0Z', f: C.brick[3]}],
  far: [{d: 'M-7 4Q-6 -14 3 -22.6Q5 -24 7 -21.6Q12 -12 8 7Z', f: fd}],
  leg: [{d: 'M-7 -4Q-8 8 -6 16L-7 25Q-7 27 -4 27H7Q9 24 6 22L4 20Q7 8 7 -4Z', f: f}, {d: 'M-6 13L-7 25Q-7 27 -4 27H7Q9 24 6 22L4 20L5.6 13Q0 10 -6 13Z', f: c[0]}]}; }
// a pigeon facing right, feet at y 0: body, then head (pivot 7,-15)
function uk_pigeon(C) { var s = C.slate; return {body: [{d: 'M1 -6V0H4M5 -6V0H8', s: C.red[3], w: 1.5}, {d: 'M-20 -4L-12 -12Q-4 -20 6 -18Q14 -15 11 -8Q6 -3 -4 -5L-14 -3Z', f: s[0]}, {d: 'M-14 -7Q-6 -14 4 -11Q0 -6 -8 -6Z', f: s[1]}, {d: 'M-11 -8L-4 -11L-3 -9L-9 -6.4ZM-6 -7L1 -10L2 -8.4L-3 -6Z', f: C.key}], head: [{d: 'M4 -13Q4 -24 11 -25Q17 -24 16 -19Q14 -12 12 -8Q5 -8 4 -13Z', f: s[2]}, {d: 'M5 -15Q9 -12 14 -14L12.6 -9.6Q7 -8 4.6 -12Z', f: C.sage[1]}, {d: 'M16 -21L21 -19L16 -18Z', f: C.cream[2]}, {d: uk_c(12.6, -20.6, 1.1), f: C.red[3]}]}; }

// ---------- one tower of the bridge, standing at 0,0 in the water ----------
function uk_tower(p, C, dk, flip) { var a = C.st, k = C.slate, i; p.g('scale(' + flip + ' 1)', function () { if (flip < 0) a = a.slice(); 
    p.f('M-28 6L-25 -30H25L28 6Z', a[1]).f(flip > 0 ? 'M8 6V-30H25L28 6Z' : 'M-8 6V-30H-25L-28 6Z', a[2]).f('M-28 -34H28V-28H-28Z', a[0]);
    p.f('M-18 -34V-140H18V-34Z', a[1]).f(flip > 0 ? 'M8 -34V-140H18V-34Z' : 'M-8 -34V-140H-18V-34Z', a[2]).f(flip > 0 ? 'M-18 -34V-140H-10V-34Z' : 'M18 -34V-140H10V-34Z', a[0]).f('M-20 -72H20V-68.6H-20ZM-20 -106H20V-103H-20Z', a[0]);
    p.f('M-5 -38V-58Q-5 -65 0 -67Q5 -65 5 -58V-38ZM-7.6 -78V-92Q-7 -97 -4.4 -99Q-1.6 -97 -1.2 -92V-78ZM1.2 -78V-92Q1.6 -97 4.4 -99Q7 -97 7.6 -92V-78ZM-6 -112V-124Q-5 -130 0 -132Q5 -130 6 -124V-112Z', dk ? C.litw : C.ink2);
    p.f('M-23 -146H23L20 -138H-20Z', a[0]).f('M-15 -146L-5 -190H5L15 -146Z', k[1]).f(flip > 0 ? 'M1 -146L1.6 -190H5L15 -146Z' : 'M-1 -146L-1.6 -190H-5L-15 -146Z', k[2]).f('M-6 -146V-158L0 -168L6 -158V-146Z', a[1]).f('M-2.4 -148V-156H2.4V-148Z', dk ? C.litw : C.ink2);
    p.f('M-23 -146V-164L-19.4 -180L-15.8 -164V-146ZM15.8 -146V-162L19.4 -178L23 -162V-146Z', a[1]).f('M-24 -163L-19.4 -183L-14.8 -163ZM14.8 -161L19.4 -181L24 -161Z', k[1]).s('M0 -190V-202M-5 -190H5', C.key, 1.8); }); }

// ---------- where everything sits, in the picture's own units: 800 high on a computer, 844 on a phone; D is how wide that makes it ----------
function uk_geo(W, H) { var ph = H > W, G;
  if (ph) { var S = H / 844, D = W / S, T = Math.min(D * 0.385, 330); G = {ph: ph, S: S, oy: 0, D: D, T: T, hz: 372, base: 514, kt: 0.86, busY: 634, nk: 654, by: 746, br: [Math.max(T + (D - T) * 0.5, T + 104), 0.94], box: [D - 118, 0.76], lamp: null, bus: [D * 0.02 + Math.max(0, T - 160), 0.74], dog: [D * 0.27, 796, 0.92], pig: [[D * 0.56, 812, 0.9, 1], [D * 0.66, 822, 0.9, -1]], bot: 844, sl: 0.07, list: ['tea', 'tall', 'stucco', 'pub', 'tall2', 'stucco2']}; }
  else { S = Math.min(H / 800, W / 1100); D = W / S; T = Math.min(D * 0.42, 780); G = {ph: ph, S: S, oy: H - 800 * S, D: D, T: T, hz: 398, base: 572, kt: 1, busY: 636, nk: 660, by: 714, br: [T + (D - 195 - T) * 0.55, 1.06], box: [D - 150, 1], lamp: [D - 268, 684], bus: [T - 64, 1], dog: [T + (D - T) * 0.3, 768, 1.12], pig: [[T * 0.42, 742, 1.15, 1], [T * 0.52, 756, 1.15, -1], [T * 0.36, 764, 1.15, 1]], bot: 800, sl: 0.085, list: ['pub', 'tea', 'tall', 'stucco', 'tall2', 'stucco2', 'tea', 'tall']}; }
  G.boat = ph ? [T + 60, G.hz + 58, 0.8] : [T + (D - T) * 0.45, G.hz + 86, 1.05]; G.top = -G.oy / G.S; return G; }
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
    p.at('br', 'translate(' + PT(bx, by) + ') scale(' + n1(bs * 100) / 100 + ')');
    if (still) p.g('translate(' + PT(G.boat[0], G.boat[1]) + ') scale(' + G.boat[2] + ')', function () { p.parts(uk_boat(C, dk)); });
    // the near bank's wall: coping, stones, a lit top
    var wt = emb - 32; p.f(uk_pg([[T - 30, wt + 5], [D + 50, wt + 5 + sl(D)], [D + 50, emb + 20], [T - 30, emb + 20]]), C.st[1]); d = ''; e = ''; for (i = 0; i < (ph ? 9 : 26); i++) { x = R(T + 10, D + 10); y = wt + 8 + Math.floor(R(0, 3)) * 8 + sl(x); (i % 3 ? function (s) { d += s; } : function (s) { e += s; })(uk_pg([[x, y + R(-1, 1)], [x + R(14, 26), y + R(-1, 1)], [x + R(14, 26), y + 6], [x + 1, y + 6]])); } p.f(d, C.st[2], 0.55).f(e, C.st[0], 0.7).f(uk_pg([[T - 30, wt], [D + 50, wt + sl(D)], [D + 50, wt + 7 + sl(D)], [T - 30, wt + 7]]), C.st[0]).f(uk_pg([[T - 30, wt + 7], [D + 50, wt + 7 + sl(D)], [D + 50, wt + 10 + sl(D)], [T - 30, wt + 10]]), C.st[2]);
    // the pub's side wall, going away round the corner
    // ---- the terrace, down the hill
    p.def('ter', function () { x = T; G.list.forEach(function (n, j) { var kt = G.kt, w = {pub: 150, tea: 190, tall: 106, stucco: 118, tall2: 106, stucco2: 118}[n], first = !j; if (x < -10) return; x -= w * kt; y = G.base + sl(x + w * kt * 0.6) ; if (first) y = G.base;
      var q = {p: p, C: C, H: uk_hand(100 + j * 7), dk: dk, K: {wn: [], ch: [], clock: null, steam: null, cat: null}, x: 0, y: 0}, mk = function () {
        if (first) { var hh = n === 'pub' ? 160 : 232; p.f(uk_pg([[w - 1, 8], [w - 1, -hh], [w + 21, -hh + (n === 'pub' ? 2 : 10)], [w + 21, -5]]), n === 'pub' ? C.cream[2] : C.brick[2]).f(uk_pg([[w - 1, 8], [w - 1, n === 'pub' ? -80 : -20], [w + 21, n === 'pub' ? -77 : -26], [w + 21, -5]]), n === 'pub' ? C.blue[2] : C.key, n === 'pub' ? 1 : 0.35); }
        if (n === 'pub') uk_pub(q, {}); else if (n === 'tea') uk_tea(q); else if (n === 'tall') uk_tall(q, {}); else if (n === 'stucco') uk_stucco(q, {cat: 1}); else if (n === 'tall2') uk_tall(q, {seed: 19, b: [C.sage[0], C.slate[0], C.slate[1], C.cream[1]]}); else uk_stucco(q, {seed: 44, wall: [C.cream[1], C.cream[2], C.st[2]], door: [C.red[0], C.red[1]], lo: 1}); };
      p.g('translate(' + PT(x, y) + ') scale(' + kt + ')', mk); var ox = x, oy = y;
      q.K.wn.forEach(function (o) { K.wn.push([ox + o[0] * kt, oy + o[1] * kt, o[2] * kt, o[3] * kt, o[4], o[5]]); }); q.K.ch.forEach(function (o) { K.ch.push([ox + o[0] * kt, oy + o[1] * kt]); }); ['clock', 'steam', 'cat'].forEach(function (s) { var o = q.K[s]; if (o && !K[s]) K[s] = [ox + o[0] * kt, oy + o[1] * kt, (o[2] || 0) * kt]; }); }); });
    p.at('ter', '');
    if (K.clock && still) uk_hands(p, K.clock, C, dk ? [9, 20] : [4, 5]);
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
      d = uk_pg(uk_BUSm.map(function (m) { return [ux + m[0] * bs2, uy + 3 - m[1] * bs2]; })); p.clip(road, function () { p.f(d, C.road, 0.75); }).clip(pave, function () { p.f(d, C.pave, 0.8); });
      uk_bands(-60, D + 60, uy - 4, G.bot + 6, 9, 5).forEach(function (b, j) { p.clip(b, function () { p.at('bus', 'translate(' + PT(ux + (j ? 3 : -3), uy + 3) + ') scale(' + bs2 + ' ' + -bs2 + ')', ' opacity="' + (dk ? 0.5 : 0.4) + '"'); }); });
      p.f(uk_pg([[ux + 20 * bs2, uy - 2], [ux + 336 * bs2, uy - 1], [ux + 350 * bs2, uy + 6], [ux + 30 * bs2, uy + 5]]), C.sh, dk ? 0.6 : 0.45); p.f(G.kerb[0], C.kerb).f(G.kerb[1], C.paveLn).at('bus', 'translate(' + PT(ux, uy) + ') ' + rot + ' scale(' + bs2 + ')'); }
    else p.f(G.kerb[0], C.kerb).f(G.kerb[1], C.paveLn);
  }); mid.raw = p.out();

  // ---- in front: the lamp, the telephone box and what the pavement makes of them, the corgi, the pigeons
  p = uk_pen(uid + 'n'); p.g(all, function () {
    var L = G.lamp, Q = G.box, bx = Q[0], bs = Q[1], by = G.by, hb = (hz - by) / bs, pd = ph ? [D * 0.36, 1.06] : [D - 452, 1.5];
    p.def('box', function () { uk_box(p, C, dk, hb); }); if (L) p.def('lamp', function () { uk_lamp(p, C, dk); if (still) p.g('translate(-46 -300)', function () { p.parts(uk_basket(C)); }); });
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
    if (still) { G.pig.forEach(function (q, j) { var P = uk_pigeon(C); p.g('translate(' + PT(q[0], q[1]) + ') scale(' + q[2] * q[3] + ' ' + q[2] + ')', function () { p.f('M-14 1h26l-3 2h-18Z', C.sh, 0.3).parts(P.body); p.g(j === 1 ? 'rotate(62 5 -11)' : '', function () { p.parts(P.head); }); }); });
      var g = G.dog, dg = function () { uk_dogStill(p, C); }; p.def('dog', dg); uk_bands(-60, D + 60, g[1] - 2, G.bot + 10, 13, 5).forEach(function (b, j) { p.clip(b, function () { p.at('dog', 'translate(' + PT(g[0] + (j ? 2 : -2), g[1] + 3) + ') scale(' + g[2] + ' ' + -g[2] + ')', ' opacity="' + (dk ? 0.5 : 0.45) + '"'); }); }); p.f(uk_pg([[g[0] - 50 * g[2], g[1]], [g[0] + 44 * g[2], g[1] - 2], [g[0] + 66 * g[2], g[1] + 4], [g[0] - 34 * g[2], g[1] + 5]]), C.sh, 0.34).at('dog', 'translate(' + PT(g[0], g[1]) + ') scale(' + g[2] + ')'); }
  }); near.raw = p.out();
  if (ANIM) { ANIM.G = G; ANIM.K = K; ANIM.pud = G.pud; ANIM.pane = [uk_box.side, uk_box.front]; }
  return {sky: 'linear-gradient(180deg,' + C.sky[0] + ' 0%,' + C.sky[1] + ' ' + Math.round((G.oy + hz * 0.62 * S) / H * 100) + '%,' + C.sky[2] + ' ' + Math.round((G.oy + hz * S) / H * 100) + '%)', far: far, mid: mid, near: near};
};
// the corgi in mid trot, one leg set forward
function uk_dogStill(p, C) { var P = uk_corgi(C), J = uk_CG; J.legs.slice().reverse().forEach(function (l, j) { p.g('translate(' + l[0] + ' ' + l[1] + ') rotate(' + [-20, 16, 18, -14][j] + ')', function () { p.parts(P.leg); if (j < 2) p.f(P.leg[0].d, C.sh, 0.3); }); if (j === 1) p.parts(P.body); }); p.parts(P.hood).g('translate(' + J.far + ') rotate(4)', function () { p.parts(P.far); }).parts(P.head).g('translate(' + J.ear + ') rotate(-3)', function () { p.parts(P.ear); }); }
function uk_hands(p, k, C, t) { var h = (t[0] % 12 + t[1] / 60) / 6 * Math.PI, m = t[1] / 30 * Math.PI, s = k[2] / 17.4; p.s(seg(k[0], k[1], k[0] + Math.sin(h) * 8 * s, k[1] - Math.cos(h) * 8 * s), C.key, 2.8 * s).s(seg(k[0], k[1], k[0] + Math.sin(m) * 12.4 * s, k[1] - Math.cos(m) * 12.4 * s), C.key, 1.8 * s).f(uk_c(k[0], k[1], 1.7 * s), C.key); }
// the whole bridge about 0,0 at the water: chains, side spans, two towers, the high footbridge; the leaves too when nothing moves
function uk_bridge(p, C, dk, leaves) { var a = C.st, f;
  [1, -1].forEach(function (f) { p.g('scale(' + f + ' 1)', function () { p.f('M92 -46H420V-36H92Z', f > 0 ? a[1] : a[0]).f('M92 -49H420V-45H92Z', C.red[0]).s('M108 -118Q150 -62 214 -56Q258 -60 298 -86', C.key, 3).f('M294 -46V-94H304V-46Z', a[1]).f('M292 -97H306V-92H292Z', a[0]).s('M124 -99V-48M142 -80V-48M160 -69V-48M178 -62V-48M196 -58V-48M232 -58V-48M250 -62V-48M268 -69V-48M284 -78V-48', C.key, 1.2).f('M200 6L203 -50H222L225 6Z', a[1]).f(f > 0 ? 'M214 -50H222L225 6H214Z' : 'M203 -50H210L208 6H200Z', f > 0 ? a[2] : a[2]).f('M198 -54H227V-49H198Z', a[0]); }); });
  p.f('M-76 -122H76V-109H-76Z', C.blue[0]).f('M-76 -124H76V-121H-76ZM-76 -111H76V-108H-76Z', C.cream[0]).s('M-74 -111L-60 -121L-46 -111L-32 -121L-18 -111L-4 -121L10 -111L24 -121L38 -111L52 -121L66 -111L74 -117', C.cream[1], 1.2);
  if (leaves) { p.g('translate(-76 -42)', function () { p.parts(uk_leaf(C)); }).g('translate(76 -42) scale(-1 1)', function () { p.parts(uk_leaf(C)); }); }
  p.g('translate(-94 0)', function () { uk_tower(p, C, dk, 1); }).g('translate(94 0)', function () { uk_tower(p, C, dk, 1); }); }
