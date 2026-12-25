// -- batch railway
// ---------- drawing helpers: a "pen" collects finished SVG (fills, strokes, gradients, reused shapes) for a layer's raw part ----------
function railway_pen(uid) {
  var o = '', defs = '', n = 0, top = '<g fill="none" stroke-linecap="round" stroke-linejoin="round">', memo = {};
  var st = function (s) { return s.map(function (q) { return '<stop offset="' + q[0] + '" stop-color="' + q[1] + '"' + (q[2] == null ? '' : ' stop-opacity="' + q[2] + '"') + '/>'; }).join(''); };
  var sq = function (d) { return d.replace(/\s*([A-Za-z,])\s*/g, '$1').replace(/ -/g, '-').replace(/(^|[^0-9.])0\./g, '$1.'); };
  var P = {
    // a gradient spec ({v: [y0, y1, stops]}, {h: [x0, x1, stops]}, {r: [cx, cy, r, stops]}) or a colour, as a fill
    c: function (f) { if (typeof f === 'string') return f; var key = JSON.stringify(f); if (memo[key]) return memo[key]; var id = uid + (++n), a = f.v || f.h || f.r;
      defs += f.r ? '<radialGradient id="' + id + '" gradientUnits="userSpaceOnUse" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="' + n1(a[2]) + '">' + st(a[3]) + '</radialGradient>'
        : '<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" ' + (f.v ? 'x1="0" x2="0" y1="' + n1(a[0]) + '" y2="' + n1(a[1]) : 'y1="0" y2="0" x1="' + n1(a[0]) + '" x2="' + n1(a[1])) + '">' + st(a[2]) + '</linearGradient>';
      return (memo[key] = 'url(#' + id + ')'); },
    f: function (d, c, op) { if (d) o += '<path d="' + sq(d) + '" fill="' + P.c(c) + '"' + (op == null ? '' : ' opacity="' + op + '"') + '/>'; return P; },
    s: function (d, c, w, op) { if (d) o += '<path d="' + sq(d) + '" stroke="' + P.c(c) + '" stroke-width="' + Math.round(w * 100) / 100 + '"' + (op == null ? '' : ' opacity="' + op + '"') + '/>'; return P; },
    // a list of parts (the engine draws the same lists on its canvas)
    parts: function (L) { L.forEach(function (p) { if (p.s) P.s(p.d, p.s, p.w, p.o); else P.f(p.d, p.f, p.o); }); return P; },
    g: function (tf, fn, ex) { o += '<g transform="' + tf + '"' + (ex || '') + '>'; fn(); o += '</g>'; return P; },
    def: function (k, fn) { if (memo['#' + k]) return P; memo['#' + k] = 1; var was = o; o = ''; fn(); defs += '<g id="' + uid + k + '">' + o + '</g>'; o = was; return P; },
    clip: function (d, fn) { var id = uid + 'c' + (++n); defs += '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath>'; o += '<g clip-path="url(#' + id + ')">'; fn(); o += '</g>'; return P; },
    at: function (k, tf) { o += '<use href="#' + uid + k + '" transform="' + tf + '"/>'; return P; },
    use: function (k, x, y, sx, sy) { o += '<use href="#' + uid + k + '" transform="translate(' + PT(x, y) + ') scale(' + Math.round(sx * 1000) / 1000 + ' ' + Math.round((sy == null ? Math.abs(sx) : sy) * 1000) / 1000 + ')"/>'; return P; },
    out: function () { return (defs ? '<defs>' + defs + '</defs>' : '') + top + o + '</g>'; }
  };
  return P;
}
function railway_r(x, y, w, h) { return w > 0 && h > 0 ? rect(x, y, w, h) : ''; }
function railway_rr(x, y, w, h, r) { return w > 0 && h > 0 ? rrect(x, y, w, h, r) : ''; }
function railway_e(x, y, a, b) { return 'M' + PT(x - a, y) + 'a' + n1(a) + ' ' + n1(b) + ' 0 1 1 ' + n1(2 * a) + ' 0a' + n1(a) + ' ' + n1(b) + ' 0 1 1 ' + n1(-2 * a) + ' 0Z'; }
function railway_c(x, y, r) { return railway_e(x, y, r, r); }
function railway_pg(p) { return 'M' + p.map(function (q) { return PT(q[0], q[1]); }).join('L') + 'Z'; }
function railway_ln(p) { return 'M' + p.map(function (q) { return PT(q[0], q[1]); }).join('L'); }
// a smooth curve through points
function railway_sm(p, z) { var n = p.length, g = function (i) { return z ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; }, d = 'M' + PT(p[0][0], p[0][1]);
  for (var i = 0; i < (z ? n : n - 1); i++) { var a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2); d += 'C' + PT(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6) + ' ' + PT(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6) + ' ' + PT(c[0], c[1]); } return d + (z ? 'Z' : ''); }
// numerals on a 4 x 6 grid, as lines
function railway_num(s, x, y, h) { var G = {2: [[0, 1], [1, 0], [3, 0], [4, 1], [4, 2.2], [0, 6], [4, 6]], 4: [[3, 6], [3, 0], [0, 4], [4, 4]], 7: [[0, 0], [4, 0], [1.4, 6]]}, u = h / 6; return s.split('').map(function (k, i) { return railway_ln(G[k].map(function (q) { return [x + (q[0] + i * 5.4) * u, y + q[1] * u]; })); }).join(''); }

// ---------- the colours ----------
var railway_C = {
  L: {wall: '#F6E0B7', wall2: '#F1D6A6', wallLn: '#DDBB86', wallHi: '#FBEBCB', slope: '#DDAE72', slope2: '#D3A165', slopeLn: '#B98348', beam: '#B9773C', beamHi: '#D9985A', beamDk: '#8C5526',
    frame: '#FFF7E6', frameSh: '#D9B98A', sky: ['#7CCBF2', '#C6EAF7', '#FFF3D2'], sun: '#FFF6D0', cloud: '#FFFFFF', far: '#8CC9A8', roofs: '#E08A66',
    box: ['#E0503F', '#2E9C86', '#F4B53C', '#4B78C9'], boxWin: '#FFF3D8', paper: '#FFFAEC', ink: '#46505E', shelf: '#C98B4E', shelfHi: '#E5AE70', shelfDk: '#98622F',
    rk: ['#C9CFE0', '#A9B2CC', '#8790B2', '#6E7699', '#575F82'], snow: '#FFFFFF', snowSh: '#D5E2F6', turf: ['#A8DC7E', '#86C765', '#64AE55', '#4A944C', '#357A44'], path: '#EFD9A6', pathDk: '#D8BA7E',
    lake: ['#8FE3E6', '#4CC3D6', '#2496BC'], lakeHi: '#E9FFFB', st: ['#F6E3BD', '#E4C591', '#C79F69', '#9D7748'], dark: '#2B2A3C',
    tree: ['#B9E68A', '#5DB35A', '#2F8A54', '#1F6B4A'], frost: '#EFFFE4', disc: '#A8703C', discDk: '#7C4E28', ball: ['#FFC861', '#F2963E', '#CF6B2C'],
    hw: ['#FFF4DC', '#FFD98C', '#F6B8A2', '#BFE3D6', '#FBE7B4', '#CFE0F6'], hr: ['#D9573F', '#3F7FB0', '#B4482F', '#2F8E86', '#E08A35', '#7B5BA6'], tim: '#7A4B2C', win: '#5C86A8', winHi: '#A9D3E4', door: '#8C4A2E', chim: '#B4643F',
    brick: '#E77C5B', brickHi: '#F59A78', brickDk: '#C45C40', quoin: '#FFEFD0', slate: '#3F8F92', slateHi: '#63B2AE', slateDk: '#2C6E74', brass: '#F4BE45', brassDk: '#C78A22', face: '#FFFDF2', plat: '#EFE2C8', platDk: '#CDB78E', edge: '#FFFFFF',
    bal: '#C6B49A', balDk: '#A8947A', balHi: '#DDCDB4', slp: '#8A5A38', slpHi: '#A9754C', rail: '#7C8796', railHi: '#E9F1F6',
    wd: ['#E2A766', '#CF8D4B', '#B47237', '#8C5526'], wdLn: '#B9793F', grassHi: '#C7EE94', shadow: 'rgba(60,40,50,0.22)', mug: '#FFFFFF', mugSh: '#D9DEEE', mugBand: '#2E9C86', cocoa: '#7A4527', cream: '#FFF6E6',
    ctl: '#3C4A66', ctlHi: '#5C6E92', ctlDk: '#28324A', red: '#E2483A', redDk: '#AE2F2A', grn: '#38D07A', lamp: '#F7B733', lampHi: '#FFDD85', lampDk: '#C98516', lampIn: '#FFF7DC', cat: '#8C7F92', catDk: '#6A5F74', catHi: '#B9ADC0', fl: ['#FF7F9C', '#FFFFFF', '#FFD34E', '#A98BF0'], wheel: ['#E2483A', '#F7B733', '#2E9C86', '#4B78C9'],
    lco: {g: ['#A6F0C9', '#3DB982', '#1F8F62', '#136A48', '#0D4F38'], k: ['#8A95AC', '#49536A', '#2C3242', '#1D212D'], b: ['#FFF0B0', '#F6C24A', '#C48A24', '#8E5E18'], cu: ['#FFD9B8', '#E08B52', '#A2512C'], r: ['#F4705C', '#D9402F', '#A02A26'], st: ['#FFFFFF', '#CBD5DF', '#8995A5'], ln: '#FFDD7C', in: '#4A3730', glass: '#BFE6F0', coal: '#262A35', coalHi: '#5A6377'},
    coach: {top: ['#FFF8E4', '#FCE9BF', '#EBCF97'], bot: ['#EC6250', '#CF3F35', '#9E2A2B'], roof: ['#A9A3B4', '#6E6880', '#4B465E'], ln: '#FFDD7C', win: '#7FBBD6', winHi: '#D5F1F7', fr: '#8E3A2B', k: '#2C3242'},
    lco2: {g: ['#FFC1A6', '#F0694E', '#D13C34', '#9C2730', '#701B2A']}, coach2: {top: ['#FFFAEC', '#FFEFD0', '#E9D3A6'], bot: ['#6CCBC6', '#2C9C9C', '#1C6E78']}},
  D: {wall: '#2C2354', wall2: '#271F4C', wallLn: '#1B1539', wallHi: '#382D68', slope: '#221A45', slope2: '#1D163C', slopeLn: '#130E2B', beam: '#3E2C5C', beamHi: '#5B4683', beamDk: '#1D1438',
    frame: '#8A7FC4', frameSh: '#4A3F82', sky: ['#121B52', '#25347C', '#4A57A8'], sun: '#FFF5D6', cloud: '#4B5AA6', far: '#1B2560', roofs: '#1B2560',
    box: ['#7E2F55', '#1F5C6E', '#8E6436', '#34408C'], boxWin: '#4C4580', paper: '#6E66A4', ink: '#241C49', shelf: '#4A3564', shelfHi: '#6D5490', shelfDk: '#251A42',
    rk: ['#8088CC', '#5D66AE', '#454D92', '#343B78', '#262C60'], snow: '#DCE4FF', snowSh: '#9AA6E6', turf: ['#3A8A78', '#28706A', '#1F5A5C', '#18474E', '#113640'], path: '#7A6E86', pathDk: '#564E70',
    lake: ['#3E7CC4', '#24539E', '#173A7A'], lakeHi: '#BFE6FF', st: ['#B79C9A', '#8D7788', '#66567A', '#453A62'], dark: '#0D0A20',
    tree: ['#4FA886', '#256B62', '#174E52', '#103B44'], frost: '#9ADCC4', disc: '#4E3550', discDk: '#33223C', ball: ['#B8743C', '#8A4C3A', '#5E3238'],
    hw: ['#9C8DA6', '#9A7C74', '#8E6480', '#64809A', '#94867E', '#6C76A6'], hr: ['#7E3048', '#2A4680', '#6A2A42', '#1E5566', '#7E4A3A', '#48367A'], tim: '#33213E', win: '#FFD27A', winHi: '#FFF0BC', door: '#4A2638', chim: '#5C3448',
    brick: '#96484E', brickHi: '#B45E58', brickDk: '#6E3246', quoin: '#C6AE9E', slate: '#23576E', slateHi: '#367A8C', slateDk: '#183E56', brass: '#F0B645', brassDk: '#A8701E', face: '#FFF3C4', plat: '#7E7490', platDk: '#544C6E', edge: '#C8BEDA',
    bal: '#544C64', balDk: '#40394F', balHi: '#6C6480', slp: '#33243A', slpHi: '#4C3850', rail: '#77809E', railHi: '#CBD6F2',
    wd: ['#6A4664', '#573853', '#432A44', '#2C1A32'], wdLn: '#3A2440', grassHi: '#4FA886', shadow: 'rgba(6,4,24,0.42)', mug: '#A7A3CC', mugSh: '#6A659A', mugBand: '#1F6E70', cocoa: '#3A2130', cream: '#BDB2C6',
    ctl: '#262E50', ctlHi: '#40497A', ctlDk: '#171C38', red: '#E04A44', redDk: '#8E2A38', grn: '#45E88C', lamp: '#8A6440', lampHi: '#B48A56', lampDk: '#5A3E38', lampIn: '#4E4460', cat: '#4A4276', catDk: '#332C5C', catHi: '#7F78BC', fl: ['#C2608C', '#B4B0D8', '#C49A48', '#7864BE'], wheel: ['#D94A4C', '#F0A93A', '#2C9C94', '#5C80DE'],
    lco: {g: ['#8FE6C4', '#23896A', '#17694F', '#0F4C40', '#0A3532'], k: ['#6F7BB0', '#343B5E', '#20253F', '#14172B'], b: ['#FFF0B0', '#E9AE3C', '#A8701E', '#6E4618'], cu: ['#FFCFA0', '#C27044', '#78382A'], r: ['#E0645C', '#B23238', '#7A2034'], st: ['#E4ECFF', '#98A4C8', '#5C668E'], ln: '#FFD36A', in: '#FF9A3C', glass: '#FFD98A', coal: '#12152A', coalHi: '#3E4670'},
    coach: {top: ['#D8CCC4', '#B7A6A6', '#8C7B8C'], bot: ['#B8444C', '#8E2B3C', '#621D34'], roof: ['#6A6AA0', '#403E70', '#2A284E'], ln: '#F0BE5A', win: '#FFD27A', winHi: '#FFF2C4', fr: '#4A2030', k: '#20253F'},
    lco2: {g: ['#FFAE96', '#C84A44', '#98303A', '#6C2036', '#48162C']}, coach2: {top: ['#D2CCCC', '#ACA4AC', '#82788E'], bot: ['#3C9094', '#22666E', '#174854']}}
};

