// -- batch railway
// ---------- drawing helpers: a "pen" collects finished SVG (fills, strokes, gradients, reused shapes) for a layer's raw part ----------
// the same path with relative numbers (much shorter); paths with arcs or relative parts stay as they are
function railway_rel(d) {
  if (/[^MLHVCQZ\d\s.-]/.test(d)) return d;
  var o = '', l = '', x = 0, y = 0, a = 0, b = 0, F = function (v) { v = Math.round(v * 100) / 100; return (v < 0 ? '-' : ' ') + String(Math.abs(v)).replace(/^0\./, '.'); };
  d.replace(/([MLHVCQZ])([^MLHVCQZ]*)/g, function (_, c, t) { var v = (t.match(/-?[\d.]+/g) || []).map(Number), n = {M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, Z: 0}[c], i, j, s, k;
    if (!n) { o += 'z'; l = 'z'; x = a; y = b; return; }
    for (i = 0; i < v.length; i += n) { k = c === 'M' ? (i ? 'l' : 'm') : c.toLowerCase(); s = ''; for (j = 0; j < n; j++) s += F(v[i + j] - (c === 'V' || (c !== 'H' && j % 2) ? y : x));
      if (k === l) o += s; else o += k + s.replace(/^ /, ''); l = k === 'm' ? 'l' : k; if (c === 'H') x = v[i]; else if (c === 'V') y = v[i]; else { x = v[i + n - 2]; y = v[i + n - 1]; } if (k === 'm') { a = x; b = y; } } return ''; });
  return o;
}
function railway_pen(uid) {
  var o = '', defs = '', n = 0, top = '<g fill="none" stroke-linecap="round" stroke-linejoin="round">', memo = {};
  var st = function (s) { return s.map(function (q) { return '<stop offset="' + q[0] + '" stop-color="' + q[1] + '"' + (q[2] == null ? '' : ' stop-opacity="' + q[2] + '"') + '/>'; }).join(''); };
  var sq = function (d) { return railway_rel(d).replace(/\s*([A-Za-z,])\s*/g, '$1').replace(/ -/g, '-').replace(/(^|[^0-9.])0\./g, '$1.'); };
  var P = {
    // a gradient spec ({v: [y0, y1, stops]}, {h: [x0, x1, stops]}, {r: [cx, cy, r, stops]}) or a color, as a fill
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

// ---------- the colors: fresh greens and a pale blue attic, white stone, a deep green engine, red as the second voice ----------
var railway_C = {
  L: {wall: '#BFE0F2', wall2: '#BADDF1', wallLn: '#A3CDE5', slope: '#D6EAF6', slope2: '#C6E0F0', slopeLn: '#A3CBE2', beam: '#EAF4FA', beamHi: '#FFFFFF', beamDk: '#C2DCEB',
    frame: '#FFFFFF', frameSh: '#9FC0D6', sky: ['#5DB8EE', '#A6DBF6', '#E2F4FC'], sun: '#FFF3B0', cloud: '#FFFFFF', far: ['#A5DBA0', '#7CC47E'],
    rk: ['#C9D9EC', '#A3BBD9', '#7C99C1', '#5F7EAA', '#4A6791'], snow: '#FFFFFF', snowSh: '#D3E4F6', turf: ['#A2DC7C', '#7FCB68', '#5DB25B', '#449A56', '#2E7D4C'], path: '#F4E6BC', pathDk: '#DCC78F',
    lake: ['#8FDCF0', '#45B4DE', '#2389C2'], lakeHi: '#F2FCFF', st: ['#FFFFFF', '#E4EBF4', '#BECCDE', '#8398B6'], dark: '#26344F',
    tree: ['#8FD67E', '#3FA466', '#267F57', '#1B6349'], ball: ['#BDE784', '#7FC75D', '#549F4C'], trunk: '#8A6A58',
    hw: ['#FFFFFF', '#FFE59A', '#F8BFB0', '#BDE4D2', '#EAF2FB', '#BCD6F4'], hr: ['#DB5A4A', '#3E78BC', '#C24A40', '#2F8C92', '#5C93CE', '#7467B4'], tim: '#8A6A62', win: '#6FA3CF', winHi: '#C3E3F4', door: '#B5483C', chim: '#C8604C',
    brick: '#E27460', brickHi: '#F08E78', brickDk: '#C2543F', quoin: '#FFFFFF', slate: '#3F78B4', slateHi: '#5F9AD2', slateDk: '#2C5A92', brass: '#FFC93F', brassDk: '#D9962A', face: '#FFFDF2', plat: '#EDF1F6', platDk: '#B3C1D3', edge: '#FFFFFF',
    bal: '#C3CDDA', balDk: '#A9B6C6', slp: '#8F7F84', slpHi: '#B3A5A6', rail: '#8090A8', railHi: '#F1F6FB', wd: ['#EBC68F', '#E3B97F', '#D8AA6E', '#B08048'], shadow: 'rgba(28,52,92,0.24)', cast: '#1C345C',
    ctl: '#3B4F78', ctlHi: '#5E76A6', ctlDk: '#26365A', red: '#E5473D', redDk: '#B02F30', grn: '#38C878', lamp: ['#8DBBE8', '#3F7FC4', '#2B5C9C', '#1F4578'], lampIn: '#EAF2FA', cat: '#6A7188', catDk: '#464C63', catHi: '#A3ABC2', fl: ['#FFFFFF', '#FFD34E', '#F58BA0'],
    lco: {g: ['#9DEBC5', '#2FA977', '#16825C', '#0D6147', '#084636'], k: ['#8C9BB8', '#52617D', '#334059', '#263147'], b: ['#FFF3B8', '#FFCB45', '#CF9229', '#94621A'], cu: ['#FFDCC0', '#E58E5C', '#A9532F'], r: ['#FA7B68', '#E0443A', '#A52A2E'], st: ['#FFFFFF', '#CFDAE6', '#8697AF'], ln: '#FFE07E', in: '#4B3A3E', glass: '#BFE6F6', coal: '#2C374B', coalHi: '#5A6880'},
    coach: {top: ['#FFFFFF', '#F1F5FA', '#CBD7E5'], bot: ['#F56E5E', '#DB4238', '#A52C30'], roof: ['#B4BED2', '#74819E', '#4C5873'], ln: '#FFD65A', win: '#78B4DC', winHi: '#D8F0FB', fr: '#8E2E34', k: '#29344A'},
    lco2: {g: ['#FFB3A0', '#F0604E', '#DB4A42', '#B23A40', '#8A3440'], k: ['#A3B0CA', '#6F7E9C', '#526180', '#465472'], coal: '#465472', coalHi: '#7C8AA8'}, coach2: {k: '#5A6988', top: ['#FFFFFF', '#F1F5FA', '#CBD7E5'], bot: ['#7FB6EA', '#3676C4', '#24569A'], roof: ['#9DBCE2', '#5480BC', '#3A619A']}},
  D: {wall: '#122045', wall2: '#101D3F', wallLn: '#0B1631', slope: '#101C3E', slope2: '#0D1835', slopeLn: '#091229', beam: '#31457C', beamHi: '#4A62A2', beamDk: '#0F1A3A',
    frame: '#8DA5DA', frameSh: '#3A5290', sky: ['#0A1434', '#1C3270', '#3A559C'], sun: '#FFF3CF', cloud: '#35508F', far: ['#1D4A54', '#173B48'],
    rk: ['#5C75AC', '#435A90', '#314577', '#253662', '#1B2A4E'], snow: '#C2D0EF', snowSh: '#869CD0', turf: ['#2B6C56', '#1D5446', '#16443D', '#113634', '#0D2B2B'], path: '#6E7B90', pathDk: '#495873',
    lake: ['#336DB0', '#1F4A8C', '#14346C'], lakeHi: '#BFDCFF', st: ['#8FA2CE', '#6C80B2', '#4C6094', '#334574'], dark: '#0A1128',
    tree: ['#4A9C78', '#226B58', '#17524B', '#113F40'], ball: ['#5B9C64', '#3B7A54', '#265B48'], trunk: '#3A3F5C',
    hw: ['#9AA9D2', '#A89F9C', '#A0809A', '#6F93A8', '#8E9FCC', '#6F86BE'], hr: ['#8C3A4C', '#2C4C8A', '#7A3246', '#1F5A6E', '#3D5C9C', '#483F80'], tim: '#2A2A48', win: '#FFD67C', winHi: '#FFF1BF', door: '#6A2C40', chim: '#6E3A4C',
    brick: '#9A4A54', brickHi: '#B65E60', brickDk: '#70344A', quoin: '#C3CCE8', slate: '#26477E', slateHi: '#385F9E', slateDk: '#1A3462', brass: '#FFC548', brassDk: '#B07A24', face: '#FFF3C4', plat: '#7F8FBC', platDk: '#4C5C8C', edge: '#B9C7EA',
    bal: '#4C5A80', balDk: '#38456A', slp: '#2A2A44', slpHi: '#45425E', rail: '#6E7FA6', railHi: '#D3DEF6', wd: ['#7A5F68', '#584858', '#42384F', '#2C2840'], shadow: 'rgba(4,8,28,0.42)', cast: '#050A20',
    ctl: '#26365E', ctlHi: '#40548A', ctlDk: '#152040', red: '#E24B44', redDk: '#8E2A38', grn: '#45E08A', lamp: ['#7FA6E0', '#3B6CB4', '#264C8A', '#1A3566'], lampIn: '#FFF6D8', cat: '#4D5A8E', catDk: '#28325C', catHi: '#9FB0DE', fl: ['#A9B8E0', '#C9A448', '#B0607C'],
    lco: {g: ['#7FDCB6', '#1F8264', '#13634B', '#0D493C', '#08302D'], k: ['#7486B4', '#36446A', '#1E2947', '#121A33'], b: ['#FFF0B0', '#F2B840', '#AE7822', '#6E4A1C'], cu: ['#FFCFA0', '#C87448', '#7A3A2C'], r: ['#EC6C60', '#BE363A', '#7E2236'], st: ['#E8F0FF', '#9CABCE', '#5C6C94'], ln: '#FFD76E', in: '#FF9F40', glass: '#FFDC90', coal: '#0F1730', coalHi: '#3E4C76'},
    coach: {top: ['#D3DCF2', '#A9B6DA', '#7C8BB8'], bot: ['#C44A4C', '#962E3E', '#661F34'], roof: ['#6A7EB0', '#3C4C7C', '#26345C'], ln: '#F0BE5A', win: '#FFD67C', winHi: '#FFF3C6', fr: '#4A2034', k: '#1E2947'},
    lco2: {g: ['#FFAE96', '#CE4C48', '#9C333C', '#6E2236', '#48182C']}, coach2: {top: ['#D3DCF2', '#A9B6DA', '#7C8BB8'], bot: ['#4C80C4', '#2C5698', '#1D3E74'], roof: ['#5B7DB8', '#345488', '#223C68']}}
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
function railway_loco(P, dk, lite) {
  var g = P.g, k = P.k, b = P.b, r = P.r, st = P.st, K = railway_LK, L = [], F = function (d, f, o) { L.push({d: d, f: f, o: o}); }, S = function (d, s, w, o) { L.push({d: d, s: s, w: w, o: o}); };
  var boil = {v: [-162, -86, [[0, g[2]], [0.13, g[0]], [0.24, g[1]], [0.55, g[2]], [0.86, g[3]], [1, g[4]]]]};
  // the frame behind the wheels, the steps, the ashpan
  F(railway_r(16, -66, 372, 26), k[3]); F(railway_r(52, -70, 246, 52), k[3]);
  // boiler, firebox, smokebox and its round door
  F(railway_r(140, -161, 194, 74), boil);
  F(railway_rr(84, -166, 74, 90, 9), {v: [-166, -78, [[0, g[2]], [0.12, g[0]], [0.22, g[1]], [0.6, g[2]], [1, g[4]]]]});
  F('M330 -163H380Q386 -163 386 -157V-92Q386 -86 380 -86H330Z', {v: [-163, -86, [[0, k[1]], [0.14, k[0]], [0.28, k[1]], [0.62, k[2]], [1, k[3]]]]});
  F('M385 -156Q402 -150 403 -124Q402 -98 385 -92Z', {h: [385, 403, [[0, k[1]], [0.6, k[0]], [1, k[1]]]]}); if (!lite) { S('M386 -141L397 -139M386 -107L397 -109', k[3], 2.6); } if (!lite) { F(railway_c(402, -124, 4), b[1]); }
  F(railway_pg([[332, -90], [384, -90], [378, -74], [338, -74]]), k[2]);
  // bands, their gold lining, the shine and the handrail
  [160, 206, 268, 324].forEach(function (x) { F(railway_r(x, -161, 5, 74), g[4]); S('M' + (x - 1.5) + ' -160V-88M' + (x + 6.5) + ' -160V-88', P.ln, 1.1, 0.9); });
  F(railway_rr(112, -154.5, 40, 5, 2.5) + railway_rr(168, -154.5, 34, 5, 2.5) + railway_rr(214, -154.5, 50, 5, 2.5) + railway_rr(276, -154.5, 44, 5, 2.5), '#FFFFFF', dk ? 0.45 : 0.6);
  S('M94 -137H378', st[2], 3); S('M94 -138H378', st[0], 1.2); if (!lite) { F([110, 186, 246, 300, 356].map(function (x) { return railway_c(x, -137, 2.8); }).join(''), st[1]); }
  // the dome, the safety valves, the whistle, the clack box and its pipe
  F('M212 -158Q221 -161 221 -171V-176Q223 -189 240 -189Q257 -189 259 -176V-171Q259 -161 268 -158Z', {h: [212, 268, [[0, b[2]], [0.3, b[1]], [0.42, b[0]], [0.56, b[1]], [1, b[3]]]]}); S('M221 -170H259', b[3], 1.4, 0.6); F(railway_e(233, -180, 4, 5), '#FFFFFF', 0.85);
  F(railway_rr(170, -172, 24, 13, 3), b[2]); F(railway_r(174, -182, 6, 11) + railway_r(184, -182, 6, 11), b[1]); if (!lite) { F(railway_c(177, -183, 3.6) + railway_c(187, -183, 3.6), b[0]); }
  if (!lite) { F(railway_r(112, -178, 4, 14) + railway_rr(108, -182, 12, 5, 2), b[1]); }
  if (!lite) { S('M290 -124H298V-86', P.cu[1], 4); } S('M289 -125H299', P.cu[0], 1.4);
  // the funnel: black, with a copper cap
  F('M334 -161Q343 -164 344 -174L341 -201H375L372 -174Q373 -164 382 -161Z', {h: [336, 380, [[0, k[2]], [0.3, k[1]], [0.42, k[0]], [0.56, k[1]], [1, k[3]]]]});
  F('M337 -198Q335 -210 340 -211H376Q381 -210 379 -198Z', {h: [336, 380, [[0, P.cu[2]], [0.3, P.cu[1]], [0.42, P.cu[0]], [0.56, P.cu[1]], [1, P.cu[2]]]]}); if (!lite) { F(railway_e(358, -211, 18, 2.6), k[3]); }
  // footplate, splashers with brass beading, the swept front and the buffer beam
  F('M-8 -87H318C338 -87 344 -70 364 -70H406V-62H362C338 -62 334 -78 316 -78H-8Z', g[3]); S('M-8 -86H318C338 -86 344 -69 364 -69H406', g[0], 1.6, 0.85); S('M-6 -79.5H316C334 -79.5 340 -63.5 362 -63.5H404', P.ln, 1.2, 0.9);
  K.drv.forEach(function (x) { F('M' + (x - 41) + ' -86A47 47 0 0 1 ' + (x + 41) + ' -86Z', g[2]); S('M' + (x - 40) + ' -87A46 46 0 0 1 ' + (x + 40) + ' -87', b[1], 3); });
  F(railway_r(400, -78, 9, 32), r[1]); if (!lite) { F(railway_r(400, -78, 3, 32), r[0]); F(railway_r(409, -66, 9, 7), k[2]); } F(railway_rr(417, -72, 5, 19, 2), st[1]);
  // the headlamp over the buffer beam
  F(railway_r(388, -84, 12, 14), k[2]); F(railway_rr(386, -100, 16, 18, 4), b[2]); if (!lite) { F(railway_rr(389, -104, 9, 5, 2), b[1]); } F(railway_e(402, -91, 3.4, 7), dk ? '#FFF6D0' : '#FFFDF0');
  // the cab: the back wall and firelight inside, the driver in a cap, the side sheet with its window, the roof
  F('M6 -190H86V-84H6Z', {v: [-190, -84, [[0, dk ? '#5A2E2C' : P.in], [1, dk ? P.in : '#6E4A38']]]});
  F('M44 -140V-147Q45 -153 54 -153Q63 -153 64 -147V-140Z', dk ? '#2A3E74' : '#3E6CB0'); F(railway_c(54.6, -160, 7), dk ? '#B4805F' : '#D9A07A'); F('M47 -161Q47 -169 54.6 -169Q62 -169 62.4 -162.6L68 -161H47Z', dk ? '#1C2B54' : '#27406F');
  F('M4 -87V-128Q4 -136 12 -136Q22 -137 22 -148V-190H90V-87ZM36 -176Q33 -176 33 -173V-143Q33 -140 36 -140H72Q75 -140 75 -143V-173Q75 -176 72 -176Z', {v: [-190, -84, [[0, g[1]], [0.5, g[2]], [1, g[3]]]]});
  S('M36 -176Q33 -176 33 -173V-143Q33 -140 36 -140H72Q75 -140 75 -143V-173Q75 -176 72 -176Z', b[1], 2.4); S(railway_rr(14, -127, 68, 34, 5), P.ln, 1.8); S(railway_num(P.no || (lite ? '7' : '24'), lite ? 41 : 34, -121, 21), b[0], 4.2); if (!lite) { S('M10 -90V-126', st[1], 2.6); } S('M88 -90V-186', g[4], 1.6);
  F('M-14 -188Q42 -214 104 -188V-182H-14Z', {v: [-206, -182, [[0, k[0]], [0.3, k[1]], [1, k[3]]]]}); S('M-6 -190Q42 -209 92 -191', k[0], 2, 0.8);
  // cab steps, the cylinder and its slide bars
  S('M10 -80V-26M34 -80V-26M8 -50H36M6 -27H38', k[1], 3.4);
  if (!lite) { F(railway_r(272, -64, 44, 4) + railway_r(272, -44, 44, 4), st[1]); }
  F(railway_rr(306, -76, 56, 13, 3), k[1]); F(railway_rr(308, -66, 58, 30, 6), {v: [-66, -36, [[0, g[1]], [0.25, g[0]], [0.4, g[1]], [1, g[4]]]]}); S('M318 -65V-37M356 -65V-37', P.ln, 1.6); if (!lite) { F(railway_r(303, -64, 6, 26) + railway_r(365, -64, 6, 26), st[2]); }
  if (!lite) { S('M338 -36V-27', k[1], 3); }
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
  F(railway_r(-16, -60, 190, 7), k[3]); F(railway_r(8, -72, 146, 50), k[3]);
  F('M4 -80V-142Q3 -150 -4 -153H158Q152 -150 152 -142V-80Z', {v: [-153, -80, [[0, g[1]], [0.1, g[0]], [0.2, g[1]], [0.55, g[2]], [1, g[3]]]]}); S('M-2 -152H156', g[0], 2);
  S(railway_rr(14, -139, 128, 50, 7), P.ln, 2); S(railway_rr(19, -134, 118, 40, 5), P.ln, 0.9, 0.7);
  // an emblem of our own: a little fir tree on a gold roundel
  F(railway_c(78, -114, 15), b[1]); F(railway_c(78, -114, 12.4), g[4]); F('M78 -125L85 -115H81L87 -107H79.5V-103H76.5V-107H69L75 -115H71Z', b[0]);
  F(railway_r(-4, -82, 164, 9), g[3]); S('M-3 -81H159', g[0], 1.4, 0.8); S('M-2 -74H158', P.ln, 1.1, 0.8);
  return L;
}
function railway_tenderFront(P) { var k = P.k, st = P.st, L = []; [30, 80, 130].forEach(function (x) { L.push({d: railway_pg([[x - 16, -68], [x + 16, -68], [x + 9, -28], [x - 9, -28]]), f: k[2]}, {d: railway_rr(x - 8, -32, 16, 15, 3), f: k[1]}, {d: railway_c(x, -24.5, 3.4), f: st[1]}, {d: 'M' + (x - 19) + ' -52Q' + x + ' -40 ' + (x + 19) + ' -52M' + (x - 14) + ' -52Q' + x + ' -45 ' + (x + 14) + ' -52', s: k[0], w: 2.6}); });
  L.push({d: 'M2 -70V-30M-2 -31H10', s: k[1], w: 3.4}); return L; }
function railway_coach(P, dk, seed, x0) {
  var C2 = {lampS: dk ? '#8A5A44' : '#C98A3C'};
  var L = [], F = function (d, f, o) { L.push({d: d, f: f, o: o}); }, S = function (d, s, w, o) { L.push({d: d, s: s, w: w, o: o}); }, W = railway_LK.cl, i, x, k = P.k;
  F(railway_rr(-10, -142, 18, 84, 4), k); S('M-6 -138V-62M-1 -138V-62', '#5A6180', 1.6); F(railway_r(-14, -58, W + 34, 7), k); F(railway_rr(W + 4, -65, 5, 17, 2), '#98A4B8');
  F(railway_r(8, -64, W - 16, 12), k); F(railway_rr(118, -56, 40, 20, 3) + railway_rr(168, -56, 50, 16, 3), k); S('M96 -52L130 -36H206L238 -52', k, 3);
  F(railway_rr(2, -152, W - 4, 92, 6), {v: [-152, -60, [[0, P.top[1]], [0.14, P.top[0]], [0.47, P.top[1]], [0.5, P.bot[2]], [0.53, P.bot[1]], [0.62, P.bot[0]], [0.76, P.bot[1]], [1, P.bot[2]]]]});
  S('M4 -105H' + (W - 4) + 'M4 -67H' + (W - 4), P.ln, 2);
  // two doors, then six windows with a lamp or a passenger in each
  [26, W - 26].forEach(function (d) { S('M' + (d - 13) + ' -148V-63M' + (d + 13) + ' -148V-63', P.bot[2], 1.5, 0.7); F(railway_rr(d - 8.5, -143, 17, 32, 4), P.fr); F(railway_rr(d - 6.5, -141, 13, 28, 3), P.win); F(railway_c(d + 9, -98, 2.2), P.ln); });
  var w = 33, gp = (W - 104 - 6 * w) / 5; for (i = 0; i < 6; i++) { x = 52 + i * (w + gp); if (x + w < (x0 || 0)) continue; F(railway_rr(x - 2.5, -145.5, w + 5, 37, 6), P.fr); F(railway_rr(x, -143, w, 32, 4), dk ? {v: [-143, -111, [[0, P.winHi], [1, P.win]]]} : P.win);
    var q = (i + seed) % 3; if (q === 0) { F('M' + PT(x + 9, -111) + 'V-122Q' + PT(x + 9, -128) + ' ' + PT(x + 16, -128) + 'T' + PT(x + 23, -122) + 'V-111Z' + railway_c(x + 16, -132, 5.6), dk ? '#8A5A44' : '#3F618C'); }
    else if (q === 1) { F(railway_pg([[x + 10, -120], [x + 13, -129], [x + 20, -129], [x + 23, -120]]), dk ? '#FFFFFF' : '#FFD27A'); F(railway_r(x + 15.4, -120, 2.4, 9), C2.lampS); }
    if (!dk) F(railway_pg([[x + 3, -143], [x + 12, -143], [x + 5, -128], [x, -126], [x, -140]]), P.winHi, 0.75); else F(railway_r(x, -143, w, 4), P.fr, 0.4); }
  // the roof with its vents
  F('M-4 -150Q-2 -168 20 -170H' + (W - 20) + 'Q' + (W + 2) + ' -168 ' + (W + 4) + ' -150Z', {v: [-171, -150, [[0, P.roof[1]], [0.2, P.roof[0]], [0.45, P.roof[1]], [1, P.roof[2]]]]}); F(railway_r(-5, -152, W + 10, 4), P.roof[2]);
  F([70, 130, 200, 260].map(function (v) { return railway_rr(v - 8, -176, 16, 8, 3); }).join(''), P.roof[1]);
  [58, W - 58].forEach(function (c) { F(railway_rr(c - 44, -54, 88, 13, 4), k); });
  return L;
}
function railway_coachFront(P) { var L = [], W = railway_LK.cl; [58, W - 58].forEach(function (c) { L.push({d: railway_pg([[c - 34, -44], [c + 34, -44], [c + 22, -30], [c - 22, -30]]), f: P.k}, {d: railway_c(c - 27, -18, 4) + railway_c(c + 27, -18, 4), f: '#98A4B8'}); }); return L; }
// one vehicle, drawn still with the pen; kind l/t/c, q: a name for its colors. ang: how far its wheels have turned
function railway_lite(L) { return L.filter(function (x) { return !(x.s && x.w < 2.5) && (x.o == null || x.o > 0.6) && x.d.length < 900; }).map(function (x) { return {d: x.d.replace(/-?\d*\.\d+/g, function (v) { return Math.round(v); }), f: x.f && x.f.h ? x.f.h[2][1][1] : x.f, s: x.s, w: x.w}; }); }
function railway_vehicle(p, kind, P, dk, ang, q, x0) {
  if (q === 'b') { var p0 = p; p = Object.assign({}, p0); p.parts = function (L) { p0.parts(railway_lite(L)); return p; }; p.def = function (k, f) { p0.def(k, f); return p; }; p.at = function (k, f) { p0.at(k, f); return p; }; }
  var K = railway_LK, steel = ['#8D98AC', '#5A6480', '#343A4C'], W = function (x, r, n, cr) { var k = 'w' + q + r; p.def(k, function () { p.parts(railway_wheel(r, n, cr, P.st || ['#FFFFFF', dk ? '#98A4C8' : '#CBD5DF', dk ? '#5C668E' : '#8995A5'], P.r || steel, n ? (dk ? '#451D34' : '#782A36') : P.k)); }).at(k, 'translate(' + x + ' ' + (-r) + ')rotate(' + n1(ang * 180 / Math.PI * (cr ? 1 : K.dr / r)) + ')'); };
  if (kind === 'l') { p.parts(railway_loco(P, dk, q === 'b')); K.bog.forEach(function (x) { W(x, K.br, 8, 0); }); K.drv.forEach(function (x) { W(x, K.dr, 14, K.cr); }); p.parts(railway_rods(P, ang)); }
  else if (kind === 't') { p.parts(railway_tender(P, dk)); [30, 80, 130].forEach(function (x) { W(x, 22, 9, 0); }); p.parts(railway_tenderFront(P)); }
  else p.def('c' + q, function () { p.parts(railway_coach(P, dk, 0, x0)); [31, 85, K.cl - 85, K.cl - 31].forEach(function (x) { W(x, 18, 0, 0); }); p.parts(railway_coachFront(P)); }).at('c' + q, '');
}

function railway_mx(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }

// ---------- where everything sits (S: the desktop's own size; ls: the size of the little world's things) ----------
function railway_geo(W, H) {
  var ph = H > W, S;
  if (ph) { S = H / 844; return {ph: ph, S: S, ls: 0.74 * S, win: [W * 0.56, 118 * S, 64 * S], slope: [W * 0.27, 134 * S], beam: [12 * S, 15 * S], peak: [W * 0.2, 418 * S, 0.76 * S], peak2: [W * 0.52, 414 * S, 0.44 * S], deck: 406 * S, via: [W * 0.3, W * 0.76, 4, 494 * S], sta: [W * 0.72, 0.47 * S],
    lake: [W * 0.55, 536 * S, W * 0.32, 52 * S], rail: 748 * S, sag: 5 * S, fs: 0.88 * S, nose: W * 0.985, sig: null, box: [W * 0.6, 792 * S, 0.62 * S], dl: null, cross: null, tableY: 776 * S, vil: [W * 0.0, 560 * S, 0.8 * S], ts: 0.215 * S, nose2: W * 0.765}; }
  S = H / 800; return {ph: ph, S: S, ls: S, win: [W * 0.555, 126 * S, 82 * S], slope: [W * 0.17, 236 * S], beam: [0, 20 * S], peak: [W * 0.225, 366 * S, 0.96 * S], peak2: [W * 0.4, 360 * S, 0.6 * S], deck: 344 * S, via: [W * 0.345, W * 0.7, 6, 462 * S], sta: [W * 0.712, 0.69 * S],
    lake: [W * 0.55, 512 * S, W * 0.19, 60 * S], rail: 716 * S, sag: 10 * S, fs: 1.38 * S, nose: W * 0.79, sig: [W * 0.822, S], box: [W * 0.845, 730 * S, 0.84 * S], dl: [W * 0.985, 300 * S, S], cross: W * 0.925, tableY: 752 * S, vil: [W * 0.0, 552 * S, S], ts: 0.3 * S, nose2: W * 0.698};
}
// the near track's curve: how far down the rail is at x, and how steep
function railway_ty(G, W, x) { var u = (x / W - 0.56) * 2; return G.rail - G.sag * u * u; }
function railway_ts(G, W, x) { return -G.sag * 2 * (x / W - 0.56) * 2 * 2 / W; }
// the transform of a near vehicle whose rear is at x: upright, but leaning along the curve the way a turned vehicle does in perspective
function railway_tf(G, W, x, len) { var c = x + len * G.fs / 2, k = railway_ts(G, W, c), y = railway_ty(G, W, c) - k * len * G.fs / 2; return [G.fs, k * G.fs, 0, G.fs, x, y]; }
// the train's vehicles behind its nose at x: [kind, where its rear is, its length]
function railway_consist(n, x, s) { var K = railway_LK, o = [['l', x - K.len * s, K.len]], q = x - (K.len + 6) * s; q -= (K.tl - 6) * s; o.push(['t', q, K.tl - 6]); for (var i = 0; i < n; i++) { q -= (K.cl + 14) * s; o.push(['c', q, K.cl]); } return o; }

// ---------- the little world's things ----------
// a fir, 100 tall; t: its three greens
function railway_fir(p, C, t, frost) { var i, k, a = '', sh = '', fr = '';
  p.f(railway_r(-3, -20, 6, 20), C.trunk);
  for (i = 0; i < 5; i++) { var yb = -15 - i * 16.4, hw = 25 - i * 4.5, yt = Math.max(-100, yb - 32), q = [[0, yt]], m = 7; for (k = 0; k <= m; k++) q.push([hw - 2 * hw * k / m, yb + (k % 2 ? -3.6 : 1.4) - Math.abs(k - m / 2) * 0.7]); a += railway_pg(q);
    sh += railway_pg([[0, yt]].concat(q.slice(5))); fr += railway_pg([[1, yt + 5], [hw * 0.82, yb - 5], [hw * 0.5, yb - 8.5], [hw * 0.3, yb - 6], [2, yb - 17]]); }
  p.f(a, t[1]).f(sh, t[2]).f(fr, frost ? t[0] : t[0], 0.85); }
function railway_puff(p, C, t) { p.f(railway_r(-3, -28, 6, 28), C.trunk).f(railway_c(-9, -34, 13) + railway_c(10, -34, 13) + railway_c(0, -46, 15), t[2]).f(railway_c(-3, -36, 11) + railway_c(11, -36, 10.5) + railway_c(3, -48, 12.5), t[1]).f(railway_c(9, -41, 5.5) + railway_c(4, -52, 6), t[0]); }
// the big mountain, peak 300 above its foot, lit from the right (the window's side)
function railway_mountain(p, C, turf) { var R = C.rk;
  p.f(railway_pg([[-262, 0], [-208, -62], [-180, -60], [-132, -142], [-106, -152], [-64, -230], [-42, -238], [-8, -297], [12, -300], [40, -262], [60, -252], [94, -186], [120, -178], [160, -106], [190, -94], [240, -20], [262, 0]]), R[2]);
  p.f(railway_pg([[12, -300], [40, -262], [60, -252], [94, -186], [120, -178], [160, -106], [190, -94], [240, -20], [262, 0], [20, 0], [-2, -44], [22, -96], [0, -148], [24, -206], [2, -252]]), R[1]);
  p.f(railway_pg([[40, -262], [60, -252], [94, -186], [120, -178], [96, -128], [112, -78], [70, -112], [62, -168], [42, -204]]) + railway_pg([[160, -106], [190, -94], [240, -20], [186, 0], [150, -40], [166, -72]]) + railway_pg([[2, -252], [24, -206], [10, -176], [30, -132], [22, -96], [0, -148], [8, -190]]) + railway_pg([[40, -70], [78, -40], [70, 0], [20, 0], [-2, -44], [22, -96]]), R[0]);
  p.f(railway_pg([[-64, -230], [-42, -238], [-8, -297], [2, -252], [-20, -214], [-14, -176], [-40, -150], [-34, -190]]) + railway_pg([[-132, -142], [-106, -152], [-86, -188], [-74, -132], [-92, -92], [-80, -48], [-118, -80], [-112, -116]]) + railway_pg([[-208, -62], [-180, -60], [-158, -98], [-144, -44], [-168, 0], [-262, 0]]), R[3]);
  p.f(railway_pg([[-14, -176], [0, -148], [-14, -110], [-44, -84], [-30, -130]]) + railway_pg([[-92, -92], [-70, -60], [-48, 0], [-96, 0], [-80, -48]]) + railway_pg([[120, -178], [160, -106], [166, -72], [136, -96], [112, -78], [96, -128]]), R[3], 0.75);
  p.f(railway_pg([[-8, -297], [12, -300], [40, -262], [60, -252], [90, -194], [80, -200], [72, -180], [58, -206], [46, -188], [36, -220], [24, -190], [12, -222], [2, -206], [-10, -180], [-22, -208], [-36, -184], [-48, -206], [-66, -188], [-82, -196], [-64, -230], [-42, -238]]), C.snowSh);
  p.f(railway_pg([[12, -300], [40, -262], [60, -252], [90, -194], [80, -200], [72, -180], [58, -206], [46, -188], [36, -220], [24, -190], [12, -222], [2, -252]]), C.snow);
  if (turf) p.f(railway_sm([[-270, 6], [-214, -30], [-176, -22], [-120, -46], [-74, -18], [-20, -34], [30, -12], [90, -36], [150, -16], [214, -28], [270, 6]]) + 'Z', C.turf[3]).f(railway_sm([[-120, 6], [-60, -12], [10, -4], [80, -20], [160, -4], [230, -14], [272, 6]]) + 'Z', C.turf[2]); }
// a half-timbered model house: front gable w wide, h to the eaves, rh of roof, its side wall d deep on the left (in shade)
function railway_house(p, C, dk, x, y, w, h, rh, d, wc, rc, tim) { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); d = Math.round(d);
  var X = x + w, m = x + w / 2, k = d * 0.16, wall = C.hw[wc], roof = C.hr[rc], sh = mix(wall, dk ? '#10204A' : '#5A78B0', 0.34), e = w * 0.1, w1 = '', w2 = '', w3 = '', w4 = '', win = function (a, b, c2, d2) { w1 += railway_r(a - 1.4, b - 1.4, c2 + 2.8, d2 + 2.8); w2 += railway_r(a, b, c2, d2); w3 += dk ? railway_r(a, b, c2, d2 * 0.4) : railway_pg([[a, b], [a + c2 * 0.7, b], [a, b + d2 * 0.7]]); w4 += 'M' + PT(a + c2 / 2, b) + 'v' + n1(d2) + 'M' + PT(a, b + d2 / 2) + 'h' + n1(c2); };
  p.f(railway_e(m - d * 0.4, y + 1, w * 0.62 + d * 0.62, 4.6), C.shadow);
  p.f(railway_pg([[x, y], [x, y - h], [x - d, y - h - k], [x - d, y - k]]), sh);
  p.f(railway_pg([[x, y], [x, y - h], [m, y - h - rh], [X, y - h], [X, y]]), wall);
  if (tim) p.s('M' + PT(x + 1, y - h) + 'H' + n1(X - 1) + 'M' + PT(x + 1, y - h * 0.5) + 'H' + n1(X - 1) + 'M' + PT(m, y - h) + 'V' + n1(y - h - rh * 0.8) + 'M' + PT(x + 1, y) + 'V' + n1(y - h) + 'M' + PT(X - 1, y) + 'V' + n1(y - h) + 'M' + PT(x + w * 0.26, y - h) + 'L' + PT(m, y - h - rh * 0.46) + 'L' + PT(X - w * 0.26, y - h) + 'M' + PT(x + 1, y - h * 0.5) + 'L' + PT(x + w * 0.2, y - h) + 'M' + PT(X - 1, y - h * 0.5) + 'L' + PT(X - w * 0.2, y - h) + 'M' + PT(x - d * 0.5, y - k * 0.5) + 'V' + n1(y - h - k * 0.5), C.tim, 2);
  // chimney, then the roof's far-side slope with its courses, and the barge boards
  p.f(railway_r(m - d * 0.62, y - h - rh - 9 - k, 8, 20), C.chim).f(railway_r(m - d * 0.62 - 1.4, y - h - rh - 11 - k, 10.8, 3.4), C.quoin);
  var A = [m, y - h - rh - 2], B = [m - d - 2, y - h - rh - 2 - k], D = [x - e - d - 2, y - h + e * 0.9 - k], F = [x - e, y - h + e * 0.9];
  p.f(railway_pg([A, B, D, F]), roof); var c = '', i; for (i = 1; i < 4; i++) c += seg(lerp(A[0], F[0], i / 4), lerp(A[1], F[1], i / 4), lerp(B[0], D[0], i / 4), lerp(B[1], D[1], i / 4)); p.s(c, mix(roof, '#10204A', 0.35), 1.3, 0.7);
  p.s(railway_ln([F, A, [X + e, y - h + e * 0.9]]), mix(roof, '#10204A', 0.3), 5).s(railway_ln([[F[0], F[1] - 1], [A[0], A[1] - 1], [X + e, y - h + e * 0.9 - 1]]), mix(roof, '#FFFFFF', dk ? 0.12 : 0.3), 2);
  win(x + w * 0.16, y - h * 0.9, w * 0.24, h * 0.32); win(x + w * 0.6, y - h * 0.9, w * 0.24, h * 0.32); if (rh > 17) win(m - w * 0.09, y - h - rh * 0.5, w * 0.18, h * 0.22); p.f(w1, tim ? C.tim : C.quoin).f(w2, C.win).f(w3, C.winHi, 0.9).s(w4, tim ? C.tim : C.quoin, 1);
  p.f(railway_r(x + w * 0.4, y - h * 0.42, w * 0.22, h * 0.42), C.door).f(railway_c(x + w * 0.58, y - h * 0.2, 1.1), C.brass);
  p.f(railway_pg([[x - d * 0.78, y - h * 0.8 - k * 0.78], [x - d * 0.42, y - h * 0.8 - k * 0.42], [x - d * 0.42, y - h * 0.38 - k * 0.42], [x - d * 0.78, y - h * 0.38 - k * 0.78]]), C.win, dk ? 1 : 0.8);
}
// a passenger in the making: a tiny painted figure, 24 tall
function railway_fig(p, x, y, s, coat, hat, skin) { p.g('translate(' + PT(x, y) + ') scale(' + n1(s * 10) / 10 + ')', function () { p.f(railway_e(0, 0, 6, 1.8), 'rgba(28,52,92,0.3)').f(railway_r(-3, -7, 2.4, 7) + railway_r(0.6, -7, 2.4, 7), '#2B3A5E').f('M-4.6 -6V-14Q-4.6 -17.6 0 -17.6Q4.6 -17.6 4.6 -14V-6Z', coat).f(railway_c(0, -20.6, 3.3), skin).f('M-3.6 -21.4Q-3.4 -25 0 -25Q3.4 -25 3.6 -21.4Z', hat); }); }
// the brick station, 290 wide, on its platform; its clock's hands are drawn by the engine when it runs
function railway_station(p, C, dk, still) {
  var B = C.brick, w1 = '', w2 = '', w3 = '', w4 = '', w = function (x, y, a, b) { w1 += 'M' + PT(x - 2, y + 2) + 'V' + n1(y - b + a / 2) + 'A' + n1(a / 2 + 2) + ' ' + n1(a / 2 + 2) + ' 0 0 1 ' + PT(x + a + 2, y - b + a / 2) + 'V' + n1(y + 2) + 'Z'; w2 += 'M' + PT(x, y) + 'V' + n1(y - b + a / 2) + 'A' + n1(a / 2) + ' ' + n1(a / 2) + ' 0 0 1 ' + PT(x + a, y - b + a / 2) + 'V' + n1(y) + 'Z'; w3 += 'M' + PT(x, y - b * 0.4) + 'V' + n1(y - b + a / 2) + 'A' + n1(a / 2) + ' ' + n1(a / 2) + ' 0 0 1 ' + PT(x + a * 0.6, y - b + 1) + 'Z'; w4 += 'M' + PT(x + a / 2, y) + 'V' + n1(y - b) + 'M' + PT(x, y - b * 0.5) + 'h' + n1(a); };
  // wings with hipped slate roofs, chimneys
  p.f(railway_r(28, -118, 13, 24) + railway_r(248, -118, 13, 24), C.brickDk).f(railway_r(26, -121, 17, 5) + railway_r(246, -121, 17, 5), C.quoin);
  p.f(railway_r(6, -72, 278, 72), {v: [-72, 0, [[0, C.brickHi], [0.5, B], [1, C.brickDk]]]});
  p.f('M-2 -70L22 -104H268L292 -70Z', {v: [-104, -70, [[0, C.slateHi], [1, C.slate]]]}).s('M20 -97H270M14 -88H276M7 -79H283', C.slateDk, 1.4, 0.6).f(railway_r(-3, -72, 296, 5), C.quoin);
  // the middle: a gabled front and the clock tower
  p.f(railway_r(92, -86, 106, 86), {h: [92, 198, [[0, C.brickHi], [0.7, B], [1, C.brickDk]]]}).f('M84 -84L108 -112H182L206 -84Z', C.slate).f(railway_r(83, -87, 124, 5), C.quoin);
  p.f(railway_r(122, -168, 46, 168), {h: [122, 168, [[0, C.brickHi], [0.6, B], [1, C.brickDk]]]}).f(railway_r(119, -128, 52, 5) + railway_r(118, -171, 54, 6) + railway_r(122, -168, 5, 168) + railway_r(163, -168, 5, 168), C.quoin);
  p.f('M114 -170L145 -226L176 -170Z', C.slate).f('M145 -226L176 -170H151Z', C.slateDk).s('M129 -193H161M121 -181H169', C.slateDk, 1.3, 0.6).s('M145 -226V-244', C.brass, 2.4).f(railway_c(145, -238, 3.4), C.brass);
  p.f(railway_c(145, -148, 17), C.brassDk).f(railway_c(145, -148, 15), C.brass).f(railway_c(145, -148, 12.6), C.face); var tk = '', i; for (i = 0; i < 12; i++) tk += seg(145 + Math.cos(i * Math.PI / 6) * 11.2, -148 + Math.sin(i * Math.PI / 6) * 11.2, 145 + Math.cos(i * Math.PI / 6) * 9.4, -148 + Math.sin(i * Math.PI / 6) * 9.4); p.s(tk, '#33415F', 1.3);
  if (still) p.s('M145 -148L139 -152.4M145 -148L152 -156', '#26324C', 2);
  w(137, -92, 16, 28); [18, 48].forEach(function (x) { w(x, -6, 18, 44); w(254 - x, -6, 18, 44); }); w(100, -6, 16, 46); w(174, -6, 16, 46); p.f(w1, C.quoin).f(w2, C.win).f(w3, C.winHi, 0.85).s(w4, C.quoin, 1.6).f('M130 0V-34A15 15 0 0 1 160 -34V0Z', C.quoin).f('M133 0V-34A12 12 0 0 1 157 -34V0Z', dk ? C.win : C.door).s('M145 -44V0', C.quoin, 1.6);
  // the platform canopy: glass roof, scalloped valance, iron columns
  p.f('M-6 -46L6 -60H284L296 -46Z', dk ? '#FFE2A4' : '#CFE9F6', dk ? 0.55 : 0.9).s('M6 -60H284M30 -60L24 -46M70 -60L66 -46M110 -60L108 -46M150 -60V-46M190 -60L192 -46M230 -60L234 -46M268 -60L274 -46', C.quoin, 1.8);
  var v = 'M-7 -47H297V-39'; for (i = 0; i < 19; i++) v += 'q-4 5 -8 0t-8 0'; p.f(v + 'V-47Z', C.quoin).s('M-7 -44.6H297', C.brick, 1.6);
  var cols = ''; [2, 60, 118, 172, 230, 288].forEach(function (x) { cols += seg(x, -40, x, 0) + 'M' + (x - 8) + ' -40Q' + x + ' -38 ' + x + ' -28Q' + x + ' -38 ' + (x + 8) + ' -40'; }); p.s(cols, C.slateDk, 2.8);
}
// a semaphore signal, 100 tall; its arm (drawn by the engine when it runs) lies level for stop and lifts for go
function railway_sigPost(C) { return [{d: railway_e(0, 0, 9, 2.6), f: C.shadow}, {d: railway_r(-3, -98, 6, 98), f: {h: [-3, 3, [[0, C.quoin], [1, C.rail]]]}}, {d: railway_pg([[-4.5, -98], [4.5, -98], [0, -107]]), f: C.redDk}, {d: railway_r(-5, -8, 10, 8), f: C.ctlDk}, {d: 'M4 -14V-84M4 -20H10M4 -34H10M4 -48H10M4 -62H10', s: C.rail, w: 1.6}]; }
function railway_sigArm(C) { return [{d: railway_rr(-2, -6, 44, 12, 2), f: C.red}, {d: railway_r(28, -6, 6, 12), f: '#FFFFFF'}, {d: railway_c(-9, 0, 8), f: C.ctlDk}]; }
// the attic cat's tail, hanging from the sill; a: its swing
function railway_tail(a) { return 'M0 0C6 14 ' + PT(4 + a * 5, 26) + ' ' + PT(2 + a * 14, 40) + 'S' + PT(6 + a * 24, 58) + ' ' + PT(14 + a * 26, 56); }
// the control box's lever, pivot at 0,0
function railway_lever(C) { return [{d: 'M0 0V-34', s: C.st[3], w: 6}, {d: 'M-0.8 0V-34', s: C.railHi, w: 2.4}, {d: railway_c(0, -39, 9.5), f: C.redDk}, {d: railway_c(-0.6, -40, 8.4), f: C.red}, {d: railway_c(-3.4, -43, 2.6), f: '#FFFFFF', o: 0.8}]; }

// the tunnel in the mountain's foot, seen at the same slant as the line: u across the track (-1 near side, 1 far side), v up from the rails
function railway_tun(G) { var t = G.ts / 0.3, xy = function (x, y) { return [G.via[0] + (x - 26) * t, G.deck + y * t]; }, P = function (u, v) { return xy(17 * u, -4 - 5 * u - v); }, q = function (a) { return PT(a[0], a[1]); };
  // the arch, g wider all round; way 1: everything a train shows on its way in (the arch's near edge and all that lies outside)
  var arch = function (g, way) { var U = 1 + g / 36, R = 36 + g, k = 0.5523, d = 'M' + q(P(-U, way ? -9 : -2)) + 'L' + q(P(-U, 42)) + 'C' + q(P(-U, 42 + k * R)) + ' ' + q(P(-k * U, 42 + R)) + ' ' + q(P(0, 42 + R)); return d + (way ? 'V-90H9000V' + n1(P(-U, -9)[1]) : 'C' + q(P(k * U, 42 + R)) + ' ' + q(P(U, 42 + k * R)) + ' ' + q(P(U, 42)) + 'L' + q(P(U, -2))) + 'Z'; };
  return {t: t, xy: xy, P: P, arch: arch}; }
// the dark a train rolls into
function railway_gloom(U, C) { var a = U.P(-1, 0)[0]; return {h: [a, a + 30 * U.t, [[0, C.dark, 0.92], [0.35, C.dark, 0.6], [1, C.dark, 0]]]}; }
function railway_shoulder(p, C, U) { var R = C.rk, g = function (a) { return railway_pg(a.map(function (q) { return U.xy(q[0], q[1]); })); };
  // the shoulder of rock behind and above it, running down to the lake
  p.f(g([[-64, -130], [-38, -158], [-12, -150], [16, -162], [40, -142], [58, -140], [80, -104], [98, -96], [120, -48], [142, -34], [164, 8], [170, 34], [-60, 34]]), R[1]);
  p.f(g([[16, -162], [40, -142], [58, -140], [80, -104], [66, -92], [72, -60], [46, -84], [40, -116], [22, -128]]) + g([[98, -96], [120, -48], [142, -34], [164, 8], [130, 10], [112, -14], [116, -44], [94, -64]]), R[0]);
  p.f(g([[-38, -158], [-12, -150], [16, -162], [22, -128], [2, -118], [-30, -124]]) + g([[72, -60], [94, -64], [116, -44], [112, -14], [130, 10], [84, 14], [88, -26]]) + g([[46, -84], [72, -60], [88, -26], [84, 14], [40, 14], [34, -80]]), R[2]);
  p.f(g([[40, -116], [46, -84], [34, -76], [28, -120]]) + g([[88, -26], [84, 14], [62, 14], [66, -8]]), R[3]); }
function railway_tunnel(p, C, U) { var t = U.t, P = U.P, w = function (a) { return railway_pg(a.map(function (q) { return P(q[0], q[1]); })); }, l = function (a, b) { a = P(a[0], a[1]); b = P(b[0], b[1]); return seg(a[0], a[1], b[0], b[1]); }, d, i, j, a;
  // stonework: far wing, near wing, the wall with its courses, the coping
  p.f(w([[1.7, -8], [1.7, 78], [2.9, 34], [2.9, -8]]), mix(C.st[1], C.st[2], 0.7)).f(w([[1.7, 78], [1.7, 84], [3, 39], [3, 33]]), C.st[0]);
  p.f(w([[-1.7, -8], [-1.7, 78], [-3, 30], [-3, -12]]), mix(C.st[1], C.st[2], 0.15)).f(w([[-1.7, 78], [-1.7, 84], [-3.1, 35], [-3.1, 29]]), C.st[0]);
  p.f(w([[-1.75, -6], [-1.75, 101], [1.75, 101], [1.75, -6]]), mix(C.st[1], C.st[2], 0.4));
  d = ''; for (i = 0; i < 8; i++) { a = 12 + i * 12.6; if (a < 100) d += l([-1.75, a], [1.75, a]); for (j = -1.75 + (i % 2 ? 0.34 : 0.68); j < 1.75; j += 0.68) d += l([j, a - 12.6], [j, a]); } for (i = 0; i < 4; i++) d += l([1.75, 12 + i * 15], [2.9 - i * 0.28, 12 + i * 15]) + l([-1.75, 12 + i * 15], [-3 + i * 0.32, 12 + i * 15]);
  p.s(d, mix(C.st[2], C.st[3], 0.35), 1.1 * t);
  p.f(w([[-1.92, 100], [-1.92, 110], [1.92, 110], [1.92, 100]]), C.st[0]).f(w([[-1.92, 97], [-1.92, 100], [1.92, 100], [1.92, 97]]), C.st[3]);
  // the ring of wedge stones with its keystone, then the bore: light on the far wall, dark further in
  p.f(U.arch(12), C.st[3]).f(U.arch(10.5), C.st[0]); d = ''; for (i = 0; i < 13; i++) { a = i / 12 * Math.PI; d += l([Math.cos(a), 42 + 36 * Math.sin(a)], [Math.cos(a) * 1.29, 42 + 46.5 * Math.sin(a)]); } for (i = 0; i < 3; i++) d += l([-1, i * 14 + 2], [-1.29, i * 14 + 2]) + l([1, i * 14 + 2], [1.29, i * 14 + 2]); p.s(d, C.st[2], 1.3 * t);
  p.f(w([[-0.2, 76], [-0.27, 94], [0.27, 94], [0.2, 76]]), C.st[1]).s(l([-0.2, 76], [-0.27, 94]) + l([0.2, 76], [0.27, 94]), C.st[3], 1.2 * t);
  a = P(-1, 0)[0]; p.f(U.arch(0), {h: [a, a + 34 * t, [[0, C.dark], [0.5, C.dark], [1, C.st[3]]]]}).f(U.arch(0), {h: [a, a + 34 * t, [[0, C.dark, 0.5], [0.9, C.dark, 0.35], [1, C.dark, 0.15]]]}); }
// what stands before the tunnel: rock over its near edge, the wall under the track, scree and grass
function railway_foot(p, C, U) { var R = C.rk, t = U.t, g = function (a) { return railway_pg(a.map(function (q) { return U.xy(q[0], q[1]); })); }, m = function (a) { return railway_sm(a.map(function (q) { return U.xy(q[0], q[1]); })); }, d = '', i;
  p.f(g([[-22, 4], [24, 4], [24, 44], [-22, 44]]), C.st[1]).f(g([[-24, 2], [24, 2], [24, 8], [-24, 8]]), C.st[0]).f(g([[-22, 8], [24, 8], [24, 11], [-22, 11]]), C.st[3]); for (i = 0; i < 3; i++) d += seg.apply(null, U.xy(-22, 20 + i * 9).concat(U.xy(24, 20 + i * 9))) + seg.apply(null, U.xy(-8 + i % 2 * 9, 11 + i * 9).concat(U.xy(-8 + i % 2 * 9, 20 + i * 9))) + seg.apply(null, U.xy(10 + i % 2 * 8, 11 + i * 9).concat(U.xy(10 + i % 2 * 8, 20 + i * 9))); p.s(d, C.st[2], 1.1 * t);
  p.f(g([[-150, 20], [-128, -70], [-104, -96], [-84, -150], [-62, -166], [-38, -158], [-14, -134], [-22, -116], [-19, -104], [-31, -92], [-28, -76], [-37, -62], [-46, -50], [-44, -34], [-54, -22], [-52, 4], [-40, 10], [-30, 8], [-20, 24], [-20, 48], [-150, 48]]), R[2]);
  p.f(g([[-62, -166], [-38, -158], [-14, -134], [-22, -116], [-19, -104], [-31, -92], [-40, -112], [-56, -128]]) + g([[-56, -78], [-37, -62], [-46, -50], [-44, -34], [-54, -22], [-66, -46]]), R[1]);
  p.f(g([[-84, -150], [-62, -166], [-56, -128], [-72, -96], [-66, -46], [-86, -72], [-104, -96]]) + g([[-128, -70], [-108, -40], [-96, 48], [-150, 48], [-150, 20]]) + g([[-54, -22], [-52, 4], [-40, 10], [-46, 48], [-74, 48], [-70, 0]]), R[3]);
  // fallen stones, then the grass that grows up to them
  [[-34, 30, 8, 0], [-22, 36, 6, 1], [-47, 34, 7, 1], [-10, 40, 5, 0], [-58, 26, 6, 0], [6, 42, 4, 1]].forEach(function (q) { p.f(g([[q[0] - q[2], q[1] + q[2] * 0.8], [q[0] - q[2] * 0.8, q[1] - q[2] * 0.2], [q[0] - q[2] * 0.1, q[1] - q[2] * 0.8], [q[0] + q[2] * 0.8, q[1] - q[2] * 0.3], [q[0] + q[2], q[1] + q[2] * 0.8]]), R[2]).f(g([[q[0] - q[2] * 0.8, q[1] - q[2] * 0.2], [q[0] - q[2] * 0.1, q[1] - q[2] * 0.8], [q[0] + q[2] * 0.8, q[1] - q[2] * 0.3], [q[0], q[1] + q[2] * 0.1]]), R[0]); });
  p.f(m([[-156, 6], [-128, -6], [-96, 14], [-70, 22], [-48, 38], [-20, 42], [2, 45], [21, 52]]) + 'L' + m([[21, 52], [-20, 58], [-80, 66], [-156, 62]]).slice(1) + 'Z', C.turf[2]); d = ''; [[-86, 17], [-60, 28], [-38, 40], [-14, 43], [14, 45]].forEach(function (q) { [-4, -1.4, 1.4, 4].forEach(function (e, j) { d += seg.apply(null, U.xy(q[0] + e * 0.5, q[1] + 2).concat(U.xy(q[0] + e, q[1] - (j % 3 ? 7 : 4.6)))); }); }); p.s(d, C.turf[2], 1.8 * t); }

// the sailing boat on the lake, its waterline at y = 0
function railway_boat(C) { return [{d: railway_e(0, 6, 24, 3), f: C.lake[2], o: 0.6}, {d: 'M0 0V-42', s: C.trunk, w: 2.2}, {d: 'M2 -5V-40Q18 -24 20 -5Z', f: C.quoin}, {d: 'M-2 -5V-34Q-13 -20 -14 -5Z', f: C.red}, {d: 'M-22 -3H22Q18 6 10 6H-12Q-19 6 -22 -3Z', f: C.slate}, {d: railway_r(-22, -3, 44, 2.4), f: C.quoin}]; }

SCENES.railway = function (W, H, dk, rnd) {
  var C = railway_C[dk ? 'D' : 'L'], G = railway_geo(W, H), S = G.S, ls = G.ls, ph = G.ph, K = railway_LK, uid = 'rw' + (dk ? 'd' : 'l') + W + 'x' + H + '-', i, k, x, y, a;
  var far = Lay(0), mid = Lay(0), near = Lay(0), still = !ANIM, glow = function (p, x, y, r, c, op) { p.f(railway_c(x, y, r), {r: [x, y, r, [[0, c, op], [0.4, c, op * 0.42], [1, c, 0]]]}); };
  var R = function (a, b) { return a + (b - a) * rnd(); };

  // ---- the attic: a boarded gable wall, the round window, the roof's slopes and beams, shelves of boxed engines
  var p = railway_pen(uid + 'a'), bh = (ph ? 50 : 60) * S, alt = '', ln = '';
  for (i = 0; i * bh < H * 0.62; i++) { if (i % 2) alt += railway_r(-40, i * bh, W + 80, bh); ln += seg(-40, i * bh, W + 40, i * bh); x = R(0.08, 0.6) * W; while (x < W) { ln += seg(x, i * bh, x, (i + 1) * bh); x += R(0.6, 0.9) * Math.max(W, 700 * S); } }
  p.f(alt, C.wall2).s(ln, C.wallLn, 1.5 * S);
  var w = G.win, wx = w[0], wy = w[1], wr = w[2], u = wr / 100;
  if (dk) glow(p, wx, wy, wr * 2.4, '#6F8FE0', 0.4); else glow(p, wx, wy, wr * 2.5, '#FFFFFF', 0.6);
  p.g('translate(' + PT(wx, wy) + ') scale(' + Math.round(u * 1000) / 1000 + ')', function () {
    p.f(railway_c(4, 8, 112), C.shadow).f(railway_c(0, 0, 112), C.frameSh).f(railway_c(0, -2, 108), C.frame).f(railway_c(0, 0, 96), C.frameSh);
    p.clip(railway_c(0, 2, 93), function () {
      p.f(railway_r(-100, -100, 200, 200), {v: [-94, 70, [[0, C.sky[0]], [0.6, C.sky[1]], [1, C.sky[2]]]]});
      if (dk) { var s = ''; [[-70, -40], [-52, -66], [-24, -78], [-34, -30], [-76, -8], [14, -74], [-56, 8], [72, 16], [-14, -46], [66, -58], [80, -26], [-30, 14]].forEach(function (q, j) { s += railway_c(q[0], q[1], j % 3 ? 1.1 : 1.7); }); p.f(s, '#FFF6DC'); p.f(railway_c(38, -28, 24), C.sun); }
      else { p.f(railway_c(42, -44, 20), C.sun); p.f(railway_rr(-78, -26, 64, 15, 7.5) + railway_c(-56, -27, 12) + railway_c(-37, -30, 15) + railway_rr(28, 8, 48, 11, 5.5) + railway_c(46, 6, 9) + railway_c(59, 8, 7), C.cloud); }
      p.f(railway_sm([[-110, 40], [-70, 26], [-30, 38], [20, 22], [64, 36], [110, 26]]) + 'V110H-110Z', C.far[0]).f(railway_sm([[-110, 56], [-60, 62], [-10, 48], [50, 62], [110, 50]]) + 'V110H-110Z', C.far[1]);
    });
    p.f(railway_r(-4.5, -96, 9, 192) + railway_r(-96, -4.5, 192, 9), C.frame).f(railway_r(3, -96, 1.8, 192) + railway_r(-96, 3, 192, 1.8), C.frameSh);
    // the sill (the cat asleep on it is drawn after the light)
    p.f(railway_rr(-92, 92, 184, 13, 4), C.frameSh).f(railway_rr(-92, 90, 184, 9, 4), C.frame);
  });
  // the roof slopes left and right: boards, rafters along them, the collar beam across
  [1, -1].forEach(function (d) { var X = function (v) { return d > 0 ? v : W - v; }, ax = G.slope[0], ay = G.slope[1], L = Math.sqrt(ax * ax + ay * ay), nx = ay / L, ny = ax / L, edge = function (o) { return [[X(ax + 60 * ax / L * 1.4 - nx * o), -60 * ay / L * 1.4 - ny * o], [X(-60 * ax / L * 1.4 - nx * o), ay + 60 * ay / L * 1.4 - ny * o]]; };
    var e0 = edge(0), sl = '', o; p.f(railway_pg([[X(-60), -60], e0[0], e0[1]]), d > 0 ? C.slope : C.slope2); for (o = 74 * S; o < L * 0.5; o += 52 * S) { var q = edge(o); sl += seg(q[0][0], q[0][1], q[1][0], q[1][1]); } p.s(sl, C.slopeLn, 1.6 * S);
    var band = function (o0, o1, c) { var a = edge(o0), b = edge(o1); p.f(railway_pg([a[0], a[1], b[1], b[0]]), c); }; band(0, 24 * S, d > 0 ? C.beam : C.beamDk); band(0, 6 * S, d > 0 ? C.beamHi : C.beam); band(-7 * S, 0, 'rgba(28,52,92,0.12)'); });
  far.raw = p.out();

  // ---- the layout: hills and mountains, the station on its bank, the lake and its viaduct, the village, the fair, the near line
  p = railway_pen(uid + 'm'); var dkY = G.deck, v0 = G.via[0], v1 = G.via[1], nA = G.via[2], wY = G.via[3], T = C.turf, TR = C.tree;
  p.def('f1', function () { railway_fir(p, C, [TR[0], TR[1], TR[2]], 0); }).def('f2', function () { railway_fir(p, C, [TR[1], TR[2], TR[3]], 1); }).def('b1', function () { railway_puff(p, C, C.ball); }).def('b2', function () { railway_puff(p, C, [TR[0], TR[1], TR[2]]); });
  var tree = function (x, y, h, kd) { p.use(kd || 'f1', x, y, h / 100); };
  // the far rolling hills, with firs along them
  var hl = [], hb = dkY - 26 * S; for (x = -60; x <= W + 60; x += 60) hl.push([x, hb + Math.sin(x / (150 * S) + 1) * 13 * S + Math.sin(x / (61 * S)) * 5 * S]);
  p.f(railway_sm(hl) + 'V' + n1(H) + 'H-60Z', T[3]); for (i = 0; i < hl.length - 1; i++) if (ph ? i % 3 === 1 : i % 4 === 1 || i > hl.length - 4) tree(hl[i][0] + 20 * S, hl[i][1] + 5 * S, (26 + (i * 7 % 14)) * ls, 'f2');
  [G.peak2, G.peak].forEach(function (m, j) { p.g('translate(' + PT(m[0], m[1]) + ') scale(' + n1(m[2] * (j ? 1 : -1) * 100) / 100 + ' ' + n1(m[2] * 100) / 100 + ')', function () { railway_mountain(p, C, j); }, j ? '' : dk ? ' opacity=".7"' : ' opacity=".5"'); });
  var U = railway_tun(G), ut = U.t; railway_shoulder(p, C, U); tree(U.xy(92, 0)[0], U.xy(0, -92)[1], 20 * ut, 'f2'); tree(U.xy(66, 0)[0], U.xy(0, -122)[1], 16 * ut, 'f2');
  // the valley floor behind the lake, then the right bank that carries the station
  var vf = [[-60, dkY + 60 * S], [W * 0.1, dkY + 46 * S], [v0, dkY + 30 * S], [(v0 + v1) / 2, dkY + 44 * S], [v1, dkY + 34 * S], [W + 60, dkY + 40 * S]];
  p.f(railway_sm(vf) + 'V' + n1(H) + 'H-60Z', {v: [dkY + 30 * S, G.rail, [[0, T[2]], [0.5, T[1]], [1, T[1]]]]});
  p.f(railway_sm([[-60, dkY + 96 * S], [W * 0.14, dkY + 72 * S], [v0 + 40 * S, dkY + 112 * S], [(v0 + v1) / 2, dkY + 190 * S], [W * 0.5, H], [-60, H]]) + 'Z', T[1]);
  var bk = 'M' + PT(v1 - 6 * S, dkY - 3 * S) + 'H' + n1(W + 60) + 'V' + n1(dkY + 150 * S) + 'H' + n1(v1 + 20 * S) + 'Q' + PT(v1 + 34 * S, dkY + 60 * S) + ' ' + PT(v1 - 6 * S, dkY + 24 * S) + 'Z';
  p.f(bk, {v: [dkY, dkY + 130 * S, [[0, T[1]], [0.35, T[2]], [1, T[1]]]]}).f(railway_r(v1 - 8 * S, dkY + 6 * S, W, 22 * S), C.st[2]).f(railway_r(v1 - 8 * S, dkY + 3 * S, W, 7 * S), C.st[0]); ln = '';
  for (x = v1; x < W + 40; x += 24 * S) ln += seg(x, dkY + 10 * S, x, dkY + 19 * S) + seg(x + 12 * S, dkY + 19 * S, x + 12 * S, dkY + 28 * S); p.s(ln + seg(v1 - 8 * S, dkY + 19 * S, W + 40, dkY + 19 * S), C.st[3], 1.2 * S, 0.7);
  // the station behind the far line
  var st = G.sta, sg = st[1]; if (dk) glow(p, st[0] + 145 * sg, dkY - 60 * sg, 230 * sg, '#FFC868', 0.34);
  tree(st[0] - 16 * sg, dkY - 14 * S, 84 * ls * 0.8, 'f1'); tree(st[0] + 306 * sg, dkY - 14 * S, 96 * ls * 0.8, 'f1'); tree(st[0] + 340 * sg, dkY - 13 * S, 70 * ls * 0.8, 'b1');
  p.f(railway_r(st[0] - 24 * sg, dkY - 14 * S, 346 * sg, 13 * S), C.plat).f(railway_r(st[0] - 24 * sg, dkY - 14 * S, 346 * sg, 3 * S), C.edge).f(railway_r(st[0] - 24 * sg, dkY - 5 * S, 346 * sg, 4 * S), C.platDk);
  p.g('translate(' + PT(st[0], dkY - 14 * S) + ') scale(' + Math.round(sg * 1000) / 1000 + ')', function () { railway_station(p, C, dk, still); });
  [[14, '#3F78B8', '#F4B53C', '#F2C6A0'], [84, '#D9573F', '#2B3A5E', '#9A6242'], [212, '#2E9C86', '#D9573F', '#6E4630'], [240, '#F4B53C', '#4B78C9', '#F2C6A0'], [310, '#7B5BA6', '#2E9C86', '#C98A5E']].forEach(function (f, j) { railway_fig(p, st[0] + f[0] * sg, dkY - 13 * S, 0.86 * ls * (ph ? 0.8 : 1), dk ? mix(f[1], '#10204A', 0.35) : f[1], dk ? mix(f[2], '#10204A', 0.35) : f[2], dk ? mix(f[3], '#10204A', 0.3) : f[3]); });
  // the lake: shore, water, glints, reeds
  var lk = G.lake, shore = function (g, o) { var q = [], j; for (j = 0; j < 14; j++) { var t = j / 14 * Math.PI * 2, r = 1 + 0.07 * Math.sin(t * 3 + 1) + 0.05 * Math.sin(t * 5); q.push([lk[0] + Math.cos(t) * (lk[2] + g) * r, lk[1] + o + Math.sin(t) * (lk[3] + g * 0.4) * r]); } return railway_sm(q, 1); };
  p.f(shore(9 * S, 0), C.path).f(shore(4 * S, 2 * S), C.lakeHi).f(shore(0, 3 * S), {v: [lk[1] - lk[3], lk[1] + lk[3], [[0, C.lake[0]], [0.4, C.lake[1]], [1, C.lake[2]]]]});
  // the viaduct: its arches' shaded insides, its face with ringed arches, piers with cutwaters, its reflection
  var pw = 15 * S, mw = (v1 - v0) / nA, rA = (mw - pw) / 2, top = dkY + 4 * S, spr = dkY + 20 * S + rA, face = function (ox) { var d = 'M' + PT(v0 - 4 * S + ox, top) + 'H' + n1(v1 + 4 * S) + 'V' + n1(wY), j; for (j = nA - 1; j >= 0; j--) { var a0 = v0 + j * mw + pw / 2 + ox, a1 = a0 + rA * 2; d += 'H' + n1(a1) + 'V' + n1(spr) + 'A' + n1(rA) + ' ' + n1(rA) + ' 0 0 0 ' + PT(a0, spr) + 'V' + n1(wY); } return d + 'H' + n1(v0 - 4 * S + ox) + 'Z'; };
  var rf = '', gl = ''; for (i = 0; i <= nA; i++) { x = v0 + i * mw; if (i && i < nA) for (k = 0; k < 6; k++) rf += railway_r(x - pw * 0.7 + (k % 2 ? 2 : -1) * S, wY + (4 + k * 6) * S, pw * (1.4 - k * 0.1), 4.2 * S); } p.f(rf, C.st[1], dk ? 0.35 : 0.5);
  for (i = 0; i < (ph ? 9 : 20); i++) { a = R(0, 6.28); k = Math.sqrt(R(0.05, 0.8)); x = lk[0] + Math.cos(a) * lk[2] * k; y = lk[1] + 6 * S + Math.sin(a) * lk[3] * k * 0.85; gl += railway_rr(x, y, R(14, 38) * S, 2 * S, S); } p.f(gl, C.lakeHi, dk ? 0.5 : 0.75);
  p.f(face(8 * S), C.st[3]).f(face(0), {v: [top, wY, [[0, C.st[0]], [0.3, C.st[1]], [1, C.st[2]]]]});
  ln = ''; k = ''; var jt = '', bs = ''; for (i = 0; i < nA; i++) { x = v0 + (i + 0.5) * mw; k += 'M' + PT(x - rA, spr) + 'A' + n1(rA) + ' ' + n1(rA) + ' 0 0 1 ' + PT(x + rA, spr); for (var j = 0; j <= 5; j++) { a = Math.PI + (j + 0.5) / 6 * Math.PI; jt += seg(x + Math.cos(a) * rA, spr + Math.sin(a) * rA, x + Math.cos(a) * (rA + 6 * S), spr + Math.sin(a) * (rA + 6 * S)); } }
  p.s(k, C.st[0], 11 * S).s(jt, C.st[2], S); for (i = 0; i <= nA; i++) { x = v0 + i * mw; if (i && i < nA) { p.f(railway_r(x - pw / 2, spr, 3.4 * S, wY - spr), C.st[0], 0.8); bs += railway_pg([[x - pw * 0.8, wY + 4 * S], [x - pw * 0.8, wY - 7 * S], [x + pw * 0.8, wY - 7 * S], [x + pw * 0.8, wY + 4 * S]]); ln += seg(x - pw / 2, spr + 14 * S, x + pw / 2, spr + 14 * S) + seg(x - pw / 2, spr + 28 * S, x + pw / 2, spr + 28 * S) + seg(x, spr + 14 * S, x, spr + 28 * S) + seg(x - pw / 2, spr + 42 * S, x + pw / 2, spr + 42 * S); ln += seg(x - pw * 0.34, top + 24 * S, x + pw * 0.3, top + 24 * S); } }
  p.f(bs, C.st[2]).s(ln, C.st[2], S, 0.7).f(railway_r(v0 - 6 * S, top - 4 * S, v1 - v0 + 12 * S, 7 * S), C.st[0]).f(railway_r(v0 - 6 * S, top + 3 * S, v1 - v0 + 12 * S, 3 * S), C.st[3]);
  p.f(railway_r(v1 - 9 * S, top, 20 * S, wY - top + 6 * S), {h: [v1 - 9 * S, v1 + 11 * S, [[0, C.st[0]], [0.5, C.st[1]], [1, C.st[2]]]]}).f(railway_r(v1 - 13 * S, wY - 6 * S, 28 * S, 13 * S), C.st[2]).f(railway_r(v1 - 12 * S, top - 4 * S, 26 * S, 8 * S), C.st[0]).f(railway_r(v1 - 9 * S, top + 4 * S, 20 * S, 3 * S), C.st[3]);
  if (dk) for (i = 0; i < nA; i++) { x = v0 + (i + 0.5) * mw; p.f('M' + PT(x - rA, wY) + 'V' + n1(spr) + 'A' + n1(rA) + ' ' + n1(rA) + ' 0 0 1 ' + PT(x + rA, spr) + 'V' + n1(wY) + 'Z', {v: [spr - rA, wY, [[0, '#FFC868', 0], [1, '#FFC868', 0.3]]]}); }
  // the tunnel, and the far line's rails running into it
  railway_tunnel(p, C, U); p.clip(U.arch(0, 1), function () { var x0 = U.xy(-40, 0)[0]; p.f(railway_pg([U.xy(-40, 4), U.xy(-40, -9), U.P(1.05, 0), U.xy(24, -3), [W + 40, dkY - 3 * S], [W + 40, dkY + 3 * S], U.xy(20, 3)]), C.balDk).s(seg(x0, dkY - S, W + 40, dkY - S), C.railHi, 1.5 * S).s(seg(x0, dkY - 7 * S, W + 40, dkY - 7 * S), C.rail, 1.2 * S, 0.7); });
  // the red train, on its way over the viaduct
  if (still) p.def('co', function () { railway_vehicle(p, 'c', railway_mx(C.coach, C.coach2), dk, -0.5, 'b'); });
  var beam = function (x, y, s) { p.f(railway_pg([[x, y - 5 * s], [x + 330 * s, y - 62 * s], [x + 330 * s, y + 84 * s], [x, y + 5 * s]]), {h: [x, x + 330 * s, [[0, '#FFE9A8', 0.5], [0.5, '#FFE9A8', 0.14], [1, '#FFE9A8', 0]]]}); };
  if (still && dk) beam(G.nose2 - 20 * G.ts, dkY - 93 * G.ts, G.ts);
  if (still) p.clip(U.arch(0, 1), function () { railway_consist(2, G.nose2, G.ts).forEach(function (q) { if (q[0] === 'c') { p.use('co', q[1], dkY - 2 * S, G.ts.toFixed(3)); return; } p.g('translate(' + PT(q[1], dkY - 2 * S) + ') scale(' + G.ts.toFixed(3) + ')', function () { railway_vehicle(p, q[0], railway_mx(C.lco, C.lco2), dk, -0.5, 'b'); }); }); });
  p.f(U.arch(0), railway_gloom(U, C)); railway_foot(p, C, U); tree(U.xy(-66, 0)[0], U.xy(0, 40)[1], 58 * ut, 'f1'); tree(U.xy(-84, 0)[0], U.xy(0, 32)[1], 42 * ut, 'f2');

  // ---- the village climbing the mountain's foot
  var vl = G.vil, vs = vl[2], hs = ph ? [[40, 484, 38, 27, 22, 22, 1, 1, 1], [82, 520, 42, 31, 24, 24, 0, 0, 1], [22, 532, 44, 32, 26, 20, 2, 3, 0], [70, 578, 48, 35, 28, 24, 1, 2, 1]]
    : [[276, 412, 42, 29, 24, 24, 2, 3, 0], [40, 452, 48, 35, 27, 27, 4, 0, 0], [136, 446, 46, 44, 27, 27, 3, 2, 0], [226, 456, 50, 36, 28, 28, 0, 1, 1], [318, 474, 50, 36, 28, 27, 1, 4, 0]];
  var X = function (v) { return ph ? v * S : v / 1280 * W; };
  if (dk) { glow(p, X(ph ? 70 : 200), 450 * S, (ph ? 110 : 230) * S, '#FFB85C', 0.42); }
  p.s(ph ? railway_sm([[X(-10), 580 * S], [X(70), 566 * S], [X(128), 548 * S], [X(150), 512 * S], [X(110), 505 * S]]) : railway_sm([[X(655), 584 * S], [X(606), 596 * S], [X(540), 588 * S], [X(478), 596 * S], [X(442), 588 * S], [X(425), 564 * S], [X(412), 536 * S], [X(392), 516 * S], [X(300), 478 * S], [X(200), 462 * S], [X(110), 458 * S], [X(210), 414 * S], [X(330), 434 * S]]), C.pathDk, (ph ? 11 : 17) * S).s(ph ? railway_sm([[X(-10), 579 * S], [X(70), 565 * S], [X(128), 547 * S], [X(150), 511 * S], [X(110), 504 * S]]) : railway_sm([[X(655), 583 * S], [X(606), 595 * S], [X(540), 587 * S], [X(478), 595 * S], [X(442), 587 * S], [X(425), 563 * S], [X(412), 535 * S], [X(392), 515 * S], [X(300), 477 * S], [X(200), 461 * S], [X(110), 457 * S], [X(210), 413 * S], [X(330), 433 * S]]), C.path, (ph ? 8 : 13) * S);
  (ph ? [[8, 488, 48, 'f2'], [146, 512, 40, 'b1']] : [[24, 424, 66, 'f2'], [66, 402, 52, 'f1'], [216, 400, 52, 'f2'], [386, 440, 56, 'f1']]).forEach(function (q) { tree(X(q[0]), q[1] * S, q[2] * S, q[3]); });
  hs.forEach(function (h) { railway_house(p, C, dk, X(h[0]), h[1] * S, h[2] * S, h[3] * S, h[4] * S, h[5] * S, h[6], h[7], h[8]); });
  (ph ? [[146, 574, 46, 'f1'], [6, 600, 58, 'f1']] : [[206, 474, 58, 'b2'], [300, 494, 48, 'b1'], [12, 490, 78, 'f2'], [402, 508, 72, 'f2']]).forEach(function (q) { tree(X(q[0]), q[1] * S, q[2] * S, q[3]); });
  // little lamps along the lane
  var lampAt = ph ? [[70, 540], [140, 546]] : [[104, 466], [386, 470]]; lampAt = lampAt.map(function (q) { return [X(q[0]), q[1] * S]; }); if (!ph) lampAt.push([st[0] + 40 * sg, dkY - 14 * S], [st[0] + 252 * sg, dkY - 14 * S], [W * 0.895, 482 * S]);
  lampAt.forEach(function (q) { p.s(seg(q[0], q[1], q[0], q[1] - 26 * S), C.ctlDk, 2 * S).f(railway_c(q[0], q[1] - 28 * S, 3.8 * S), dk ? '#FFE7A6' : C.face); if (dk) glow(p, q[0], q[1] - 28 * S, 26 * S, '#FFD27A', 0.75); });

  // ---- the bank under the station: a lane winding down to the fair, trees, a few sheep
  if (!ph) { var lane = railway_sm([[W + 50, dkY + 40 * S], [W * 0.95, dkY + 46 * S], [W * 0.86, dkY + 56 * S], [W * 0.8, dkY + 92 * S], [W * 0.83, dkY + 158 * S], [W * 0.925, dkY + 186 * S], [W * 0.95, dkY + 222 * S], [W * 0.934, dkY + 258 * S], [W * 0.9255, G.rail - 84 * S], [W * 0.925, G.rail - 60 * S]]); p.s(lane, C.pathDk, 19 * S).s(lane, C.path, 15 * S);
    [[1072, 480, 44, 32, 26, 25, 0, 1, 1], [1144, 462, 42, 40, 24, 24, 2, 3, 0], [1212, 488, 48, 34, 27, 26, 1, 0, 0]].forEach(function (h) { railway_house(p, C, dk, X(h[0]), h[1] * S, h[2] * S, h[3] * S, h[4] * S, h[5] * S, h[6], h[7], h[8]); });
    [[0.893, 152, 46, 'b1'], [0.988, 196, 70, 'f1'], [0.782, 236, 84, 'b2']].forEach(function (q) { tree(W * q[0], dkY + q[1] * S, q[2] * S, q[3]); });
    [[0.868, 214, 1], [0.892, 232, -1], [0.905, 250, 1], [0.91, 212, 1]].forEach(function (q) { p.g('translate(' + PT(W * q[0], dkY + q[1] * S) + ') scale(' + q[2] * 1.3 * S + ' ' + 1.3 * S + ')', function () { p.f(railway_e(0, 2, 10, 2), C.shadow).s('M-4 -3V2M4 -3V2', C.dark, 1.8).f(railway_e(0, -6, 7.4, 5) + railway_c(-4, -8, 3.4) + railway_c(2, -9, 3.6), dk ? '#A9B9E0' : '#FFFFFF').f(railway_e(8, -8.4, 3, 2.6), C.dark); }); }); }
  else { tree(W * 0.86, dkY + 62 * S, 44 * S, 'f1'); tree(W * 0.95, dkY + 56 * S, 40 * S, 'b1'); railway_house(p, C, dk, W * 0.88, dkY + 118 * S, 44 * S, 34 * S, 26 * S, 22 * S, 0, 1, 1); tree(W * 0.8, dkY + 128 * S, 40 * S, 'b2'); }

  // ---- a sailing boat and two swans on the lake
  var bx = lk[0] + lk[2] * (ph ? -0.3 : 0.2), bY = lk[1] + lk[3] * (ph ? 0.35 : -0.12), bz = (ph ? 0.6 : 0.95) * S;
  if (still) p.g('translate(' + PT(bx, bY) + ') scale(' + n1(bz * 100) / 100 + ')', function () { p.parts(railway_boat(C)); });
  (ph ? [[-0.1, 0.5, 1], [0.6, 0.3, -1]] : [[0.1, 0.42, 1], [0.24, 0.6, 1]]).forEach(function (q) { p.g('translate(' + PT(lk[0] - lk[2] * (ph ? -0.1 : 0.62) + q[0] * 200 * S * (ph ? 0.4 : 1), lk[1] + lk[3] * q[1] * (ph ? 1 : 0.5)) + ') scale(' + n1(bz * q[2] * 100) / 100 + ' ' + n1(bz * 100) / 100 + ')', function () { p.f('M-10 0Q-12 -7 -4 -8Q3 -8 5 -4Q4 -14 9 -15Q13 -15 13 -11L16 -9L12.5 -9Q10 -10 10 -6Q11 1 4 2H-6Q-10 2 -10 0Z', dk ? '#C6CCF0' : '#FFFFFF').f('M12.6 -11L17 -9L12.6 -8.6Z', '#F2963E'); }); });

  // ---- what the green train hides while it stands there (so only drawn when the engine runs): a jetty with a rowing boat, reeds, a few bushes
  if (!still) { var jx = lk[0] - lk[2] * (ph ? 0.12 : 0.2), jy = lk[1] + lk[3] + (ph ? 7 : 9) * S, js = ph ? 0.8 * S : S;
    p.g('translate(' + PT(jx, jy) + ') scale(' + n1(js * 100) / 100 + ')', function () { p.f(railway_pg([[-7, 4], [9, 4], [8, -30], [-4, -30]]), C.shadow).f(railway_r(-7.4, -30, 2.6, 10) + railway_r(5.4, -30, 2.6, 10) + railway_r(-9, -10, 3, 10) + railway_r(7, -10, 3, 10), C.wd[3]).f(railway_pg([[-9, 2], [9, 2], [7, -32], [-6, -32]]), C.wd[0]).s('M-8.8 -4H8.8M-8.4 -10H8.4M-8 -16H8M-7.4 -22H7.6M-6.8 -27H7.2', C.wd[3], 1.2);
      p.f(railway_e(30, -13, 19, 2.6), C.lake[2], 0.6).f('M12 -20H48Q44 -12 38 -12H22Q15 -12 12 -20Z', C.wd[3]).f(railway_r(12, -21.4, 36, 2.6), C.wd[0]).s('M10 -16L6 -17', C.quoin, 1.2);
      p.s('M-44 -6V-20M-40 -5L-37 -18M-48 -7L-51 -17M62 -8V-22M66 -9L69 -20M58 -7L55 -18', C.turf[3], 1.8).f(railway_rr(-45.2, -23, 2.6, 6, 1.3) + railway_rr(60.8, -25, 2.6, 6, 1.3), C.trunk); });
    (ph ? [[30, 632, 42, 'f1'], [52, 640, 30, 'b1'], [318, 622, 34, 'b2'], [350, 634, 46, 'f2']] : [[322, 604, 62, 'f1'], [352, 616, 44, 'f2'], [294, 618, 32, 'b1'], [560, 612, 30, 'b1'], [828, 604, 40, 'b2'], [862, 620, 58, 'f1'], [894, 616, 34, 'b1']]).forEach(function (q) { tree(X(q[0]), q[1] * S, q[2] * S, q[3]); }); }

  // ---- the near line: meadow, fence, the crossing's road, ballast, sleepers, rails
  var mY = G.rail - (ph ? 64 : 86) * S, ty = function (x) { return railway_ty(G, W, x); }, strip = function (o0, o1) { var q = [], x; for (x = -40; x < W + 40 + W / 16; x += W / 16) q.push([x, ty(x) + o0 * S]); var r = q.map(function (e) { return [e[0], e[1] + (o1 - o0) * S]; }).reverse(); return railway_ln(q) + 'L' + railway_ln(r).slice(1) + 'Z'; };
  p.f(railway_sm([[-60, mY + 8 * S], [W * 0.16, mY - 6 * S], [W * 0.36, mY + 16 * S], [W * 0.58, mY + 20 * S], [W * 0.78, mY + 2 * S], [W + 60, mY - 4 * S]]) + 'V' + n1(H) + 'H-60Z', {v: [mY, G.rail, [[0, T[0]], [0.35, T[1]], [1, T[2]]]]});
  if (!ph) [[0.852, 40, 0], [0.866, 47, 1], [0.975, 46, 1], [0.988, 40, 0]].forEach(function (q) { p.f(railway_c(W * q[0], mY + q[1] * S, 3 * S) + railway_c(W * q[0] + 9 * S, mY + (q[1] + 5) * S, 2.6 * S) + railway_c(W * q[0] - 7 * S, mY + (q[1] + 6) * S, 2.4 * S), C.fl[q[2]]); });
  if (!still) (ph ? [[0.16, 22, 1], [0.24, 27, 0], [0.62, 24, 2], [0.7, 20, 0]] : [[0.1, 30, 1], [0.122, 38, 0], [0.31, 40, 2], [0.45, 44, 0], [0.466, 38, 1], [0.64, 40, 2], [0.71, 34, 1], [0.724, 42, 0]]).forEach(function (q) { x = W * q[0]; y = mY + q[1] * S; p.s(seg(x, y, x, y + 7 * S) + seg(x + 9 * S, y + 5 * S, x + 9 * S, y + 11 * S) + seg(x - 7 * S, y + 6 * S, x - 7 * S, y + 11 * S), T[3], 1.4 * S).f(railway_c(x, y, 3 * S) + railway_c(x + 9 * S, y + 5 * S, 2.6 * S) + railway_c(x - 7 * S, y + 6 * S, 2.4 * S), C.fl[q[2]]); });
  var cr = G.cross; if (cr) { p.f(railway_pg([[cr - 9.5 * S, mY - 4 * S], [cr + 9.5 * S, mY - 4 * S], [cr + 40 * S, G.tableY], [cr - 44 * S, G.tableY]]), C.pathDk).f(railway_pg([[cr - 7.5 * S, mY - 4 * S], [cr + 7.5 * S, mY - 4 * S], [cr + 36 * S, G.tableY], [cr - 40 * S, G.tableY]]), C.path); }
  // a white fence along the line, broken by the road
  ln = ''; k = ''; for (x = 10 * S; x < W + 20; x += 26 * S) { if (x < G.nose - 30 * S) continue; if (cr && Math.abs(x - cr) < 44 * S) continue; y = ty(x) - 32 * S; ln += seg(x, y, x, y - 17 * S); if (!(cr && Math.abs(x + 26 * S - cr) < 44 * S)) k += seg(x, y - 13 * S, x + 26 * S, ty(x + 26 * S) - 45 * S) + seg(x, y - 7 * S, x + 26 * S, ty(x + 26 * S) - 39 * S); } p.s(k, C.quoin, 1.8 * S).s(ln, C.quoin, 2.8 * S);
  p.f(strip(-19, 17), C.balDk).f(strip(-17, 13), C.bal);
  k = ''; ln = ''; for (x = -20 * S; x < W + 30 * S; x += (ph ? 20 : 31) * S) { y = ty(x); var h = ph ? 0.72 : 1; k += railway_pg([[x + 3 * S, y - 13 * S * h], [x + 13 * S * h, y - 13 * S * h], [x + 11 * S * h, y + 7 * S], [x - 1 * S, y + 7 * S]]); ln += railway_r(x - 1 * S, y + 7 * S, 12 * S * h, 3 * S); } p.f(k, C.slpHi).f(ln, C.slp);
  if (cr) p.f(railway_pg([[cr - 30 * S, ty(cr) - 15 * S], [cr + 24 * S, ty(cr) - 15 * S], [cr + 30 * S, ty(cr) + 10 * S], [cr - 37 * S, ty(cr) + 10 * S]]), C.wd[1]).s([0, 1, 2, 3].map(function (q) { return seg(cr - (30 + q * 1.8) * S, ty(cr) - (11 - q * 6) * S, cr + (24 + q * 1.6) * S, ty(cr) - (11 - q * 6) * S); }).join(''), C.wd[3], 1.4 * S);
  var rl = function (o) { var q = [], x; for (x = -40; x < W + 40 + W / 16; x += W / 16) q.push([x, ty(x) + o * S]); return railway_ln(q); }, gg = ph ? 8 : 11; p.s(rl(-gg + 1.6), C.rail, 3 * S).s(rl(-gg), C.railHi, 2.2 * S).s(rl(2.6), C.slp, 4 * S).s(rl(1.4), C.rail, 3.6 * S).s(rl(0.4), C.railHi, 2 * S);
  // the near signal, and the far end's two little ones
  var sq = G.sig, sgs = (sq ? [[sq[0], ty(sq[0]) - 24 * S, 1.24 * S * sq[1]]] : []).concat([[v0 + (ph ? 12 : 36) * S, dkY + 1 * S, 0.5 * ls], [v1 - 6 * S, dkY + 1 * S, 0.5 * ls]]), sig = function (q, up) { p.g('translate(' + PT(q[0], q[1]) + ') scale(' + Math.round(q[2] * 1000) / 1000 + ')', function () { p.parts(railway_sigPost(C)); if (still) p.g('translate(0 -84) rotate(' + (up ? -45 : 0) + ')', function () { p.parts(railway_sigArm(C)); p.f(railway_c(-9, 0, 5), up ? C.grn : '#FF5A4C'); }); }); };
  sgs.forEach(function (q, j) { if (still || (sq && !j)) sig(q, 0); });

  // ---- the desk lamp's light at night, falling on the station and the lane (the lamp itself is in the front layer)
  var dl = G.dl; if (dl) { var lx = dl[0] - 112 * S, ly = dl[1] - 64 * S; if (dk) { p.f(railway_pg([[lx - 36 * S, ly], [lx + 36 * S, ly], [lx + 210 * S, ly + 290 * S], [lx - 230 * S, ly + 290 * S]]), {v: [ly, ly + 290 * S, [[0, '#FFE6A0', 0.46], [0.5, '#FFE6A0', 0.16], [1, '#FFE6A0', 0]]]}); glow(p, lx, ly + 150 * S, 180 * S, '#FFDC90', 0.24); }
  }

  // ---- the light through the round window: sunbeams by day, moonlight by night
  var lit = []; if (dk && dl) lit.push([[[lx - 36 * S, ly], [lx + 36 * S, ly], [lx + 210 * S, ly + 290 * S], [lx - 230 * S, ly + 290 * S]], ly, ly + 290 * S, [[0, '#FFE6A0', 0.46], [0.5, '#FFE6A0', 0.16], [1, '#FFE6A0', 0]]]);
  a = Math.min(W * 0.62, 900 * S); [[-0.92, -0.2, 0.86, 1.3], [0.05, 0.86, 0.24, 0.66]].forEach(function (q) { var c = dk ? '#A9C0FF' : '#FFFFFF', o = dk ? 0.1 : 0.3;
    q = [[[wx + q[0] * wr, wy - Math.sqrt(1 - q[0] * q[0]) * wr * 0.2], [wx + q[1] * wr, wy + wr * 0.5], [wx - a * q[2] + 60 * S, G.rail - 40 * S], [wx - a * q[3], G.rail - 40 * S]], wy, G.rail - 40 * S, [[0, c, o], [1, c, 0]]]; lit.push(q); p.f(railway_pg(q[0]), {v: q.slice(1)}); });
  if (ANIM) { ANIM.G = G; ANIM.S = S; ANIM.ph = ph; ANIM.ls = ls; ANIM.sgs = sgs; ANIM.box = G.box; ANIM.win = [wx, wy, wr, u]; ANIM.sta = [st[0], dkY - 14 * S, sg]; ANIM.lake = lk; ANIM.boat = [bx, bY, bz]; ANIM.lit = lit;
    ANIM.chim = (ph ? [1, 3] : [1, 4]).map(function (j) { var h = hs[j]; return [X(h[0]) + h[2] * S / 2 - h[5] * 0.62 * S + 4, (h[1] - h[3] - h[4] - 12) * S - h[5] * 0.16 * S]; }); }
  // the cat asleep on the sill, its tail hanging over the edge
  p.g('translate(' + PT(wx, wy) + ') scale(' + Math.round(u * 1000) / 1000 + ')', function () {
    if (still) p.g('translate(-52 88)', function () { p.s(railway_tail(0), C.catDk, 9).s(railway_tail(0), C.cat, 6.4); });
    p.f(railway_rr(-60, 88.6, 104, 3.4, 1.7), C.frameSh, 0.8).f('M-62 91Q-66 62 -38 56Q-14 50 8 58Q22 63 24 76L26 91Z', C.cat).f('M-62 91Q-66 62 -38 56Q-24 53 -12 54Q-44 62 -46 91Z', C.catDk).f('M-34 57Q-28 66 -32 74M-20 54Q-14 64 -18 74', C.catDk);
    p.s('M-30 57Q-25 65 -29 73M-16 55Q-11 63 -15 72M-2 56Q3 64 0 72', C.catDk, 3.4).f('M12 74L13 55L23 64Q28 63 33 64L43 55L44 74Q46 90 28 91Q10 90 12 74Z', C.cat).f('M15 66L16 59L21 65ZM41 66L40 59L35 65Z', C.catDk).s('M16.6 75.6Q19.6 78.6 23.4 77.4M39.4 75.6Q36.4 78.6 32.6 77.4', dk ? '#18203C' : '#2F364C', 1.8).f('M26 81H30L28 83.6Z', dk ? '#18203C' : '#2F364C').s('M26 63V68M30 63V68', C.catDk, 2.2).f(railway_e(16, 90, 9, 4), C.catHi).s('M-46 60Q-38 56 -26 54.6Q-8 53 8 59', C.catHi, 2.2);
  });
  // the green train, waiting on the near line
  if (still && dk) beam(G.nose - 20 * G.fs, railway_ty(G, W, G.nose) - 91 * G.fs, G.fs * (ph ? 0.5 : 0.9));
  a = G.nose - 16 * S; if (still) p.f('M-40 ' + n1(ty(-40) - 12 * S) + 'L' + PT(a * 0.5, ty(a * 0.5) - 12 * S) + 'L' + PT(a - 20 * S, ty(a) - 12 * S) + 'Q' + PT(a + 22 * S, ty(a)) + ' ' + PT(a - 34 * S, ty(a) + 9 * S) + 'L' + PT(a * 0.5, ty(a * 0.5) + 9 * S) + 'L-40 ' + n1(ty(-40) + 9 * S) + 'Z', C.cast, dk ? 0.5 : 0.3);
  if (still) railway_consist(ph ? 0 : 1, G.nose, G.fs).forEach(function (q, j) { p.g('matrix(' + railway_tf(G, W, q[1], q[2]).map(function (v) { return Math.round(v * 1000) / 1000; }).join(' ') + ')', function () { railway_vehicle(p, q[0], q[0] === 'c' ? C.coach : C.lco, dk, -0.5, 'a', -q[1] / G.fs); }); });
  mid.raw = p.out();
  // ---- in front: the viaduct's railing, the crossing's gate, the near grass, the table's edge and top, and the real-size things on it
  p = railway_pen(uid + 'n'); ln = ''; for (x = v0 + 14 * S; x < v1; x += 9 * S) ln += seg(x, dkY + 1 * S, x, dkY - 5 * S); p.s(ln, C.st[3], 1.1 * S).s(seg(v0 + 8 * S, dkY - 5.4 * S, v1, dkY - 5.4 * S), C.st[0], 2 * S);
  // the desk lamp leaning in from the right
  if (dl) {p.g('translate(' + PT(dl[0], dl[1]) + ') scale(' + n1(dl[2] * 100) / 100 + ')', function () { var E = C.lamp;
    p.s('M60 60L4 -8L-14 -112L-84 -124', E[3], 9).s('M60 57L3 -10L-16 -112L-84 -125', E[0], 2.6).f(railway_c(4, -8, 9) + railway_c(-15, -112, 9), E[3]).f(railway_c(4, -8, 4.6) + railway_c(-15, -112, 4.6), C.brass);
    p.f(railway_e(-112, -66, 40, 9), C.lampIn).f('M-90 -138Q-86 -124 -80 -116Q-72 -100 -72 -66H-152Q-152 -100 -130 -116Q-108 -128 -104 -140Z', {h: [-152, -72, [[0, E[2]], [0.35, E[1]], [0.55, E[0]], [0.7, E[1]], [1, E[2]]]]}).f('M-152 -66A40 9 0 0 0 -72 -66L-74 -70A38 7 0 0 1 -150 -70Z', E[2]).f(railway_c(-112, -62, 8), dk ? '#FFFBE6' : '#FFFFFF').f(railway_rr(-107, -146, 22, 13, 4), E[3]); }); if (dk) glow(p, lx, ly + 4 * S, 46 * S, '#FFF0C0', 0.8); }
  var gy = G.tableY; if (dk) { p.f(railway_r(-40, G.rail + 8 * S, W + 80, 40 * S), {v: [G.rail + 8 * S, G.rail + 48 * S, [[0, '#070D26', 0], [1, '#070D26', 0.2]]]}); }
  var gr = 'M-40 ' + n1(gy + 4), tf = W / 16; for (x = -40; x < W + 40 + tf; x += tf) gr += 'L' + PT(x, ty(x) + 15 * S); p.f(gr + 'V' + n1(gy + 4) + 'Z', {v: [G.rail + 6 * S, gy, [[0, T[1]], [1, T[2]]]]});
  if (cr) p.f(railway_pg([[cr - 32 * S, ty(cr) + 10 * S], [cr + 27 * S, ty(cr) + 10 * S], [cr + 36 * S, gy + 2], [cr - 40 * S, gy + 2]]), C.path);
  // the layout's board, its shadow on the table, the planks
  p.f(railway_r(-40, gy, W + 80, 13 * S), C.wd[0]);
  p.f(railway_r(-40, gy + 13 * S, W + 80, H), {v: [gy + 13 * S, H, [[0, C.wd[2]], [0.35, C.wd[1]], [1, C.wd[1]]]]}); ln = ''; k = (H - gy - 13 * S) / 2; ln = seg(-40, gy + 13 * S + k, W + 40, gy + 13 * S + k); [0.09, 0.31, 0.58, 0.77].forEach(function (f, j) { x = f * W; ln += seg(x, gy + 13 * S + (j % 2) * k, x, gy + 13 * S + (j % 2 + 1) * k); }); p.s(ln, C.wd[2], 1.3 * S);
  // the control box: a dial, two bulbs, a knob and the red lever; its cable runs back under the board
  var cb = G.box; p.g('translate(' + PT(cb[0], cb[1]) + ') scale(' + n1(cb[2] * 100) / 100 + ')', function () {
    p.f(railway_e(84, 82, 96, 9), C.shadow).s('M160 60Q196 60 204 34', C.ctlDk, 5).f('M4 84V22Q4 12 14 10L22 2Q24 0 28 0H140Q144 0 146 2L154 10Q164 12 164 22V84Z', C.ctlDk).f('M10 20L24 2H144L158 20Z', C.ctlHi).f(railway_rr(4, 18, 160, 70, 9), {v: [18, 86, [[0, C.ctlHi], [0.12, C.ctl], [1, C.ctlDk]]]});
    p.f(railway_c(40, 52, 25), C.brassDk).f(railway_c(40, 52, 23), C.brass).f(railway_c(40, 52, 19.5), C.face).s('M26 58A15.5 15.5 0 0 1 32 39.4', C.grn, 4).s('M34 38A15.5 15.5 0 0 1 50 40', C.brass, 4).s('M52 42A15.5 15.5 0 0 1 54.6 57', C.red, 4); if (still) p.s('M40 52L30 43', '#26324C', 2.4); p.f(railway_c(40, 52, 3), '#26324C');
    p.f(railway_rr(82, 28, 30, 50, 8), C.ctlDk).f(railway_rr(94, 32, 6, 42, 3), '#0E1220'); [[134, 36], [134, 60]].forEach(function (q, j) { p.f(railway_c(q[0], q[1], 9.5), C.brassDk).f(railway_c(q[0], q[1], 7), j ? (dk ? '#1C6A48' : '#2B8A56') : (still ? '#FF6A58' : '#8E2A30')).f(railway_c(q[0] - 2.4, q[1] - 2.6, 1.8), '#FFFFFF', 0.8); });
    if (still) p.g('translate(97 56) rotate(-24)', function () { p.parts(railway_lever(C)); }); });
  near.raw = p.out();
  return {sky: 'linear-gradient(180deg,' + C.wall + ' 0%,' + C.wall + ' 100%)', far: far, mid: mid, near: near};
};