// ---------- rolling stock: lists of parts, 1 unit = 1 px at full size, rail at y = 0, facing right. The engine draws the very same lists ----------
var railway_LK = {drv: [84, 172, 260], dr: 42, bog: [322, 374], br: 19, cr: 17, rod: 118, cyl: -52, len: 424, tl: 164, cl: 330};
function railway_wheel(r, n, K, tyre, face, web) {
  var o = '', i, a; for (i = 0; i < n; i++) { a = (i + 0.5) / n * Math.PI * 2; o += seg(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2, Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); }
  var L = [{d: railway_c(0, 0, r), f: tyre[2]}, {d: railway_c(0, 0, r * 0.95), f: tyre[1]}, {d: railway_c(0, 0, r * 0.86), f: face[2]}, {d: railway_c(0, 0, r * 0.74), f: web}, {d: o, s: face[1], w: r * 0.1},
    {d: 'M' + PT(-r * 0.6, -r * 0.6) + 'A' + n1(r * 0.85) + ' ' + n1(r * 0.85) + ' 0 0 1 ' + PT(r * 0.3, -r * 0.8), s: face[0], w: r * 0.06, o: 0.9}];
  if (K) { var b0 = Math.PI * 0.72, b1 = Math.PI * 1.28, q = r * 0.8; L.push({d: 'M' + PT(Math.cos(b0) * q, Math.sin(b0) * q) + 'A' + n1(q) + ' ' + n1(q) + ' 0 0 1 ' + PT(Math.cos(b1) * q, Math.sin(b1) * q) + 'Z', f: face[2]}, {d: railway_c(K, 0, r * 0.13), f: face[1]}); }
  L.push({d: railway_c(0, 0, r * 0.2), f: tyre[1]}, {d: railway_c(0, 0, r * 0.09), f: tyre[2]}); return L;
}
function railway_loco(P, dk) {
  var g = P.g, k = P.k, b = P.b, r = P.r, st = P.st, K = railway_LK, L = [], F = function (d, f, o) { L.push({d: d, f: f, o: o}); }, S = function (d, s, w, o) { L.push({d: d, s: s, w: w, o: o}); };
  var boil = {v: [-162, -86, [[0, g[2]], [0.13, g[0]], [0.24, g[1]], [0.55, g[2]], [0.86, g[3]], [1, g[4]]]]};
  // the frame behind the wheels, the steps, the ashpan
  F(railway_r(16, -66, 372, 26), k[3]); F(railway_r(96, -60, 72, 34), k[3]);
  // boiler, firebox, smokebox and its round door
  F(railway_r(140, -161, 194, 74), boil);
  F(railway_rr(84, -166, 74, 90, 9), {v: [-166, -78, [[0, g[2]], [0.12, g[0]], [0.22, g[1]], [0.6, g[2]], [1, g[4]]]]});
  F('M330 -163H380Q386 -163 386 -157V-92Q386 -86 380 -86H330Z', {v: [-163, -86, [[0, k[1]], [0.14, k[0]], [0.28, k[1]], [0.62, k[2]], [1, k[3]]]]});
  F('M385 -156Q402 -150 403 -124Q402 -98 385 -92Z', {h: [385, 403, [[0, k[1]], [0.6, k[0]], [1, k[1]]]]}); S('M386 -141L397 -139M386 -107L397 -109', k[3], 2.6); F(railway_c(402, -124, 4), b[1]);
  F(railway_pg([[332, -90], [384, -90], [378, -74], [338, -74]]), k[2]);
  // bands, their gold lining, the shine and the handrail
  [160, 206, 268, 324].forEach(function (x) { F(railway_r(x, -161, 5, 74), g[4]); S('M' + (x - 1.5) + ' -160V-88M' + (x + 6.5) + ' -160V-88', P.ln, 1.1, 0.9); });
  F(railway_rr(112, -154.5, 40, 5, 2.5) + railway_rr(168, -154.5, 34, 5, 2.5) + railway_rr(214, -154.5, 50, 5, 2.5) + railway_rr(276, -154.5, 44, 5, 2.5), '#FFFFFF', dk ? 0.45 : 0.6);
  S('M94 -137H378', st[2], 3); S('M94 -138H378', st[0], 1.2); F([110, 186, 246, 300, 356].map(function (x) { return railway_c(x, -137, 2.8); }).join(''), st[1]);
  // the dome, the safety valves, the whistle, the clack box and its pipe
  F('M212 -158Q221 -161 221 -171V-176Q223 -189 240 -189Q257 -189 259 -176V-171Q259 -161 268 -158Z', {h: [212, 268, [[0, b[2]], [0.3, b[1]], [0.42, b[0]], [0.56, b[1]], [1, b[3]]]]}); S('M221 -170H259', b[3], 1.4, 0.6); F(railway_e(233, -180, 4, 5), '#FFFFFF', 0.85);
  F(railway_rr(170, -172, 24, 13, 3), b[2]); F(railway_r(174, -182, 6, 11) + railway_r(184, -182, 6, 11), b[1]); F(railway_c(177, -183, 3.6) + railway_c(187, -183, 3.6), b[0]);
  F(railway_r(112, -178, 4, 14) + railway_rr(108, -182, 12, 5, 2), b[1]);
  S('M290 -124H298V-86', P.cu[1], 4); S('M289 -125H299', P.cu[0], 1.4);
  // the funnel: black, with a copper cap
  F('M334 -161Q343 -164 344 -174L341 -201H375L372 -174Q373 -164 382 -161Z', {h: [336, 380, [[0, k[2]], [0.3, k[1]], [0.42, k[0]], [0.56, k[1]], [1, k[3]]]]});
  F('M337 -198Q335 -210 340 -211H376Q381 -210 379 -198Z', {h: [336, 380, [[0, P.cu[2]], [0.3, P.cu[1]], [0.42, P.cu[0]], [0.56, P.cu[1]], [1, P.cu[2]]]]}); F(railway_e(358, -211, 18, 2.6), k[3]);
  // footplate, splashers with brass beading, the swept front and the buffer beam
  F('M-8 -87H318C338 -87 344 -70 364 -70H406V-62H362C338 -62 334 -78 316 -78H-8Z', g[3]); S('M-8 -86H318C338 -86 344 -69 364 -69H406', g[0], 1.6, 0.85); S('M-6 -79.5H316C334 -79.5 340 -63.5 362 -63.5H404', P.ln, 1.2, 0.9);
  K.drv.forEach(function (x) { F('M' + (x - 41) + ' -86A47 47 0 0 1 ' + (x + 41) + ' -86Z', g[2]); S('M' + (x - 40) + ' -87A46 46 0 0 1 ' + (x + 40) + ' -87', b[1], 3); });
  F(railway_r(400, -78, 9, 32), r[1]); F(railway_r(400, -78, 3, 32), r[0]); F(railway_r(409, -66, 9, 7), k[2]); F(railway_rr(417, -72, 5, 19, 2), st[1]);
  // the headlamp over the buffer beam
  F(railway_r(388, -84, 12, 14), k[2]); F(railway_rr(386, -100, 16, 18, 4), b[2]); F(railway_rr(389, -104, 9, 5, 2), b[1]); F(railway_e(402, -91, 3.4, 7), dk ? '#FFF6D0' : '#FFFDF0');
  // the cab: the back wall and firelight inside, the driver (a cat in a cap), the side sheet with its window, the roof
  F('M6 -190H86V-84H6Z', {v: [-190, -84, [[0, dk ? '#5A2E2C' : P.in], [1, dk ? P.in : '#6E4A38']]]});
  var fur = dk ? '#E8984C' : '#F5A548', cap = dk ? '#3A4E9C' : '#3F66B8';
  F('M41 -158L38 -174L48 -166ZM63 -158L66 -174L56 -166Z', fur); F('M41.6 -161L40.4 -169L45.6 -165ZM62.4 -161L63.6 -169L58.4 -165Z', '#F2A7B5'); F(railway_e(52, -151, 13, 11.5), fur); F(railway_e(54, -146.6, 6.6, 4.6), '#FFF3DC'); F('M43 -158Q44 -168 52 -168Q60 -168 61 -158L69 -155.6H43Z', cap); F(railway_e(47, -152, 1.7, 2.3) + railway_e(58, -152, 1.7, 2.3), '#2B2233'); F('M52 -149.6H56L54 -147.4Z', '#E0708A');
  F('M4 -87V-128Q4 -136 12 -136Q22 -137 22 -148V-190H90V-87ZM36 -176Q33 -176 33 -173V-143Q33 -140 36 -140H72Q75 -140 75 -143V-173Q75 -176 72 -176Z', {v: [-190, -84, [[0, g[1]], [0.5, g[2]], [1, g[3]]]]});
  S('M36 -176Q33 -176 33 -173V-143Q33 -140 36 -140H72Q75 -140 75 -143V-173Q75 -176 72 -176Z', b[1], 2.4); S(railway_rr(14, -127, 68, 34, 5), P.ln, 1.8); S(railway_num('24', 34, -121, 21), b[0], 4.2); S('M10 -90V-126', st[1], 2.6); S('M88 -90V-186', g[4], 1.6);
  F('M-14 -188Q42 -214 104 -188V-182H-14Z', {v: [-206, -182, [[0, k[0]], [0.3, k[1]], [1, k[3]]]]}); S('M-6 -190Q42 -209 92 -191', k[0], 2, 0.8);
  // cab steps, the cylinder and its slide bars
  S('M10 -80V-26M34 -80V-26M8 -50H36M6 -27H38', k[1], 3.4);
  F(railway_r(272, -64, 44, 4) + railway_r(272, -44, 44, 4), st[1]);
  F(railway_rr(306, -76, 56, 13, 3), k[1]); F(railway_rr(308, -66, 58, 30, 6), {v: [-66, -36, [[0, g[1]], [0.25, g[0]], [0.4, g[1]], [1, g[4]]]]}); S('M318 -65V-37M356 -65V-37', P.ln, 1.6); F(railway_r(303, -64, 6, 26) + railway_r(365, -64, 6, 26), st[2]);
  S('M338 -36V-27', k[1], 3);
  return L;
}
// the coupling rod (it only slides with the cranks) and the connecting rod (from the middle crank pin to the crosshead)
function railway_rods(P, a) { var K = railway_LK, st = P.st, dx = Math.cos(a) * K.cr, dy = Math.sin(a) * K.cr, px = K.drv[1] + dx, py = -K.dr + dy, cx = px + Math.sqrt(K.rod * K.rod - (py - K.cyl) * (py - K.cyl)), L = [];
  L.push({d: seg(cx, K.cyl, 308, K.cyl), s: st[1], w: 3.4}, {d: railway_rr(cx - 8, K.cyl - 9, 18, 18, 3), f: st[2]}, {d: seg(K.drv[0] + dx, py, K.drv[2] + dx, py), s: st[2], w: 9}, {d: seg(K.drv[0] + dx, py - 0.8, K.drv[2] + dx, py - 0.8), s: st[1], w: 5.4});
  L.push({d: seg(px, py, cx, K.cyl), s: st[2], w: 7.6}, {d: seg(px, py - 0.6, cx, K.cyl - 0.6), s: st[0], w: 4}, {d: K.drv.map(function (x) { return railway_c(x + dx, py, 6.4); }).join('') + railway_c(cx, K.cyl, 4.6), f: st[1]}, {d: K.drv.map(function (x) { return railway_c(x + dx, py, 2.8); }).join(''), f: st[2]});
  return L; }
function railway_tender(P, dk) {
  var g = P.g, k = P.k, b = P.b, st = P.st, L = [], F = function (d, f, o) { L.push({d: d, f: f, o: o}); }, S = function (d, s, w, o) { L.push({d: d, s: s, w: w, o: o}); };
  F('M10 -148Q22 -166 40 -164Q52 -176 72 -170Q90 -178 106 -166Q124 -170 134 -158L142 -148Z', P.coal); F('M40 -160L54 -168L62 -160ZM80 -165L94 -170L100 -160ZM112 -160L124 -163L128 -154ZM22 -154L32 -160L38 -152Z', P.coalHi);
  F(railway_r(-16, -60, 190, 7), k[3]); F(railway_r(4, -66, 152, 22), k[3]);
  F('M4 -80V-142Q3 -150 -4 -153H158Q152 -150 152 -142V-80Z', {v: [-153, -80, [[0, g[1]], [0.1, g[0]], [0.2, g[1]], [0.55, g[2]], [1, g[3]]]]}); S('M-2 -152H156', g[0], 2);
  S(railway_rr(14, -139, 128, 50, 7), P.ln, 2); S(railway_rr(19, -134, 118, 40, 5), P.ln, 0.9, 0.7);
  // an emblem of our own: a little fir tree on a gold roundel
  F(railway_c(78, -114, 15), b[1]); F(railway_c(78, -114, 12.4), g[4]); F('M78 -125L85 -115H81L87 -107H79.5V-103H76.5V-107H69L75 -115H71Z', b[0]);
  F(railway_r(-4, -82, 164, 9), g[3]); S('M-3 -81H159', g[0], 1.4, 0.8); S('M-2 -74H158', P.ln, 1.1, 0.8);
  return L;
}
function railway_tenderFront(P) { var k = P.k, st = P.st, L = []; [30, 80, 130].forEach(function (x) { L.push({d: railway_pg([[x - 16, -68], [x + 16, -68], [x + 9, -28], [x - 9, -28]]), f: k[2]}, {d: railway_rr(x - 8, -32, 16, 15, 3), f: k[1]}, {d: railway_c(x, -24.5, 3.4), f: st[1]}, {d: 'M' + (x - 19) + ' -52Q' + x + ' -40 ' + (x + 19) + ' -52M' + (x - 14) + ' -52Q' + x + ' -45 ' + (x + 14) + ' -52', s: k[0], w: 2.6}); });
  L.push({d: 'M2 -70V-30M-2 -31H10', s: k[1], w: 3.4}); return L; }
function railway_coach(P, dk, seed) {
  var L = [], F = function (d, f, o) { L.push({d: d, f: f, o: o}); }, S = function (d, s, w, o) { L.push({d: d, s: s, w: w, o: o}); }, W = railway_LK.cl, i, x, k = P.k;
  F(railway_rr(-10, -142, 18, 84, 4), k); S('M-6 -138V-62M-1 -138V-62', '#5A6180', 1.6); F(railway_r(-14, -58, W + 34, 7), k); F(railway_rr(W + 4, -65, 5, 17, 2), '#98A4B8');
  F(railway_r(8, -64, W - 16, 12), k); F(railway_rr(118, -56, 40, 20, 3) + railway_rr(168, -56, 50, 16, 3), k); S('M96 -52L130 -36H206L238 -52', k, 3);
  F(railway_rr(2, -152, W - 4, 92, 6), {v: [-152, -60, [[0, P.top[1]], [0.14, P.top[0]], [0.47, P.top[1]], [0.5, P.bot[2]], [0.53, P.bot[1]], [0.62, P.bot[0]], [0.76, P.bot[1]], [1, P.bot[2]]]]});
  S('M4 -105H' + (W - 4) + 'M4 -67H' + (W - 4), P.ln, 2);
  // two doors, then six windows with a lamp or a passenger in each
  [26, W - 26].forEach(function (d) { S('M' + (d - 13) + ' -148V-63M' + (d + 13) + ' -148V-63', P.bot[2], 1.5, 0.7); F(railway_rr(d - 8.5, -143, 17, 32, 4), P.fr); F(railway_rr(d - 6.5, -141, 13, 28, 3), P.win); F(railway_c(d + 9, -98, 2.2), P.ln); });
  var w = 33, gp = (W - 104 - 6 * w) / 5; for (i = 0; i < 6; i++) { x = 52 + i * (w + gp); F(railway_rr(x - 2.5, -145.5, w + 5, 37, 6), P.fr); F(railway_rr(x, -143, w, 32, 4), dk ? {v: [-143, -111, [[0, P.winHi], [1, P.win]]]} : P.win);
    var q = (i + seed) % 3; if (q === 0) { F('M' + PT(x + 9, -111) + 'V-122Q' + PT(x + 9, -128) + ' ' + PT(x + 16, -128) + 'T' + PT(x + 23, -122) + 'V-111Z' + railway_c(x + 16, -132, 5.6), dk ? '#7A3A3A' : '#46607C'); if (i % 2) F(railway_c(x + 11.5, -137, 2.6) + railway_c(x + 20.5, -137, 2.6), dk ? '#7A3A3A' : '#46607C'); }
    else if (q === 1) { F(railway_pg([[x + 10, -120], [x + 13, -129], [x + 20, -129], [x + 23, -120]]), dk ? '#FFFFFF' : '#FFD27A'); F(railway_r(x + 15.4, -120, 2.4, 9), '#B9773C'); }
    if (!dk) F(railway_pg([[x + 3, -143], [x + 12, -143], [x + 5, -128], [x, -126], [x, -140]]), P.winHi, 0.75); else F(railway_r(x, -143, w, 4), P.fr, 0.4); }
  // the roof with its vents
  F('M-4 -150Q-2 -168 20 -170H' + (W - 20) + 'Q' + (W + 2) + ' -168 ' + (W + 4) + ' -150Z', {v: [-171, -150, [[0, P.roof[1]], [0.2, P.roof[0]], [0.45, P.roof[1]], [1, P.roof[2]]]]}); F(railway_r(-5, -152, W + 10, 4), P.roof[2]);
  F([70, 130, 200, 260].map(function (v) { return railway_rr(v - 8, -176, 16, 8, 3); }).join(''), P.roof[1]);
  [58, W - 58].forEach(function (c) { F(railway_rr(c - 44, -54, 88, 13, 4), k); });
  return L;
}
function railway_coachFront(P) { var L = [], W = railway_LK.cl; [58, W - 58].forEach(function (c) { L.push({d: railway_pg([[c - 34, -44], [c + 34, -44], [c + 22, -30], [c - 22, -30]]), f: P.k}, {d: railway_c(c - 27, -18, 4) + railway_c(c + 27, -18, 4), f: '#98A4B8'}); }); return L; }
// one vehicle, drawn still with the pen; kind l/t/c, q: a name for its colours. ang: how far its wheels have turned
function railway_vehicle(p, kind, P, dk, ang, q) {
  if (q === 'b') { var p0 = p; p = Object.assign({}, p0); p.parts = function (L) { p0.parts(L.filter(function (x) { return !(x.s && x.w < 1.7) && (x.o == null || x.o > 0.3); })); return p; }; p.def = function (k, f) { p0.def(k, f); return p; }; p.at = function (k, f) { p0.at(k, f); return p; }; }
  var K = railway_LK, steel = ['#8D98AC', '#5A6480', '#343A4C'], W = function (x, r, n, cr) { var k = 'w' + q + r; p.def(k, function () { p.parts(railway_wheel(r, n, cr, P.st || ['#FFFFFF', dk ? '#98A4C8' : '#CBD5DF', dk ? '#5C668E' : '#8995A5'], P.r || steel, P.k[3].length > 1 ? P.k[3] : P.k)); }).at(k, 'translate(' + x + ' ' + (-r) + ')rotate(' + n1(ang * 180 / Math.PI * (cr ? 1 : K.dr / r)) + ')'); };
  if (kind === 'l') { p.parts(railway_loco(P, dk)); K.bog.forEach(function (x) { W(x, K.br, 8, 0); }); K.drv.forEach(function (x) { W(x, K.dr, 14, K.cr); }); p.parts(railway_rods(P, ang)); }
  else if (kind === 't') { p.parts(railway_tender(P, dk)); [30, 80, 130].forEach(function (x) { W(x, 22, 9, 0); }); p.parts(railway_tenderFront(P)); }
  else p.def('c' + q, function () { p.parts(railway_coach(P, dk, 0)); [31, 85, K.cl - 85, K.cl - 31].forEach(function (x) { W(x, 18, 0, 0); }); p.parts(railway_coachFront(P)); }).at('c' + q, '');
}

function railway_mx(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }

// ---------- where everything sits (S: the desktop's own size; ls: the size of the little world's things) ----------
function railway_geo(W, H) {
  var ph = H > W, S;
  if (ph) { S = H / 844; return {ph: ph, S: S, ls: 0.74 * S, win: [W * 0.5, 112 * S, 66 * S], slope: [W * 0.24, 118 * S], beam: [14 * S, 15 * S], peak: [W * 0.2, 432 * S, 0.74 * S], peak2: [W * 0.5, 432 * S, 0.44 * S], deck: 424 * S, via: [W * 0.3, W * 0.73, 4, 512 * S], sta: [W * 0.69, 0.47 * S],
    lake: [W * 0.52, 556 * S, W * 0.29, 56 * S], wheel: [W * 0.85, 564 * S, 41 * S], rail: 744 * S, sag: 7 * S, fs: 0.58 * S, nose: W * 0.975, sig: [W * 0.075, 1.02 * S], box: [W * 0.02, 784 * S, 0.62 * S], mug: [W * 0.865, 850 * S, 0.62 * S], paint: [W * 0.6, 836 * S, 0.62 * S],
    shelves: [[W * 0.66, 262 * S, W * 0.3, 0.6 * S]], pic: null, dl: null, cross: null, tableY: 768 * S, vil: [W * 0.0, 560 * S, 0.8 * S], ts: 0.215 * S, nose2: W * 0.765}; }
  S = H / 800; return {ph: ph, S: S, ls: S, win: [W * 0.555, 148 * S, 94 * S], slope: [W * 0.17, 236 * S], beam: [22 * S, 24 * S], peak: [W * 0.232, 404 * S, S], peak2: [W * 0.405, 400 * S, 0.62 * S], deck: 386 * S, via: [W * 0.345, W * 0.7, 6, 498 * S], sta: [W * 0.705, 0.69 * S],
    lake: [W * 0.53, 548 * S, W * 0.215, 66 * S], wheel: [W * 0.868, 532 * S, 62 * S], rail: 704 * S, sag: 13 * S, fs: S, nose: W * 0.722, sig: [W * 0.752, S], box: [W * 0.022, 716 * S, S], mug: [W * 0.945, 812 * S, S], paint: [W * 0.81, 792 * S, S],
    shelves: [[W * 0.022, 262 * S, W * 0.092, 0.8 * S], [W * 0.722, 194 * S, W * 0.15, S]], pic: [W * 0.418, 118 * S, S], dl: [W * 0.985, 352 * S, S], cross: W * 0.235, tableY: 740 * S, vil: [W * 0.0, 552 * S, S], ts: 0.3 * S, nose2: W * 0.698};
}
// the near track's curve: how far down the rail is at x, and how steep
function railway_ty(G, W, x) { var u = (x / W - 0.56) * 2; return G.rail - G.sag * u * u; }
function railway_ts(G, W, x) { return -G.sag * 2 * (x / W - 0.56) * 2 * 2 / W; }
// the transform of a near vehicle whose rear is at x: upright, but leaning along the curve the way a turned vehicle does in perspective
function railway_tf(G, W, x, len) { var c = x + len * G.fs / 2, k = railway_ts(G, W, c), y = railway_ty(G, W, c) - k * len * G.fs / 2; return [G.fs, k * G.fs, 0, G.fs, x, y]; }
// the train's vehicles behind its nose at x: [kind, where its rear is, its length]
function railway_consist(n, x, s) { var K = railway_LK, o = [['l', x - K.len * s, K.len]], q = x - (K.len + 6) * s; q -= (K.tl - 6) * s; o.push(['t', q, K.tl - 6]); for (var i = 0; i < n; i++) { q -= (K.cl + 14) * s; o.push(['c', q, K.cl]); } return o; }

// ---------- the little world's things ----------
// a bottle brush tree, 100 tall, on its wooden disc; t: its four tones
function railway_fir(p, C, t, frost) { var i, k, a = '', sh = '', fr = '';
  p.f(railway_e(0, -2, 17, 5), C.discDk).f(railway_e(0, -4.5, 17, 5), C.disc).f(railway_r(-2.4, -20, 4.8, 15), C.discDk);
  for (i = 0; i < 5; i++) { var yb = -15 - i * 16.4, hw = 25 - i * 4.5, yt = Math.max(-100, yb - 32), q = [[0, yt]], m = 7; for (k = 0; k <= m; k++) q.push([hw - 2 * hw * k / m, yb + (k % 2 ? -3.6 : 1.4) - Math.abs(k - m / 2) * 0.7]); a += railway_pg(q);
    sh += railway_pg([[0, yt]].concat(q.slice(5))); fr += railway_pg([[1, yt + 5], [hw * 0.82, yb - 5], [hw * 0.5, yb - 8.5], [hw * 0.3, yb - 6], [2, yb - 17]]); }
  p.f(a, t[1]).f(sh, t[2]).f(fr, frost ? C.frost : t[0], frost ? 0.8 : 0.85); }
function railway_puff(p, C, t) { p.f(railway_e(0, -2, 13, 4), C.discDk).f(railway_e(0, -4, 13, 4), C.disc).f(railway_r(-2.5, -26, 5, 22), C.discDk).f(railway_c(-9, -34, 13) + railway_c(10, -34, 13) + railway_c(0, -46, 15), t[2]).f(railway_c(-3, -36, 11) + railway_c(11, -36, 10.5) + railway_c(3, -48, 12.5), t[1]).f(railway_c(9, -41, 5.5) + railway_c(4, -52, 6), t[0]); }
// the big mountain, peak 300 above its foot, lit from the right (the window's side)
function railway_mountain(p, C, turf) { var R = C.rk;
  p.f(railway_pg([[-262, 0], [-208, -62], [-180, -60], [-132, -142], [-106, -152], [-64, -230], [-42, -238], [-8, -297], [12, -300], [40, -262], [60, -252], [94, -186], [120, -178], [160, -106], [190, -94], [240, -20], [262, 0]]), R[2]);
  p.f(railway_pg([[12, -300], [40, -262], [60, -252], [94, -186], [120, -178], [160, -106], [190, -94], [240, -20], [262, 0], [20, 0], [-2, -44], [22, -96], [0, -148], [24, -206], [2, -252]]), R[1]);
  p.f(railway_pg([[40, -262], [60, -252], [94, -186], [120, -178], [96, -128], [112, -78], [70, -112], [62, -168], [42, -204]]) + railway_pg([[160, -106], [190, -94], [240, -20], [186, 0], [150, -40], [166, -72]]) + railway_pg([[2, -252], [24, -206], [10, -176], [30, -132], [22, -96], [0, -148], [8, -190]]) + railway_pg([[40, -70], [78, -40], [70, 0], [20, 0], [-2, -44], [22, -96]]), R[0]);
  p.f(railway_pg([[-64, -230], [-42, -238], [-8, -297], [2, -252], [-20, -214], [-14, -176], [-40, -150], [-34, -190]]) + railway_pg([[-132, -142], [-106, -152], [-86, -188], [-74, -132], [-92, -92], [-80, -48], [-118, -80], [-112, -116]]) + railway_pg([[-208, -62], [-180, -60], [-158, -98], [-144, -44], [-168, 0], [-262, 0]]), R[3]);
  p.f(railway_pg([[-14, -176], [0, -148], [-14, -110], [-44, -84], [-30, -130]]) + railway_pg([[-92, -92], [-70, -60], [-48, 0], [-96, 0], [-80, -48]]) + railway_pg([[120, -178], [160, -106], [166, -72], [136, -96], [112, -78], [96, -128]]), R[3], 0.75);
  p.s(railway_ln([[-52, -120], [-38, -100], [-50, -72], [-34, -40]]) + railway_ln([[-150, -80], [-128, -52], [-136, -20]]) + railway_ln([[78, -150], [90, -118], [80, -86]]) + railway_ln([[136, -60], [120, -30], [128, -6]]), R[4], 1.8, 0.55);
  p.f(railway_pg([[-8, -297], [12, -300], [40, -262], [60, -252], [90, -194], [80, -200], [72, -180], [58, -206], [46, -188], [36, -220], [24, -190], [12, -222], [2, -206], [-10, -180], [-22, -208], [-36, -184], [-48, -206], [-66, -188], [-82, -196], [-64, -230], [-42, -238]]), C.snowSh);
  p.f(railway_pg([[12, -300], [40, -262], [60, -252], [90, -194], [80, -200], [72, -180], [58, -206], [46, -188], [36, -220], [24, -190], [12, -222], [2, -252]]), C.snow);
  if (turf) p.f(railway_sm([[-270, 6], [-214, -30], [-176, -22], [-120, -46], [-74, -18], [-20, -34], [30, -12], [90, -36], [150, -16], [214, -28], [270, 6]]) + 'Z', C.turf[3]).f(railway_sm([[-120, 6], [-60, -12], [10, -4], [80, -20], [160, -4], [230, -14], [272, 6]]) + 'Z', C.turf[2]); }
// a half-timbered model house: front gable w wide, h to the eaves, rh of roof, its side wall d deep on the left (in shade)
function railway_house(p, C, dk, x, y, w, h, rh, d, wc, rc, tim) {
  var X = x + w, m = x + w / 2, k = d * 0.16, wall = C.hw[wc], roof = C.hr[rc], sh = mix(wall, dk ? '#1A1440' : '#8A6A7A', 0.34), e = w * 0.1, win = function (a, b, c2, d2) { p.f(railway_r(a - 1.4, b - 1.4, c2 + 2.8, d2 + 2.8), C.tim).f(railway_r(a, b, c2, d2), C.win).f(dk ? railway_r(a, b, c2, d2 * 0.4) : railway_pg([[a, b], [a + c2 * 0.7, b], [a, b + d2 * 0.7]]), C.winHi, dk ? 0.9 : 0.9).s('M' + PT(a + c2 / 2, b) + 'v' + n1(d2) + 'M' + PT(a, b + d2 / 2) + 'h' + n1(c2), C.tim, 1); };
  p.f(railway_e(m - d * 0.4, y + 1, w * 0.62 + d * 0.62, 4.6), C.shadow);
  p.f(railway_pg([[x, y], [x, y - h], [x - d, y - h - k], [x - d, y - k]]), sh);
  p.f(railway_pg([[x, y], [x, y - h], [m, y - h - rh], [X, y - h], [X, y]]), wall);
  if (tim) p.s('M' + PT(x + 1, y - h) + 'H' + n1(X - 1) + 'M' + PT(x + 1, y - h * 0.5) + 'H' + n1(X - 1) + 'M' + PT(m, y - h) + 'V' + n1(y - h - rh * 0.8) + 'M' + PT(x + 1, y) + 'V' + n1(y - h) + 'M' + PT(X - 1, y) + 'V' + n1(y - h) + 'M' + PT(x + w * 0.26, y - h) + 'L' + PT(m, y - h - rh * 0.46) + 'L' + PT(X - w * 0.26, y - h) + 'M' + PT(x + 1, y - h * 0.5) + 'L' + PT(x + w * 0.2, y - h) + 'M' + PT(X - 1, y - h * 0.5) + 'L' + PT(X - w * 0.2, y - h) + 'M' + PT(x - d * 0.5, y - k * 0.5) + 'V' + n1(y - h - k * 0.5), C.tim, 2);
  // chimney, then the roof's far-side slope with its courses, and the barge boards
  p.f(railway_r(m - d * 0.62, y - h - rh - 9 - k, 8, 20), C.chim).f(railway_r(m - d * 0.62 - 1.4, y - h - rh - 11 - k, 10.8, 3.4), C.quoin);
  var A = [m, y - h - rh - 2], B = [m - d - 2, y - h - rh - 2 - k], D = [x - e - d - 2, y - h + e * 0.9 - k], F = [x - e, y - h + e * 0.9];
  p.f(railway_pg([A, B, D, F]), roof); var c = '', i; for (i = 1; i < 4; i++) c += seg(lerp(A[0], F[0], i / 4), lerp(A[1], F[1], i / 4), lerp(B[0], D[0], i / 4), lerp(B[1], D[1], i / 4)); p.s(c, mix(roof, '#1A1440', 0.35), 1.3, 0.7);
  p.s(railway_ln([F, A, [X + e, y - h + e * 0.9]]), mix(roof, '#1A1440', 0.3), 5).s(railway_ln([[F[0], F[1] - 1], [A[0], A[1] - 1], [X + e, y - h + e * 0.9 - 1]]), mix(roof, '#FFFFFF', dk ? 0.12 : 0.3), 2);
  win(x + w * 0.16, y - h * 0.9, w * 0.24, h * 0.32); win(x + w * 0.6, y - h * 0.9, w * 0.24, h * 0.32); if (rh > 17) win(m - w * 0.09, y - h - rh * 0.5, w * 0.18, h * 0.22);
  p.f(railway_r(x + w * 0.4, y - h * 0.42, w * 0.22, h * 0.42), C.door).f(railway_c(x + w * 0.58, y - h * 0.2, 1.1), C.brass);
  p.f(railway_pg([[x - d * 0.78, y - h * 0.8 - k * 0.78], [x - d * 0.42, y - h * 0.8 - k * 0.42], [x - d * 0.42, y - h * 0.38 - k * 0.42], [x - d * 0.78, y - h * 0.38 - k * 0.78]]), C.win, dk ? 1 : 0.8);
}
// a passenger in the making: a tiny painted figure, 24 tall
function railway_fig(p, x, y, s, coat, hat, skin) { p.g('translate(' + PT(x, y) + ') scale(' + n1(s * 10) / 10 + ')', function () { p.f(railway_e(0, 0, 6, 1.8), 'rgba(40,30,50,0.3)').f(railway_r(-3, -7, 2.4, 7) + railway_r(0.6, -7, 2.4, 7), '#3A3650').f('M-4.6 -6V-14Q-4.6 -17.6 0 -17.6Q4.6 -17.6 4.6 -14V-6Z', coat).f(railway_c(0, -20.6, 3.3), skin).f('M-3.6 -21.4Q-3.4 -25 0 -25Q3.4 -25 3.6 -21.4Z', hat); }); }
// the brick station, 290 wide, on its platform; its clock's hands are drawn by the engine when it runs
function railway_station(p, C, dk, still) {
  var B = C.brick, w = function (x, y, a, b) { p.f('M' + PT(x - 2, y + 2) + 'V' + n1(y - b + a / 2) + 'A' + n1(a / 2 + 2) + ' ' + n1(a / 2 + 2) + ' 0 0 1 ' + PT(x + a + 2, y - b + a / 2) + 'V' + n1(y + 2) + 'Z', C.quoin).f('M' + PT(x, y) + 'V' + n1(y - b + a / 2) + 'A' + n1(a / 2) + ' ' + n1(a / 2) + ' 0 0 1 ' + PT(x + a, y - b + a / 2) + 'V' + n1(y) + 'Z', C.win).f('M' + PT(x, y - b * 0.4) + 'V' + n1(y - b + a / 2) + 'A' + n1(a / 2) + ' ' + n1(a / 2) + ' 0 0 1 ' + PT(x + a * 0.6, y - b + 1) + 'Z', C.winHi, 0.85).s('M' + PT(x + a / 2, y) + 'V' + n1(y - b) + 'M' + PT(x, y - b * 0.5) + 'h' + n1(a), C.quoin, 1.6); };
  // wings with hipped slate roofs, chimneys
  p.f(railway_r(28, -118, 13, 24) + railway_r(248, -118, 13, 24), C.brickDk).f(railway_r(26, -121, 17, 5) + railway_r(246, -121, 17, 5), C.quoin);
  p.f(railway_r(6, -72, 278, 72), {v: [-72, 0, [[0, C.brickHi], [0.5, B], [1, C.brickDk]]]});
  p.f('M-2 -70L22 -104H268L292 -70Z', {v: [-104, -70, [[0, C.slateHi], [1, C.slate]]]}).s('M20 -97H270M14 -88H276M7 -79H283', C.slateDk, 1.4, 0.6).f(railway_r(-3, -72, 296, 5), C.quoin);
  // the middle: a gabled front and the clock tower
  p.f(railway_r(92, -86, 106, 86), {h: [92, 198, [[0, C.brickHi], [0.7, B], [1, C.brickDk]]]}).f('M84 -84L108 -112H182L206 -84Z', C.slate).f(railway_r(83, -87, 124, 5), C.quoin);
  p.f(railway_r(122, -168, 46, 168), {h: [122, 168, [[0, C.brickHi], [0.6, B], [1, C.brickDk]]]}).f(railway_r(119, -128, 52, 5) + railway_r(118, -171, 54, 6) + railway_r(122, -168, 5, 168) + railway_r(163, -168, 5, 168), C.quoin);
  p.f('M114 -170L145 -226L176 -170Z', C.slate).f('M145 -226L176 -170H151Z', C.slateDk).s('M129 -193H161M121 -181H169', C.slateDk, 1.3, 0.6).s('M145 -226V-244', C.brass, 2.4).f(railway_c(145, -238, 3.4), C.brass);
  p.f(railway_c(145, -148, 17), C.brassDk).f(railway_c(145, -148, 15), C.brass).f(railway_c(145, -148, 12.6), C.face); var tk = '', i; for (i = 0; i < 12; i++) tk += seg(145 + Math.cos(i * Math.PI / 6) * 11.2, -148 + Math.sin(i * Math.PI / 6) * 11.2, 145 + Math.cos(i * Math.PI / 6) * 9.4, -148 + Math.sin(i * Math.PI / 6) * 9.4); p.s(tk, '#46505E', 1.3);
  if (still) p.s('M145 -148L139 -152.4M145 -148L152 -156', '#2B2F3C', 2);
  w(137, -92, 16, 28); [18, 48].forEach(function (x) { w(x, -6, 18, 44); w(254 - x, -6, 18, 44); }); w(100, -6, 16, 46); w(174, -6, 16, 46); p.f('M130 0V-34A15 15 0 0 1 160 -34V0Z', C.quoin).f('M133 0V-34A12 12 0 0 1 157 -34V0Z', dk ? C.win : C.door).s('M145 -44V0', C.quoin, 1.6);
  // the platform canopy: glass roof, scalloped valance, iron columns
  p.f('M-6 -46L6 -60H284L296 -46Z', dk ? '#FFDFA0' : '#CFEBEE', dk ? 0.55 : 0.9).s('M6 -60H284M30 -60L24 -46M70 -60L66 -46M110 -60L108 -46M150 -60V-46M190 -60L192 -46M230 -60L234 -46M268 -60L274 -46', C.quoin, 1.8);
  var v = 'M-7 -47H297V-39'; for (i = 0; i < 19; i++) v += 'q-4 5 -8 0t-8 0'; p.f(v + 'V-47Z', C.quoin).s('M-7 -44.6H297', C.brick, 1.6);
  var cols = ''; [2, 60, 118, 172, 230, 288].forEach(function (x) { cols += seg(x, -40, x, 0) + 'M' + (x - 8) + ' -40Q' + x + ' -38 ' + x + ' -28Q' + x + ' -38 ' + (x + 8) + ' -40'; }); p.s(cols, C.slateDk, 2.8);
}
// a semaphore signal, 100 tall; its arm (drawn by the engine when it runs) lies level for stop and lifts for go
function railway_sigPost(p, C) { p.f(railway_e(0, 0, 9, 2.6), C.shadow).f(railway_r(-3, -98, 6, 98), {h: [-3, 3, [[0, C.quoin], [1, C.rail]]]}).f(railway_pg([[-4.5, -98], [4.5, -98], [0, -107]]), C.redDk).f(railway_r(-5, -8, 10, 8), C.ctlDk).s('M4 -14V-84M4 -20H10M4 -34H10M4 -48H10M4 -62H10', C.rail, 1.6); }
function railway_sigArm(C) { return [{d: railway_rr(-2, -6, 44, 12, 2), f: C.red}, {d: railway_r(28, -6, 6, 12), f: '#FFFFFF'}, {d: railway_c(-9, 0, 8), f: C.ctlDk}]; }
// the fairground wheel, radius 60, round 0,0
function railway_ferris(C, dk) { var L = [], s = '', b = '', i, a; for (i = 0; i < 10; i++) { a = i / 10 * Math.PI * 2; s += seg(0, 0, Math.cos(a) * 58, Math.sin(a) * 58); b += seg(Math.cos(a) * 44, Math.sin(a) * 44, Math.cos(a + 0.628) * 58, Math.sin(a + 0.628) * 58); }
  L.push({d: s, s: dk ? '#8F9CD8' : '#FFFFFF', w: 2}, {d: b, s: dk ? '#6E78B4' : '#C9D6E4', w: 1.2}, {d: railway_c(0, 0, 58), s: C.red, w: 4}, {d: railway_c(0, 0, 44), s: C.red, w: 2.2}, {d: railway_c(0, 0, 8), f: C.brass}, {d: railway_c(0, 0, 3.6), f: C.red}); return L; }
function railway_gondola(C, i) { var c = C.wheel[i % 4]; return [{d: 'M0 0V5', s: '#8995A5', w: 1.6}, {d: 'M-7.5 5H7.5V13Q7.5 17 3.5 17H-3.5Q-7.5 17 -7.5 13Z', f: c}, {d: 'M-9 5.6Q0 -2.6 9 5.6Z', f: C.quoin}, {d: railway_r(-7.5, 9.4, 15, 2), f: '#FFFFFF', o: 0.7}]; }
// boxed engines on a shelf: x, y the shelf's left end, w its length
function railway_shelf(p, C, x, y, w, s, k0) { var q = x + 6 * s, k = k0, hs = [46, 38, 52, 42, 48, 36], c, bw, bh;
  while (q + 40 * s < x + w - 4 * s) { bw = Math.min((k % 3 ? 62 : 48) * s, x + w - 5 * s - q); bh = hs[k % 6] * s; c = C.box[k % 4];
    p.f(railway_r(q, y - bh, bw, bh), c).f(railway_r(q, y - bh, bw, 5 * s), mix(c, '#FFFFFF', 0.28)).f(railway_r(q + bw - 5 * s, y - bh, 5 * s, bh), mix(c, '#2A1E50', 0.3));
    p.f(railway_rr(q + 6 * s, y - bh + 10 * s, bw - 16 * s, bh - 17 * s, 3 * s), C.boxWin);
    if (bw > 44 * s) { var e = (bw - 24 * s) / 40, X = q + 10 * s, Y = y - 9 * s; p.f(railway_r(X, Y - 14 * e, 11 * e, 11 * e) + railway_r(X + 10 * e, Y - 11 * e, 24 * e, 8 * e) + railway_r(X + 27 * e, Y - 16 * e, 4 * e, 6 * e) + railway_r(X - 1 * e, Y - 16 * e, 13 * e, 2.4 * e), C.box[(k + 1) % 4]).f(railway_c(X + 6 * e, Y - 2.4 * e, 2.8 * e) + railway_c(X + 14 * e, Y - 2.4 * e, 2.8 * e) + railway_c(X + 22 * e, Y - 2.4 * e, 2.8 * e) + railway_c(X + 31 * e, Y - 2 * e, 2 * e), C.ink); }
    q += bw + (k % 2 ? 3 : 7) * s; k++; }
  p.f(railway_r(x - 4 * s, y + 9 * s, w + 8 * s, 8 * s), C.shadow).f(railway_r(x - 6 * s, y, w + 12 * s, 10 * s), C.shelf).f(railway_r(x - 6 * s, y, w + 12 * s, 3 * s), C.shelfHi).f(railway_pg([[x + 8 * s, y + 10 * s], [x + 16 * s, y + 10 * s], [x + 9 * s, y + 26 * s], [x + 8 * s, y + 26 * s]]) + railway_pg([[x + w - 8 * s, y + 10 * s], [x + w - 16 * s, y + 10 * s], [x + w - 9 * s, y + 26 * s], [x + w - 8 * s, y + 26 * s]]), C.shelfDk); }
// the attic cat's tail, hanging from the sill; a: its swing
function railway_tail(a) { return 'M0 0C6 14 ' + PT(4 + a * 5, 26) + ' ' + PT(2 + a * 14, 40) + 'S' + PT(6 + a * 24, 58) + ' ' + PT(14 + a * 26, 56); }
// the control box's lever, pivot at 0,0
function railway_lever(C) { return [{d: 'M0 0V-34', s: C.st[3], w: 6}, {d: 'M-0.8 0V-34', s: C.railHi, w: 2.4}, {d: railway_c(0, -39, 9.5), f: C.redDk}, {d: railway_c(-0.6, -40, 8.4), f: C.red}, {d: railway_c(-3.4, -43, 2.6), f: '#FFFFFF', o: 0.8}]; }
// the crossing's gate arm, hinge at 0,0, 78 long, level when it's down
function railway_gate(C) { return [{d: railway_r(-12, -5, 14, 10), f: C.ctlDk}, {d: railway_rr(0, -3.4, 78, 6.8, 3), f: '#FFFFFF'}, {d: [6, 24, 42, 60].map(function (x) { return railway_pg([[x, -3.4], [x + 9, -3.4], [x + 6, 3.4], [x - 3, 3.4]]); }).join(''), f: C.red}, {d: railway_c(74, 0, 3.4), f: C.red}]; }

SCENES.railway = function (W, H, dk, rnd) {
  var C = railway_C[dk ? 'D' : 'L'], G = railway_geo(W, H), S = G.S, ls = G.ls, ph = G.ph, K = railway_LK, uid = 'rw' + (dk ? 'd' : 'l') + W + 'x' + H + '-', i, k, x, y, a;
  var far = Lay(0), mid = Lay(0), near = Lay(0), still = !ANIM, glow = function (p, x, y, r, c, op) { p.f(railway_c(x, y, r), {r: [x, y, r, [[0, c, op], [0.4, c, op * 0.42], [1, c, 0]]]}); };
  var R = function (a, b) { return a + (b - a) * rnd(); };

  // ---- the attic: a boarded gable wall, the round window, the roof's slopes and beams, shelves of boxed engines
  var p = railway_pen(uid + 'a'), bh = 34 * S, alt = '', ln = '', nail = '';
  for (i = 0; i * bh < H * 0.62; i++) { if (i % 2) alt += railway_r(-40, i * bh, W + 80, bh); ln += seg(-40, i * bh, W + 40, i * bh); x = R(0.05, 0.3) * W; while (x < W) { ln += seg(x, i * bh, x, (i + 1) * bh); nail += railway_c(x - 5 * S, (i + 0.5) * bh, 1.5 * S) + railway_c(x + 5 * S, (i + 0.5) * bh, 1.5 * S); x += R(0.26, 0.5) * Math.max(W, 700 * S); } }
  p.f(alt, C.wall2).s(ln, C.wallLn, 1.6 * S).f(nail, C.wallLn);
  var w = G.win, wx = w[0], wy = w[1], wr = w[2], u = wr / 100;
  if (dk) glow(p, wx, wy, wr * 2.6, '#7F8CF0', 0.5); else glow(p, wx, wy, wr * 2.7, '#FFF9DE', 0.8);
  p.g('translate(' + PT(wx, wy) + ') scale(' + Math.round(u * 1000) / 1000 + ')', function () {
    p.f(railway_c(4, 8, 112), C.shadow).f(railway_c(0, 0, 112), C.frameSh).f(railway_c(0, -2, 108), C.frame).f(railway_c(0, 0, 96), C.frameSh);
    p.clip(railway_c(0, 2, 93), function () {
      p.f(railway_r(-100, -100, 200, 200), {v: [-94, 70, [[0, C.sky[0]], [0.6, C.sky[1]], [1, C.sky[2]]]]});
      if (dk) { var s = ''; [[-70, -40], [-52, -66], [-24, -78], [-34, -30], [-76, -8], [14, -74], [-56, 8], [72, 16], [-14, -46], [66, -58], [80, -26], [-30, 14]].forEach(function (q, j) { s += b1_star4(q[0], q[1], j % 3 ? 2.6 : 5); }); p.f(s, '#FFF6DC'); p.f(railway_c(38, -28, 34), 'rgba(255,245,214,0.16)').f(railway_c(38, -28, 24), C.sun).f(railway_c(31, -34, 5) + railway_c(46, -22, 6.5) + railway_c(36, -16, 3.4), '#E9DCB4'); }
      else { p.f(railway_c(38, -30, 40), 'rgba(255,248,214,0.55)').f(railway_c(38, -30, 26), C.sun); p.f(b1_cloud(-48, -20, 0.5) + b1_cloud(70, 14, 0.36), C.cloud); }
      p.f(railway_sm([[-110, 46], [-70, 30], [-30, 40], [20, 26], [64, 40], [110, 28], [110, 110], [-110, 110]], 1), C.far);
      p.f(railway_pg([[-96, 100], [-96, 58], [-74, 40], [-52, 58], [-52, 100]]) + railway_pg([[20, 100], [20, 64], [44, 46], [68, 64], [68, 100]]), C.roofs); if (dk) p.f(railway_r(-82, 64, 12, 12) + railway_r(36, 68, 12, 12), C.win);
    });
    p.f(railway_r(-4.5, -96, 9, 192) + railway_r(-96, -4.5, 192, 9), C.frame).f(railway_r(3, -96, 1.8, 192) + railway_r(-96, 3, 192, 1.8), C.frameSh).s(railway_c(0, 0, 48), C.frameSh, 9).s(railway_c(0, -1, 48), C.frame, 7);
    // the sill, and the cat asleep on it
    p.f(railway_rr(-92, 92, 184, 13, 4), C.frameSh).f(railway_rr(-92, 90, 184, 9, 4), C.frame);
    if (still) p.g('translate(-52 88)', function () { p.s(railway_tail(0), C.catDk, 9).s(railway_tail(0), C.cat, 6.4); });
    p.f('M-62 91Q-66 62 -38 56Q-14 50 8 58Q22 63 24 76L26 91Z', C.cat).f('M-62 91Q-66 62 -38 56Q-24 53 -12 54Q-44 62 -46 91Z', C.catDk).f('M-34 57Q-28 66 -32 74M-20 54Q-14 64 -18 74', C.catDk);
    p.s('M-30 57Q-25 65 -29 73M-16 55Q-11 63 -15 72M-2 56Q3 64 0 72', C.catDk, 3.4).f('M12 74L13 55L23 64Q28 63 33 64L43 55L44 74Q46 90 28 91Q10 90 12 74Z', C.cat).f('M15 66L16 59L21 65ZM41 66L40 59L35 65Z', '#F2A7B5').s('M17 77Q20 80 23 77M33 77Q36 80 39 77', '#3A3048', 2).f('M26.4 80H29.6L28 82Z', '#F28C9E').s('M26 63V68M30 63V68', C.catDk, 2.2).f(railway_e(16, 90, 9, 4), C.catHi);
  });
  if (G.pic) { p.g('translate(' + PT(G.pic[0], G.pic[1]) + ') scale(' + n1(G.pic[2] * 10) / 10 + ')', function () { p.f(railway_r(-50, -38, 108, 86), C.shadow).f(railway_r(-54, -44, 108, 86), C.shelfDk).f(railway_r(-51, -41, 102, 80), C.shelf).f(railway_r(-46, -36, 92, 70), C.paper);
    p.s(railway_rr(-37, -26, 74, 48, 22), C.lco.g[2], 3).s('M-20 22C2 22 -2 -4 18 -4H37', C.red, 3).s(railway_rr(-37, -26, 74, 48, 22), C.paper, 1.1).s('M-32 5H-22M-34 -8H-26', C.box[3], 2.4).f(railway_r(-12, -16, 16, 9), C.box[2]).f(railway_c(14, 8, 6), C.lake[1]).s('M-36 29H-8M4 29H24', C.pathDk, 1.6); }); }
  G.shelves.forEach(function (q, j) { railway_shelf(p, C, q[0], q[1], q[2], q[3], j ? 0 : ph ? 0 : 3); });
  // the roof slopes left and right: boards, rafters along them, the collar beam across
  [1, -1].forEach(function (d) { var X = function (v) { return d > 0 ? v : W - v; }, ax = G.slope[0], ay = G.slope[1], L = Math.sqrt(ax * ax + ay * ay), nx = ay / L, ny = ax / L, edge = function (o) { return [[X(ax + 60 * ax / L * 1.4 - nx * o), -60 * ay / L * 1.4 - ny * o], [X(-60 * ax / L * 1.4 - nx * o), ay + 60 * ay / L * 1.4 - ny * o]]; };
    var e0 = edge(0), sl = '', o; p.f(railway_pg([[X(-60), -60], e0[0], e0[1]]), d > 0 ? C.slope : C.slope2); for (o = 34 * S; o < L * 0.5; o += 26 * S) { var q = edge(o); sl += seg(q[0][0], q[0][1], q[1][0], q[1][1]); } p.s(sl, C.slopeLn, 1.6 * S);
    var band = function (o0, o1, c) { var a = edge(o0), b = edge(o1); p.f(railway_pg([a[0], a[1], b[1], b[0]]), c); }; band(0, 24 * S, d > 0 ? C.beam : C.beamDk); band(0, 6 * S, d > 0 ? C.beamHi : C.beam); band(-9 * S, 0, C.shadow); });
  y = G.beam[0]; a = G.beam[1]; p.f(railway_r(-40, y + a, W + 80, 9 * S), C.shadow).f(railway_r(-40, y, W + 80, a), C.beam).f(railway_r(-40, y, W + 80, a * 0.24), C.beamHi).f(railway_r(-40, y + a * 0.86, W + 80, a * 0.14), C.beamDk);
  ln = ''; for (i = 0; i < W / (170 * S); i++) { x = R(0, 1) * W; ln += 'M' + PT(x, y + a * R(0.4, 0.7)) + 'q' + n1(30 * S) + ' ' + n1(R(-3, 3) * S) + ' ' + n1(R(60, 130) * S) + ' 0'; } p.s(ln, C.beamDk, 1.3 * S, 0.6);
  p.f([0.2, 0.8].map(function (f) { return railway_c(W * f - 9 * S, y + a / 2, 3 * S) + railway_c(W * f + 9 * S, y + a / 2, 3 * S); }).join(''), C.beamDk);
  far.raw = p.out();

  // ---- the layout: hills and mountains, the station on its bank, the lake and its viaduct, the village, the fair, the near line
  p = railway_pen(uid + 'm'); var dkY = G.deck, v0 = G.via[0], v1 = G.via[1], nA = G.via[2], wY = G.via[3], T = C.turf, TR = C.tree;
  p.def('f1', function () { railway_fir(p, C, [TR[0], TR[1], TR[2]], 0); }).def('f2', function () { railway_fir(p, C, [TR[1], TR[2], TR[3]], 1); }).def('b1', function () { railway_puff(p, C, C.ball); }).def('b2', function () { railway_puff(p, C, [TR[0], TR[1], TR[2]]); });
  var tree = function (x, y, h, kd) { p.use(kd || 'f1', x, y, h / 100); };
  // the far rolling hills, with firs along them
  var hl = [], hb = dkY - 26 * S; for (x = -60; x <= W + 60; x += 60) hl.push([x, hb + Math.sin(x / (150 * S) + 1) * 13 * S + Math.sin(x / (61 * S)) * 5 * S]);
  p.f(railway_sm(hl) + 'V' + n1(H) + 'H-60Z', T[3]); for (i = 0; i < hl.length - 1; i++) if (i % 2 || !ph) tree(hl[i][0] + 20 * S, hl[i][1] + 5 * S, (26 + (i * 7 % 14)) * ls, 'f2');
  [G.peak2, G.peak].forEach(function (m, j) { p.g('translate(' + PT(m[0], m[1]) + ') scale(' + n1(m[2] * (j ? 1 : -1) * 100) / 100 + ' ' + n1(m[2] * 100) / 100 + ')', function () { railway_mountain(p, C, 1); }); });
  // the valley floor behind the lake, then the right bank that carries the station
  var vf = [[-60, dkY + 60 * S], [W * 0.1, dkY + 46 * S], [v0, dkY + 30 * S], [(v0 + v1) / 2, dkY + 44 * S], [v1, dkY + 34 * S], [W + 60, dkY + 40 * S]];
  p.f(railway_sm(vf) + 'V' + n1(H) + 'H-60Z', {v: [dkY + 30 * S, G.rail, [[0, T[2]], [0.5, T[1]], [1, T[1]]]]});
  p.f(railway_sm([[-60, dkY + 96 * S], [W * 0.14, dkY + 72 * S], [v0 + 40 * S, dkY + 112 * S], [(v0 + v1) / 2, dkY + 190 * S], [W * 0.5, H], [-60, H]]) + 'Z', T[1]);
  var bk = 'M' + PT(v1 - 6 * S, dkY - 3 * S) + 'H' + n1(W + 60) + 'V' + n1(dkY + 150 * S) + 'H' + n1(v1 + 20 * S) + 'Q' + PT(v1 + 34 * S, dkY + 60 * S) + ' ' + PT(v1 - 6 * S, dkY + 24 * S) + 'Z';
  p.f(bk, {v: [dkY, dkY + 130 * S, [[0, T[1]], [0.35, T[2]], [1, T[1]]]]}).f(railway_r(v1 - 8 * S, dkY + 6 * S, W, 22 * S), C.st[2]).f(railway_r(v1 - 8 * S, dkY + 3 * S, W, 7 * S), C.st[0]); ln = '';
  for (x = v1; x < W + 40; x += 24 * S) ln += seg(x, dkY + 10 * S, x, dkY + 19 * S) + seg(x + 12 * S, dkY + 19 * S, x + 12 * S, dkY + 28 * S); p.s(ln + seg(v1 - 8 * S, dkY + 19 * S, W + 40, dkY + 19 * S), C.st[3], 1.2 * S, 0.7);
  // the station behind the far line
  var st = G.sta, sg = st[1]; if (dk) glow(p, st[0] + 145 * sg, dkY - 60 * sg, 230 * sg, '#FFC868', 0.34);
  tree(st[0] - 16 * sg, dkY - 14 * S, 84 * ls * 0.8, 'f1'); tree(st[0] + 306 * sg, dkY - 14 * S, 96 * ls * 0.8, 'f1'); tree(st[0] + 336 * sg, dkY - 13 * S, 74 * ls * 0.8, 'b1'); if (!ph) { tree(st[0] + 372 * sg, dkY - 14 * S, 88 * ls * 0.8, 'f2'); tree(st[0] + 408 * sg, dkY - 13 * S, 70 * ls * 0.8, 'b2'); }
  p.f(railway_r(st[0] - 24 * sg, dkY - 14 * S, 346 * sg, 13 * S), C.plat).f(railway_r(st[0] - 24 * sg, dkY - 14 * S, 346 * sg, 3 * S), C.edge).f(railway_r(st[0] - 24 * sg, dkY - 5 * S, 346 * sg, 4 * S), C.platDk);
  p.g('translate(' + PT(st[0], dkY - 14 * S) + ') scale(' + Math.round(sg * 1000) / 1000 + ')', function () { railway_station(p, C, dk, still); });
  [[14, '#3F78B8', '#F4B53C', '#F2C6A0'], [84, '#D9573F', '#3A3650', '#9A6242'], [212, '#2E9C86', '#D9573F', '#6E4630'], [240, '#F4B53C', '#4B78C9', '#F2C6A0'], [310, '#7B5BA6', '#2E9C86', '#C98A5E']].forEach(function (f, j) { railway_fig(p, st[0] + f[0] * sg, dkY - 13 * S, 0.86 * ls * (ph ? 0.8 : 1), dk ? mix(f[1], '#1A1440', 0.35) : f[1], dk ? mix(f[2], '#1A1440', 0.35) : f[2], dk ? mix(f[3], '#1A1440', 0.3) : f[3]); });
  // the lake: shore, water, glints, reeds
  var lk = G.lake, shore = function (g, o) { var q = [], j; for (j = 0; j < 14; j++) { var t = j / 14 * Math.PI * 2, r = 1 + 0.07 * Math.sin(t * 3 + 1) + 0.05 * Math.sin(t * 5); q.push([lk[0] + Math.cos(t) * (lk[2] + g) * r, lk[1] + o + Math.sin(t) * (lk[3] + g * 0.4) * r]); } return railway_sm(q, 1); };
  p.f(shore(9 * S, 0), C.path).f(shore(4 * S, 2 * S), C.lakeHi).f(shore(0, 3 * S), {v: [lk[1] - lk[3], lk[1] + lk[3], [[0, C.lake[0]], [0.4, C.lake[1]], [1, C.lake[2]]]]});
  // the viaduct: its arches' shaded insides, its face with ringed arches, piers with cutwaters, its reflection
  var pw = 15 * S, mw = (v1 - v0) / nA, rA = (mw - pw) / 2, top = dkY + 4 * S, spr = dkY + 20 * S + rA, face = function (ox) { var d = 'M' + PT(v0 - 4 * S + ox, top) + 'H' + n1(v1 + 4 * S) + 'V' + n1(wY), j; for (j = nA - 1; j >= 0; j--) { var a0 = v0 + j * mw + pw / 2 + ox, a1 = a0 + rA * 2; d += 'H' + n1(a1) + 'V' + n1(spr) + 'A' + n1(rA) + ' ' + n1(rA) + ' 0 0 0 ' + PT(a0, spr) + 'V' + n1(wY); } return d + 'H' + n1(v0 - 4 * S + ox) + 'Z'; };
  var rf = '', gl = ''; for (i = 0; i <= nA; i++) { x = v0 + i * mw; if (i && i < nA) for (k = 0; k < 6; k++) rf += railway_r(x - pw * 0.7 + (k % 2 ? 3 : -2) * S, wY + (4 + k * 7) * S, pw * (1.5 - k * 0.12), 4.2 * S); } p.f(rf, C.st[1], dk ? 0.35 : 0.5);
  for (i = 0; i < (ph ? 9 : 20); i++) { a = R(0, 6.28); k = Math.sqrt(R(0.05, 0.8)); x = lk[0] + Math.cos(a) * lk[2] * k; y = lk[1] + 6 * S + Math.sin(a) * lk[3] * k * 0.85; gl += railway_rr(x, y, R(14, 38) * S, 2 * S, S); } p.f(gl, C.lakeHi, dk ? 0.5 : 0.75);
  p.f(face(8 * S), C.st[3]).f(face(0), {v: [top, wY, [[0, C.st[0]], [0.3, C.st[1]], [1, C.st[2]]]]});
  ln = ''; k = ''; var jt = '', bs = ''; for (i = 0; i < nA; i++) { x = v0 + (i + 0.5) * mw; k += 'M' + PT(x - rA, spr) + 'A' + n1(rA) + ' ' + n1(rA) + ' 0 0 1 ' + PT(x + rA, spr); for (var j = 0; j <= 8; j++) { a = Math.PI + j / 8 * Math.PI; jt += seg(x + Math.cos(a) * rA, spr + Math.sin(a) * rA, x + Math.cos(a) * (rA + 6 * S), spr + Math.sin(a) * (rA + 6 * S)); } }
  p.s(k, C.st[0], 11 * S).s(jt, C.st[2], 1.2 * S); for (i = 0; i <= nA; i++) { x = v0 + i * mw; if (i && i < nA) { p.f(railway_r(x - pw / 2, spr, 3.4 * S, wY - spr), C.st[0], 0.8); bs += railway_pg([[x - pw * 0.8, wY + 4 * S], [x - pw * 0.8, wY - 7 * S], [x + pw * 0.8, wY - 7 * S], [x + pw * 0.8, wY + 4 * S]]); ln += seg(x - pw / 2, spr + 14 * S, x + pw / 2, spr + 14 * S) + seg(x - pw / 2, spr + 28 * S, x + pw / 2, spr + 28 * S) + seg(x, spr + 14 * S, x, spr + 28 * S) + seg(x - pw / 2, spr + 42 * S, x + pw / 2, spr + 42 * S); ln += seg(x - pw * 0.34, top + 24 * S, x + pw * 0.3, top + 24 * S); } }
  p.f(bs, C.st[2]).s(ln, C.st[2], 1.3 * S).f(railway_r(v0 - 6 * S, top - 4 * S, v1 - v0 + 12 * S, 7 * S), C.st[0]).f(railway_r(v0 - 6 * S, top + 3 * S, v1 - v0 + 12 * S, 3 * S), C.st[3]);
  p.f(railway_pg([[v1 + 14 * S, top + 20 * S], [v1 + 36 * S, top + 52 * S], [v1 + 30 * S, top + 84 * S], [v1 + 58 * S, wY + 8 * S], [v1 - 4 * S, wY + 12 * S], [v1 - 2 * S, top + 20 * S]]), C.rk[2]).f(railway_pg([[v1 + 14 * S, top + 20 * S], [v1 + 36 * S, top + 52 * S], [v1 + 22 * S, top + 60 * S], [v1 + 10 * S, top + 90 * S], [v1 + 8 * S, top + 20 * S]]) + railway_pg([[v1 + 30 * S, top + 84 * S], [v1 + 58 * S, wY + 8 * S], [v1 + 26 * S, wY + 8 * S]]), C.rk[0]);
  p.f(railway_r(v1 - 9 * S, top, 20 * S, wY - top + 6 * S), {h: [v1 - 9 * S, v1 + 11 * S, [[0, C.st[0]], [0.5, C.st[1]], [1, C.st[2]]]]}).f(railway_r(v1 - 13 * S, wY - 6 * S, 28 * S, 13 * S), C.st[2]).f(railway_r(v1 - 12 * S, top - 4 * S, 26 * S, 8 * S), C.st[0]).f(railway_r(v1 - 9 * S, top + 4 * S, 20 * S, 3 * S), C.st[3]);
  if (dk) for (i = 0; i < nA; i++) { x = v0 + (i + 0.5) * mw; p.f('M' + PT(x - rA, wY) + 'V' + n1(spr) + 'A' + n1(rA) + ' ' + n1(rA) + ' 0 0 1 ' + PT(x + rA, spr) + 'V' + n1(wY) + 'Z', {v: [spr - rA, wY, [[0, '#FFC868', 0], [1, '#FFC868', 0.3]]]}); }
  // the far line's rails, two tracks
  p.f(railway_r(v0 - 30 * S, dkY - 2 * S, W, 5 * S), C.balDk).s(seg(v0 - 30 * S, dkY - 1 * S, W + 40, dkY - 1 * S), C.railHi, 1.5 * S).s(seg(v0 - 30 * S, dkY - 7 * S, W + 40, dkY - 7 * S), C.rail, 1.2 * S, 0.7);
  // the tunnel's mouth in the mountain's side
  var tp = function (g) { var q = 27 * ls + g; return 'M' + PT(v0 - 20 * S - q * 0.62, dkY + 4 * S) + 'V' + n1(dkY - 26 * ls) + 'A' + n1(q * 0.62) + ' ' + n1(q) + ' 0 0 1 ' + PT(v0 - 20 * S + q * 0.62, dkY - 26 * ls) + 'V' + n1(dkY + 4 * S) + 'Z'; };
  p.f(railway_pg([[v0 - 58 * ls, dkY + 26 * S], [v0 - 52 * ls, dkY - 64 * ls], [v0 + 8 * ls, dkY - 70 * ls], [v0 + 14 * ls, dkY + 26 * S]]), C.st[2]).f(railway_pg([[v0 - 56 * ls, dkY - 62 * ls], [v0 - 54 * ls, dkY - 70 * ls], [v0 + 12 * ls, dkY - 77 * ls], [v0 + 10 * ls, dkY - 68 * ls]]), C.st[0]).f(tp(9 * ls), C.st[0]).f(tp(5 * ls), C.st[3]).f(tp(0), C.dark);
  ln = ''; for (k = 0; k < 4; k++) ln += seg(v0 - 50 * ls, dkY - (50 - k * 18) * ls, v0 - 42 * ls, dkY - (50 - k * 18) * ls) + seg(v0 + 2 * ls, dkY - (54 - k * 18) * ls, v0 + 11 * ls, dkY - (55 - k * 18) * ls); p.s(ln, C.st[3], 1.4 * S);
  // the red train, on its way over the viaduct
  var beam = function (x, y, s) { p.f(railway_pg([[x, y - 5 * s], [x + 330 * s, y - 62 * s], [x + 330 * s, y + 84 * s], [x, y + 5 * s]]), {h: [x, x + 330 * s, [[0, '#FFE9A8', 0.62], [1, '#FFE9A8', 0]]]}); };
  if (still && dk) beam(G.nose2 - 20 * G.ts, dkY - 93 * G.ts, G.ts);
  if (still) p.clip(railway_r(v0 - 24 * S, 0, W, dkY + 4 * S), function () { railway_consist(2, G.nose2, G.ts).forEach(function (q) { p.g('translate(' + PT(q[1], dkY - 2 * S) + ') scale(' + G.ts.toFixed(3) + ')', function () { railway_vehicle(p, q[0], q[0] === 'c' ? railway_mx(C.coach, C.coach2) : railway_mx(C.lco, C.lco2), dk, -0.5, 'b'); }); }); });

  // ---- the village climbing the mountain's foot
  var vl = G.vil, vs = vl[2], hs = ph ? [[112, 498, 34, 24, 20, 20, 3, 2, 0], [40, 506, 38, 27, 22, 22, 1, 1, 1], [78, 540, 42, 31, 24, 24, 0, 0, 1], [18, 556, 44, 32, 26, 20, 4, 4, 0]]
    : [[92, 452, 38, 26, 22, 22, 5, 5, 0], [176, 440, 36, 25, 21, 21, 1, 1, 1], [262, 452, 40, 28, 23, 24, 2, 3, 0], [340, 474, 40, 28, 23, 22, 0, 0, 1], [48, 500, 48, 35, 27, 27, 4, 0, 1], [142, 492, 48, 35, 27, 27, 3, 2, 0], [232, 504, 50, 36, 28, 28, 0, 1, 1], [322, 524, 50, 36, 28, 27, 1, 4, 0]];
  var X = function (v) { return ph ? v * S : v / 1280 * W; };
  if (dk) { glow(p, X(ph ? 70 : 200), 500 * S, (ph ? 110 : 230) * S, '#FFB85C', 0.42); }
  p.s(ph ? railway_sm([[X(-10), 580 * S], [X(70), 566 * S], [X(128), 548 * S], [X(150), 512 * S], [X(110), 505 * S]]) : railway_sm([[X(300), 640 * S], [X(296), 590 * S], [X(306), 540 * S], [X(210), 512 * S], [X(120), 506 * S], [X(210), 462 * S], [X(330), 484 * S]]), C.pathDk, (ph ? 11 : 17) * S).s(ph ? railway_sm([[X(-10), 579 * S], [X(70), 565 * S], [X(128), 547 * S], [X(150), 511 * S], [X(110), 504 * S]]) : railway_sm([[X(300), 640 * S], [X(296), 590 * S], [X(306), 539 * S], [X(210), 511 * S], [X(120), 505 * S], [X(210), 461 * S], [X(330), 483 * S]]), C.path, (ph ? 8 : 13) * S);
  (ph ? [[8, 506, 48, 'f2'], [98, 500, 40, 'f2'], [146, 520, 42, 'b1']] : [[26, 470, 70, 'f2'], [62, 446, 58, 'f1'], [150, 440, 56, 'f2'], [236, 444, 60, 'f1'], [316, 452, 52, 'b1'], [398, 486, 66, 'f1'], [20, 510, 74, 'f1'], [214, 498, 46, 'b2']]).forEach(function (q) { tree(X(q[0]), q[1] * S, q[2] * S, q[3]); });
  hs.forEach(function (h) { railway_house(p, C, dk, X(h[0]), h[1] * S, h[2] * S, h[3] * S, h[4] * S, h[5] * S, h[6], h[7], h[8]); });
  (ph ? [[136, 566, 46, 'f1'], [4, 572, 54, 'f1']] : [[118, 520, 62, 'b1'], [206, 526, 74, 'f1'], [300, 540, 58, 'b2'], [16, 540, 84, 'f2'], [404, 556, 84, 'f2'], [436, 574, 64, 'f1']]).forEach(function (q) { tree(X(q[0]), q[1] * S, q[2] * S, q[3]); });
  // little lamps along the lane
  var lampAt = ph ? [[62, 548], [130, 540]] : [[96, 512], [196, 514], [296, 558], [386, 498]]; lampAt = lampAt.map(function (q) { return [X(q[0]), q[1] * S]; }); if (!ph) lampAt.push([st[0] + 40 * sg, dkY - 14 * S], [st[0] + 252 * sg, dkY - 14 * S], [W * 0.795, 598 * S], [W * 0.94, 598 * S]); else lampAt.push([W * 0.7, 604 * S]);
  lampAt.forEach(function (q) { p.s(seg(q[0], q[1], q[0], q[1] - 26 * S), C.ctlDk, 2 * S).f(railway_c(q[0], q[1] - 28 * S, 3.8 * S), dk ? '#FFE7A6' : C.face); if (dk) glow(p, q[0], q[1] - 28 * S, 26 * S, '#FFD27A', 0.75); });

  // ---- the bank under the station: a lane winding down to the fair, trees, a few sheep
  var fw = G.wheel, fx = fw[0], fy = fw[1], fr = fw[2], fs = fr / 60, by = fy + 72 * fs;
  if (!ph) { var lane = railway_sm([[W + 50, dkY + 44 * S], [W * 0.93, dkY + 52 * S], [W * 0.82, dkY + 60 * S], [W * 0.757, dkY + 92 * S], [W * 0.79, dkY + 134 * S], [W * 0.77, dkY + 176 * S], [W * 0.75, dkY + 240 * S]]); p.s(lane, C.pathDk, 15 * S).s(lane, C.path, 11.5 * S);
    [[0.738, 66, 60, 'f1'], [0.772, 58, 44, 'b2'], [0.8, 56, 56, 'f2'], [0.905, 74, 62, 'b1'], [0.94, 82, 70, 'f1'], [0.972, 78, 58, 'f2'], [0.99, 100, 70, 'b2'], [0.8, 128, 50, 'b1'], [0.735, 150, 72, 'f2']].forEach(function (q) { tree(W * q[0], dkY + q[1] * S, q[2] * S, q[3]); });
    [[0.862, 66, 1], [0.878, 74, -1], [0.848, 76, 1], [0.958, 128, -1], [0.972, 138, 1]].forEach(function (q) { p.g('translate(' + PT(W * q[0], dkY + q[1] * S) + ') scale(' + q[2] * S + ' ' + S + ')', function () { p.s('M-4 -3V2M4 -3V2', C.ink, 1.8).f(railway_e(0, -6, 7.4, 5) + railway_c(-4, -8, 3.4) + railway_c(2, -9, 3.6), dk ? '#A9B0DC' : '#FFFFFF').f(railway_e(8, -8.4, 3, 2.6), C.ink); }); }); }
  else { tree(W * 0.8, dkY + 62 * S, 40 * S, 'f1'); tree(W * 0.9, dkY + 50 * S, 34 * S, 'b1'); tree(W * 0.97, dkY + 66 * S, 48 * S, 'f2'); }

  // ---- the fair: the wheel on its trestle, a striped tent, a stall
  if (dk) glow(p, fx, fy, fr * 2, '#FF9A6A', 0.36);
  p.f(railway_e(fx, by, 64 * fs, 6 * fs), C.shadow).s('M' + PT(fx - 34 * fs, by) + 'L' + PT(fx, fy) + 'L' + PT(fx + 34 * fs, by) + 'M' + PT(fx - 21 * fs, fy + 44 * fs) + 'H' + n1(fx + 21 * fs), C.st[3], 6 * fs).s('M' + PT(fx - 35 * fs, by) + 'L' + PT(fx - 1, fy) + 'L' + PT(fx + 33 * fs, by), C.quoin, 2.6 * fs);
  if (still) p.g('translate(' + PT(fx, fy) + ') scale(' + Math.round(fs * 1000) / 1000 + ')', function () { p.parts(railway_ferris(C, dk)); for (k = 0; k < 10; k++) p.def('g' + (k % 4), function () { p.parts(railway_gondola(C, k)); }).at('g' + (k % 4), 'translate(' + PT(Math.cos(k * 0.628) * 58, Math.sin(k * 0.628) * 58) + ')'); });
  var tent = function (x, y, s, c) { p.f(railway_e(x, y, 30 * s, 4 * s), C.shadow).f('M' + PT(x - 26 * s, y) + 'L' + PT(x - 24 * s, y - 24 * s) + 'H' + n1(x + 24 * s) + 'L' + PT(x + 26 * s, y) + 'Z', C.quoin).f([-26, -7, 12].map(function (q) { return railway_pg([[x + q * s, y], [x + (q * 0.93 + 0.6) * s, y - 24 * s], [x + (q * 0.93 + 9) * s, y - 24 * s], [x + (q + 9.6) * s, y]]); }).join(''), c).f(railway_pg([[x - 30 * s, y - 23 * s], [x, y - 52 * s], [x + 30 * s, y - 23 * s]]), c).f(railway_pg([[x - 11 * s, y - 23 * s], [x, y - 52 * s], [x + 11 * s, y - 23 * s]]), C.quoin).f('M' + PT(x - 5 * s, y) + 'L' + PT(x, y - 20 * s) + 'L' + PT(x + 5 * s, y) + 'Z', dk ? C.win : C.dark).s(seg(x, y - 52 * s, x, y - 62 * s), C.brassDk, 1.6 * s).f(railway_pg([[x, y - 62 * s], [x + 11 * s, y - 58.5 * s], [x, y - 55 * s]]), C.wheel[1]); };
  if (!ph) { tent(fx - 104 * S, by + 2 * S, 0.95 * S, C.wheel[0]); tent(fx + 96 * S, by + 4 * S, 1.05 * S, C.wheel[3]); tree(fx - 146 * S, by + 2 * S, 62 * S, 'b1'); tree(fx + 142 * S, by + 2 * S, 88 * S, 'f1'); } else { tent(fx - 58 * S, by + 2 * S, 0.62 * S, C.wheel[0]); }
  [[-62, '#F4B53C', '#D9573F'], [-50, '#3F78B8', '#F4B53C'], [48, '#D9573F', '#2E9C86'], [18, '#2E9C86', '#3A3650']].forEach(function (f, j) { if (ph && j < 2) return; railway_fig(p, fx + f[0] * fs, by + 6 * S + (j % 2) * 3 * S, 0.95 * ls, dk ? mix(f[1], '#1A1440', 0.3) : f[1], dk ? mix(f[2], '#1A1440', 0.3) : f[2], ['#9A6242', '#F2C6A0', '#6E4630', '#C98A5E'][j]); });

  // ---- a sailing boat and two swans on the lake
  var bx = lk[0] + lk[2] * (ph ? -0.35 : 0.52), bY = lk[1] + lk[3] * (ph ? 0.35 : -0.12), bz = (ph ? 0.6 : 0.95) * S;
  p.g('translate(' + PT(bx, bY) + ') scale(' + n1(bz * 100) / 100 + ')', function () { p.f(railway_e(0, 6, 24, 3), C.lake[2], 0.6).s('M0 0V-42', C.shelfDk, 2.2).f('M2 -5V-40Q18 -24 20 -5Z', C.quoin).f('M-2 -5V-34Q-13 -20 -14 -5Z', C.wheel[0]).f('M-22 -3H22Q18 6 10 6H-12Q-19 6 -22 -3Z', C.box[1]).f(railway_r(-22, -3, 44, 2.4), C.quoin); });
  [[0.1, 0.42, 1], [0.2, 0.55, -1]].forEach(function (q) { p.g('translate(' + PT(lk[0] - lk[2] * (ph ? -0.1 : 0.62) + q[0] * 200 * S * (ph ? 0.4 : 1), lk[1] + lk[3] * q[1] * (ph ? 1 : 0.5)) + ') scale(' + n1(bz * q[2] * 100) / 100 + ' ' + n1(bz * 100) / 100 + ')', function () { p.f('M-10 0Q-12 -7 -4 -8Q3 -8 5 -4Q4 -14 9 -15Q13 -15 13 -11L16 -9L12.5 -9Q10 -10 10 -6Q11 1 4 2H-6Q-10 2 -10 0Z', dk ? '#C6CCF0' : '#FFFFFF').f('M12.6 -11L17 -9L12.6 -8.6Z', '#F2963E'); }); });

  // ---- the near line: meadow, fence, the crossing's road, ballast, sleepers, rails
  var mY = G.rail - (ph ? 64 : 86) * S, ty = function (x) { return railway_ty(G, W, x); }, strip = function (o0, o1) { var q = [], x; for (x = -40; x <= W + 40; x += W / 16) q.push([x, ty(x) + o0 * S]); var r = q.map(function (e) { return [e[0], e[1] + (o1 - o0) * S]; }).reverse(); return railway_ln(q) + 'L' + railway_ln(r).slice(1) + 'Z'; };
  p.f(railway_sm([[-60, mY + 8 * S], [W * 0.16, mY - 6 * S], [W * 0.36, mY + 16 * S], [W * 0.58, mY + 20 * S], [W * 0.78, mY + 2 * S], [W + 60, mY - 4 * S]]) + 'V' + n1(H) + 'H-60Z', {v: [mY, G.rail, [[0, T[0]], [0.35, T[1]], [1, T[2]]]]});
  ln = ''; for (i = 0; i < (ph ? 18 : 42); i++) { x = R(0, W); y = mY + R(24, ph ? 42 : 62) * S; ln += 'M' + PT(x, y) + 'l' + PT(-3 * S, -6 * S) + 'M' + PT(x + 2 * S, y) + 'l' + PT(1.5 * S, -8 * S) + 'M' + PT(x + 4 * S, y) + 'l' + PT(4 * S, -5 * S); } p.s(ln, T[3], 1.6 * S, 0.7);
  [0, 1, 2, 3].forEach(function (c) { var d = ''; for (i = 0; i < (ph ? 6 : 13); i++) d += railway_c(R(0, W), mY + R(26, ph ? 44 : 60) * S, R(1.8, 3) * S); p.f(d, C.fl[c]); });
  var cr = G.cross; if (cr) { p.f(railway_pg([[cr - 18 * S, mY + 6 * S], [cr + 16 * S, mY + 6 * S], [cr + 40 * S, G.tableY], [cr - 44 * S, G.tableY]]), C.balDk).f(railway_pg([[cr - 15 * S, mY + 6 * S], [cr + 13 * S, mY + 6 * S], [cr + 35 * S, G.tableY], [cr - 39 * S, G.tableY]]), C.bal); }
  // a white fence along the line, broken by the road
  ln = ''; k = ''; for (x = 10 * S; x < W + 20; x += 26 * S) { if (cr && Math.abs(x - cr) < 44 * S) continue; y = ty(x) - 32 * S; ln += seg(x, y, x, y - 17 * S); if (!(cr && Math.abs(x + 26 * S - cr) < 44 * S)) k += seg(x, y - 13 * S, x + 26 * S, ty(x + 26 * S) - 45 * S) + seg(x, y - 7 * S, x + 26 * S, ty(x + 26 * S) - 39 * S); } p.s(k, C.quoin, 1.8 * S).s(ln, C.quoin, 2.8 * S);
  p.f(strip(-19, 17), C.balDk).f(strip(-17, 13), C.bal); var b1 = '', b2 = ''; for (i = 0; i < (ph ? 60 : 130); i++) { x = R(-10, W + 10); y = ty(x) + R(-15, 12) * S; if (i % 2) b1 += railway_r(x, y, 3.4 * S, 2.2 * S); else b2 += railway_r(x, y, 3 * S, 2 * S); } p.f(b1, C.balHi).f(b2, C.balDk);
  k = ''; ln = ''; for (x = -20 * S; x < W + 30 * S; x += (ph ? 18 : 25) * S) { y = ty(x); var h = ph ? 0.72 : 1; k += railway_pg([[x + 3 * S, y - 13 * S * h], [x + 13 * S * h, y - 13 * S * h], [x + 11 * S * h, y + 7 * S], [x - 1 * S, y + 7 * S]]); ln += railway_r(x - 1 * S, y + 7 * S, 12 * S * h, 3 * S); } p.f(k, C.slpHi).f(ln, C.slp);
  if (cr) p.f(railway_pg([[cr - 30 * S, ty(cr) - 15 * S], [cr + 24 * S, ty(cr) - 15 * S], [cr + 30 * S, ty(cr) + 10 * S], [cr - 37 * S, ty(cr) + 10 * S]]), C.wd[1]).s([0, 1, 2, 3].map(function (q) { return seg(cr - (30 + q * 1.8) * S, ty(cr) - (11 - q * 6) * S, cr + (24 + q * 1.6) * S, ty(cr) - (11 - q * 6) * S); }).join(''), C.wd[3], 1.4 * S);
  var rl = function (o) { var q = [], x; for (x = -40; x <= W + 40; x += W / 16) q.push([x, ty(x) + o * S]); return railway_ln(q); }, gg = ph ? 8 : 11; p.s(rl(-gg + 1.6), C.slp, 3.4 * S).s(rl(-gg), C.railHi, 2.2 * S).s(rl(2.6), C.slp, 4.6 * S).s(rl(1.4), C.rail, 3.6 * S).s(rl(0.4), C.railHi, 2 * S);
  // the near signal, and the far end's two little ones
  var sq = G.sig, sgs = [[sq[0], ty(sq[0]) - 24 * S, 1.24 * S * sq[1]], [v0 + (ph ? 8 : 26) * S, dkY + 1 * S, 0.5 * ls], [v1 - 6 * S, dkY + 1 * S, 0.5 * ls]], sig = function (q, up) { p.g('translate(' + PT(q[0], q[1]) + ') scale(' + Math.round(q[2] * 1000) / 1000 + ')', function () { railway_sigPost(p, C); if (still) p.g('translate(0 -84) rotate(' + (up ? -45 : 0) + ')', function () { p.parts(railway_sigArm(C)); p.f(railway_c(-9, 0, 5), up ? C.grn : '#FF5A4C'); }); }); };
  sgs.forEach(function (q, j) { sig(q, 0); });

  // ---- the desk lamp, switched off, leaning over it all
  var dl = G.dl; if (dl) p.g('translate(' + PT(dl[0], dl[1]) + ') scale(' + n1(dl[2] * 100) / 100 + ')', function () {
    p.s('M4 40V-8L-14 -112L-84 -124', C.lampDk, 9).s('M2 40V-8L-16 -112L-84 -125', C.lampHi, 3).f(railway_c(4, -8, 9) + railway_c(-15, -112, 9), C.lampDk).f(railway_c(4, -8, 5) + railway_c(-15, -112, 5), C.lampHi).f(railway_rr(-10, 26, 28, 30, 5), C.lampDk);
    p.f(railway_e(-112, -66, 40, 9), C.lampIn).f('M-90 -138Q-86 -124 -80 -116Q-72 -100 -72 -66H-152Q-152 -100 -130 -116Q-108 -128 -104 -140Z', {h: [-152, -72, [[0, C.lampDk], [0.35, C.lamp], [0.55, C.lampHi], [0.72, C.lamp], [1, C.lampDk]]]}).f('M-152 -66A40 9 0 0 0 -72 -66L-74 -70A38 7 0 0 1 -150 -70Z', C.lampDk).f(railway_c(-112, -62, 8), dk ? '#6A5F86' : '#FFFFFF').f(railway_rr(-107, -146, 22, 13, 4), C.lampDk); });

  // ---- the light through the round window: sunbeams by day, moonlight by night
  a = Math.min(W * 0.62, 900 * S); [[-0.92, -0.42, 0.9, 1.34], [-0.3, 0.14, 0.62, 0.92], [0.28, 0.86, 0.2, 0.5]].forEach(function (q) { var c = dk ? '#A9B4FF' : '#FFF6CF', o = dk ? 0.15 : 0.34;
    p.f(railway_pg([[wx + q[0] * wr, wy - Math.sqrt(1 - q[0] * q[0]) * wr * 0.2], [wx + q[1] * wr, wy + wr * 0.5], [wx - a * q[2] + 60 * S, G.rail - 40 * S], [wx - a * q[3], G.rail - 40 * S]]), {v: [wy, G.rail - 40 * S, [[0, c, o], [1, c, 0]]]}); });
  // the green train, waiting on the near line
  if (still && dk) beam(G.nose - 20 * G.fs, railway_ty(G, W, G.nose) - 91 * G.fs, G.fs * (ph ? 0.5 : 0.9));
  if (still) railway_consist(ph ? 1 : 2, G.nose, G.fs).forEach(function (q, j) { p.g('matrix(' + railway_tf(G, W, q[1], q[2]).map(function (v) { return Math.round(v * 1000) / 1000; }).join(' ') + ')', function () { railway_vehicle(p, q[0], q[0] === 'c' ? C.coach : C.lco, dk, -0.5, 'a'); }); });
  mid.raw = p.out();

  // ---- in front: the viaduct's railing, the crossing's gate, the near grass, the table's edge and top, and the real-size things on it
  p = railway_pen(uid + 'n'); ln = ''; for (x = v0 + 14 * S; x < v1; x += 9 * S) ln += seg(x, dkY + 1 * S, x, dkY - 5 * S); p.s(ln, C.st[3], 1.1 * S).s(seg(v0 + 8 * S, dkY - 5.4 * S, v1, dkY - 5.4 * S), C.st[0], 2 * S);
  var gy = G.tableY; if (dk) { p.f(railway_r(-40, G.rail + 8 * S, W + 80, 40 * S), {v: [G.rail + 8 * S, G.rail + 48 * S, [[0, '#120D30', 0], [1, '#120D30', 0.2]]]}); }
  var gr = 'M-40 ' + n1(gy + 4), tf = 5 * S; for (x = -40; x < W + 40; x += tf * 2) { y = ty(x) + 17 * S; gr += 'L' + PT(x, y + R(0, 2) * S) + 'L' + PT(x + tf, y - R(3, 8) * S); } p.f(gr + 'V' + n1(gy + 4) + 'Z', {v: [G.rail + 6 * S, gy, [[0, T[1]], [1, T[2]]]]});
  if (cr) p.f(railway_pg([[cr - 32 * S, ty(cr) + 10 * S], [cr + 27 * S, ty(cr) + 10 * S], [cr + 35 * S, gy + 2], [cr - 39 * S, gy + 2]]), C.bal);
  [0, 1, 2].forEach(function (c) { var d = ''; for (i = 0; i < (ph ? 5 : 12); i++) { x = R(0, W); if (cr && Math.abs(x - cr) < 48 * S) continue; d += railway_c(x, gy - R(3, 10) * S, R(1.8, 3) * S); } p.f(d, C.fl[c]); });
  (ph ? [[8, 26], [386, 24]] : [[14, 40], [180, 26], [430, 24], [700, 28], [980, 34], [1016, 24]]).forEach(function (q) { x = ph ? q[0] * S : q[0] / 1280 * W; a = q[1] * S; p.f(railway_c(x - a * 0.5, gy, a * 0.42) + railway_c(x + a * 0.5, gy, a * 0.42) + railway_c(x, gy - a * 0.22, a * 0.5), T[3]).f(railway_c(x + a * 0.44, gy - a * 0.06, a * 0.3) + railway_c(x + a * 0.1, gy - a * 0.34, a * 0.34), T[2]).f(railway_c(x + a * 0.2, gy - a * 0.46, a * 0.14), T[0]); });
  // the crossing: posts, lamps, white boards; the gates' arms are drawn by the engine when it runs
  if (cr) { [[cr - 56 * S, 1], [cr + 52 * S, -1]].forEach(function (q) { x = q[0]; y = gy - 2 * S; p.f(railway_e(x, y, 9 * S, 2.6 * S), C.shadow).f(railway_rr(x - 5 * S, y - 40 * S, 10 * S, 40 * S, 3 * S), C.quoin).f(railway_r(x - 5 * S, y - 32 * S, 10 * S, 6 * S) + railway_r(x - 5 * S, y - 18 * S, 10 * S, 6 * S), C.red).f(railway_rr(x - 9 * S, y - 58 * S, 18 * S, 14 * S, 4 * S), C.ctlDk).f(railway_c(x - 4 * S, y - 51 * S, 2.8 * S) + railway_c(x + 4 * S, y - 51 * S, 2.8 * S), dk ? '#6A2030' : '#8E2A30'); }); if (still) p.g('translate(' + PT(cr - 56 * S, gy - 34 * S) + ') scale(' + S * 1.12 + ')', function () { p.parts(railway_gate(C)); }); }
  // the layout's board, its shadow on the table, the planks
  p.f(railway_r(-40, gy, W + 80, 13 * S), {v: [gy, gy + 13 * S, [[0, C.wd[0]], [0.3, C.wd[1]], [1, C.wd[2]]]]}).f(railway_r(-40, gy, W + 80, 2.2 * S), mix(C.wd[0], '#FFFFFF', dk ? 0.12 : 0.4));
  p.f(railway_r(-40, gy + 13 * S, W + 80, H), {v: [gy + 13 * S, H, [[0, C.wd[3]], [0.22, C.wd[2]], [0.6, C.wd[1]], [1, C.wd[1]]]]}); ln = ''; k = (H - gy - 13 * S) / 3; for (i = 1; i < 3; i++) ln += seg(-40, gy + 13 * S + k * i, W + 40, gy + 13 * S + k * i); for (i = 0; i < (ph ? 8 : 22); i++) { x = R(-20, W); y = gy + 13 * S + R(0.2, 1) * (H - gy - 13 * S); ln += 'M' + PT(x, y) + 'q' + PT(R(20, 50) * S, R(-3, 3) * S) + ' ' + PT(R(60, 120) * S, 0); } p.s(ln, C.wd[2], 1.4 * S, 0.8);
  // the control box: a dial, two bulbs, a knob and the red lever; its cable runs back under the board
  var cb = G.box; p.g('translate(' + PT(cb[0], cb[1]) + ') scale(' + n1(cb[2] * 100) / 100 + ')', function () {
    p.f(railway_e(84, 82, 96, 9), C.shadow).s('M160 60Q196 60 204 34', C.ctlDk, 5).f('M4 84V22Q4 12 14 10L22 2Q24 0 28 0H140Q144 0 146 2L154 10Q164 12 164 22V84Z', C.ctlDk).f('M10 20L24 2H144L158 20Z', C.ctlHi).f(railway_rr(4, 18, 160, 70, 9), {v: [18, 86, [[0, C.ctlHi], [0.12, C.ctl], [1, C.ctlDk]]]});
    p.f(railway_c(40, 52, 25), C.brassDk).f(railway_c(40, 52, 23), C.brass).f(railway_c(40, 52, 19.5), C.face).s('M26 58A15.5 15.5 0 0 1 32 39.4', C.grn, 4).s('M34 38A15.5 15.5 0 0 1 50 40', C.lamp, 4).s('M52 42A15.5 15.5 0 0 1 54.6 57', C.red, 4); if (still) p.s('M40 52L30 43', '#2B2F3C', 2.4); p.f(railway_c(40, 52, 3), '#2B2F3C');
    p.f(railway_rr(82, 28, 30, 50, 8), C.ctlDk).f(railway_rr(94, 32, 6, 42, 3), '#0E1220'); [[134, 36], [134, 60]].forEach(function (q, j) { p.f(railway_c(q[0], q[1], 9.5), C.brassDk).f(railway_c(q[0], q[1], 7), j ? (dk ? '#1C6A48' : '#2B8A56') : (still ? '#FF6A58' : '#8E2A30')).f(railway_c(q[0] - 2.4, q[1] - 2.6, 1.8), '#FFFFFF', 0.8); });
    if (still) p.g('translate(97 56) rotate(-24)', function () { p.parts(railway_lever(C)); }); });
  // paint tins and a jar of brushes
  var pt = G.paint; p.g('translate(' + PT(pt[0], pt[1]) + ') scale(' + n1(pt[2] * 100) / 100 + ')', function () {
    p.f(railway_e(24, 1, 96, 8), C.shadow); var br = function (x, y, a, c, t) { p.g('translate(' + x + ' ' + y + ') rotate(' + a + ')', function () { p.f(railway_r(-2, -58, 4, 60), t).f(railway_r(-2.8, -70, 5.6, 14), C.st[0]).f('M-3 -69Q-5 -80 0 -90Q5 -80 3 -69Z', c); }); };
    br(-44, -28, -13, C.red, C.wd[0]); br(-36, -28, 3, C.lake[1], C.box[1]); br(-28, -28, 17, C.lamp, C.box[3]);
    p.f(railway_rr(-56, -44, 40, 45, 6), dk ? 'rgba(150,160,220,0.5)' : 'rgba(214,238,244,0.82)').f(railway_rr(-54, -22, 36, 21, 5), C.lake[1], 0.75).f(railway_rr(-51, -40, 5, 34, 2.5), '#FFFFFF', dk ? 0.35 : 0.8);
    [[8, 0], [52, 1], [96, 3]].forEach(function (q, j) { var c = C.box[q[1]], X = q[0]; p.f(railway_r(X - 18, -30, 36, 30) + railway_e(X, 0, 18, 4), C.st[1]).f(railway_r(X - 18, -23, 36, 17), c).f(railway_r(X + 8, -30, 6, 30), '#2A1E50', 0.12).f(railway_e(X, -30, 18, 5), C.railHi).f(railway_e(X, -30, 15, 3.8), c).f(railway_e(X - 4, -31, 5, 1.2), '#FFFFFF', 0.6); }); });
  // the mug of cocoa, as tall as the engine
  var mg = G.mug; p.g('translate(' + PT(mg[0], mg[1]) + ') scale(' + n1(mg[2] * 100) / 100 + ')', function () {
    p.f(railway_e(-6, 2, 74, 10), C.shadow).s('M-48 -106C-88 -110 -88 -44 -46 -46', C.mugSh, 15).s('M-48 -107C-86 -110 -86 -46 -46 -47', C.mug, 10);
    p.f('M-52 -132V-22Q-52 4 -26 4H28Q54 4 54 -22V-132Z', {h: [-52, 54, [[0, C.mug], [0.62, C.mug], [1, C.mugSh]]]}).f('M-52 -48H54V-34H-52Z', C.mugBand).f('M-52 -30H54V-26H-52Z', C.red);
    // a little engine painted on it
    p.f(railway_r(-28, -94, 17, 26) + railway_r(-13, -86, 38, 18) + railway_rr(-32, -98, 25, 5, 2) + railway_r(12, -98, 7, 14) + railway_r(9, -101, 13, 4) + railway_r(-4, -91, 9, 6), C.red).f(railway_c(-19, -65, 6.5) + railway_c(-3, -65, 6.5) + railway_c(13, -65, 6.5), C.ctl).f(railway_r(-24, -90, 9, 9), C.mug).f(railway_c(24, -104, 4) + railway_c(32, -110, 5.4), C.mugSh);
    p.f(railway_e(1, -132, 53, 12), C.mugSh).f(railway_e(1, -132, 48, 9.6), C.cocoa).f('M-34 -134Q-20 -142 0 -139Q24 -143 38 -133Q24 -126 2 -128Q-22 -125 -34 -134Z', C.cream).f(railway_rr(-20, -146, 17, 13, 4) + railway_rr(4, -144, 16, 12, 4), '#FFFFFF').f(railway_rr(-20, -138, 17, 5, 2.4) + railway_rr(4, -136, 16, 4, 2), '#F2C4CE'); });
  near.raw = p.out();

  if (ANIM) {
    ANIM.W = W; ANIM.G = G; ANIM.ph = ph; ANIM.S = S; ANIM.ls = ls; ANIM.dk = dk; ANIM.sgs = sgs; ANIM.lamps = lampAt; ANIM.win = [wx, wy, wr, u]; ANIM.boat = [bx, bY, bz]; ANIM.lake = lk; ANIM.tunnel = [v0 - 20 * S, 27 * ls * 0.62]; ANIM.houses = hs.map(function (h) { return [X(h[0]), h[1] * S, h[2] * S, h[3] * S, h[4] * S, h[5] * S]; });
    ANIM.sta = [st[0], dkY - 14 * S, sg]; ANIM.gateY = gy - 34 * S; ANIM.wheel = [fx, fy, fs]; ANIM.mug = [mg[0], mg[1] - 146 * mg[2], mg[2]]; ANIM.box = cb;
  }
  return {sky: 'linear-gradient(180deg,' + C.wallHi + ' 0%,' + C.wall + ' 40%,' + C.wall + ' 100%)', far: far, mid: mid, near: near};
};
