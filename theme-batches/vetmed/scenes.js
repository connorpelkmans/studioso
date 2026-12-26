// -- batch vetmed
// ---------- a hand: shapes are given as points and drawn as one smooth line; a point marked * is a sharp corner ----------
function vetmed_p(s) { return s.trim().split(/\s*,\s*/).map(function (q) { var a = q.split(/\s+/), k = /\*$/.test(a[1]) ? 1 : 0; return [parseFloat(a[0]), parseFloat(a[1]), k]; }); }
// numbers as short as they go: whole px in big shapes, tenths in small ones, each step told from the last point
function vetmed_num(a, f) { return a.map(function (v) { return String(Math.round(v * f) / f).replace(/^(-?)0\./, '$1.'); }).join(' ').replace(/ -/g, '-'); }
function vetmed_pen(x, y, f) { var r = function (v) { return Math.round(v * f) / f; }, X = r(x), Y = r(y), o = {d: 'M' + vetmed_num([X, Y], f), to: function (k, a) { var i, b = []; for (i = 0; i < a.length; i += 2) b.push(a[i] - X, a[i + 1] - Y); X = r(a[a.length - 2]); Y = r(a[a.length - 1]); o.d += k + vetmed_num(b, f); return o; }}; return o; }
function vetmed_line(p, shut) { var n = p.length, m = shut ? n : n - 1, i, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (i = 0; i < n; i++) { x0 = Math.min(x0, p[i][0]); x1 = Math.max(x1, p[i][0]); y0 = Math.min(y0, p[i][1]); y1 = Math.max(y1, p[i][1]); }
  var P = vetmed_pen(p[0][0], p[0][1], Math.max(x1 - x0, y1 - y0) > 80 ? 1 : 10);
  for (i = 0; i < m; i++) { var a = p[shut ? (i - 1 + n) % n : Math.max(0, i - 1)], b = p[i], c = p[(i + 1) % n], e = p[shut ? (i + 2) % n : Math.min(n - 1, i + 2)];
    if (b[2] && c[2]) { P.to('l', [c[0], c[1]]); continue; }
    var c1 = b[2] ? [b[0] + (c[0] - b[0]) * 0.25, b[1] + (c[1] - b[1]) * 0.25] : [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6];
    var c2 = c[2] ? [c[0] + (b[0] - c[0]) * 0.25, c[1] + (b[1] - c[1]) * 0.25] : [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6];
    P.to('c', [c1[0], c1[1], c2[0], c2[1], c[0], c[1]]); }
  return P.d + (shut ? 'Z' : ' '); }
function vetmed_b(s) { return vetmed_line(typeof s === 'string' ? vetmed_p(s) : s, true); }
function vetmed_o(s) { return vetmed_line(typeof s === 'string' ? vetmed_p(s) : s, false); }
function vetmed_e(x, y, rx, ry, a) { if (rx <= 0 || ry <= 0) return ''; var c = Math.cos((a || 0) * Math.PI / 180) * rx, s = Math.sin((a || 0) * Math.PI / 180) * rx, N = function (l) { return vetmed_num(l, 10); };
  return 'M' + N([x - c, y - s]) + 'a' + N([rx, ry, a || 0]) + ' 1 1 ' + N([2 * c, 2 * s]) + 'a' + N([rx, ry, a || 0]) + ' 1 1 ' + N([-2 * c, -2 * s]) + 'Z'; }
// a ring: the inner edge is wound the other way, so it is a hole
function vetmed_ps(list) { var o = '', d = '', c = null; list.forEach(function (f) { if (!f[0]) return; if (f[1] !== c) { if (d) o += '<path d="' + d + '" fill="' + c + '"/>'; d = ''; c = f[1]; } d += f[0]; }); return o + (d ? '<path d="' + d + '" fill="' + c + '"/>' : ''); }
function vetmed_g(x, y, s, svg) { return '<g transform="translate(' + PT(x, y) + ')' + (s !== 1 ? ' scale(' + (+s.toFixed(3)) + ')' : '') + '">' + svg + '</g>'; }
function vetmed_st(d, c, w) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
// the clinic's colours, by day and by night
var vetmed_INK = {
  L: {wall0: '#E3F2D0', wall1: '#D3EABA', low: '#9FD07C', rail: '#F6FBEF', fl0: '#D5E3C0', fl1: '#C2D6AA', tile: '#BDD3A6', sun: '#FFFCE8',
    sky0: '#8FD0F4', sky1: '#E4F5FC', disc: '#FFF3C4', cloud: '#FFFFFF', hillF: '#A9D68A', hill: '#86C665', field: '#6CB44F', fieldDk: '#57A03D', tree: '#4B9A3E', treeDk: '#3A8232', fence: '#FFFFFF', wool: '#FFFFFF', woolDk: '#DDE8E6', face: '#4B5563', frame: '#DDA05E', frameDk: '#B97B3F',
    cab: '#6FAE55', cabDk: '#7BBA61', cabLn: '#69A84F', kick: '#3F7433', knob: '#FFD15C', top: '#DB9B58', topDk: '#A96C35', glass: '#DFF2F5', shelf: '#FFFFFF',
    yel: '#FFC94D', yelDk: '#E2A42F', cor: '#F9806A', corDk: '#DB5F4B', grn: '#6FB650', grnDk: '#4F9A3A', aqua: '#74C3DD', aquaDk: '#4FA3C1', white: '#FFFFFF', whiteDk: '#D5E2CC', inside: '#2F4650', bars: '#F4F8F2', cat: '#97A3AE', catDk: '#6E7C89', metal: '#C6D3CF', metalDk: '#A9BAB4',
    leaf: '#48A24E', leafDk: '#2F7E3D', dog: '#F6BD6A', dogDk: '#E3A24C', ear: '#C98440', nose: '#3F4650', coneIn: '#D9EFF8', coneSh: '#B3D8E8', cone: '#F0FAFE', coneO: 0.4, coneEdge: '#79ACC4', seam: '#A9CDDC', paper: '#FFFFFF', ink: '#B9D4A7', shade: '#5E8A48', shadeO: 0.42, cord: '#9DB58C', bulb: '#FFF3C4', roof: '#F0745C', roofDk: '#DB5C46', barn: '#FFFFFF', barnDk: '#E3EDE0', barnIn: '#7C8E88', barnWin: '#BFE3EE', pony: '#BE8450', ponyDk: '#945E36', mane: '#4A352A', back: '#C9E4AF', backDk: '#A7CC87', steel: '#D3DFDD', steelDk: '#A9BBB9', warm: '#A9DB88', body: '#8FD3E8', bone: '#FFFFFF', tint: '#E9F6DC', tintK: 0.14, cream: '#FFF6DC', creamDk: '#EFE3BE', tube: '#5B6A78', wallSh: '#BFDEA3', lowSh: '#8AC169', grout: '#B4DD94', flAlt: '#CBDCB5', sunO: 0.5, sunC: 0.3, frameLt: '#EDBE84', topLt: '#EDBC80', topLn: '#C48545', cabSh: '#4F8A3A', uni: '#FCFEFA', uniDk: '#EFF6E7', uniLn: '#E1EDD7', uniSh: '#D3E4C3', treeLt: '#6DB553', corLt: '#FFA592', yelLt: '#FFE08F', leafLt: '#74C06A', matL: '#8CCB68', mat: '#5FA845', matDk: '#458A33', blk: '#2F3140', blk2: '#434659', blkHi: '#6E7388', rust: '#CB7A3E', rustDk: '#A65B2B', rustHi: '#E29A5F', wht: '#FFFFFF', whtSh: '#D8E0E8', whtDk: '#B4BFCB', nz: '#23242E', eye: '#6E3F22', hen: '#FFFFFF', henSh: '#D3DEE2', henBk: '#3A3D4A', comb: '#E5533F', ponyLt: '#D79F68', coneLt: '#F1FAFD', wall: '#CFE8B4', clothLn: '#FFFFFF'},
  D: {wall0: '#121E36', wall1: '#172641', low: '#17344E', rail: '#35496A', fl0: '#152449', fl1: '#121E3C', tile: '#1F3160', sun: '#FFE2A0',
    sky0: '#131F4A', sky1: '#24377A', disc: '#FBF1CF', cloud: '#30427F', hillF: '#1F3D5C', hill: '#1D4A54', field: '#1D5650', fieldDk: '#194A47', tree: '#123A40', treeDk: '#0F3138', fence: '#5B7399', wool: '#C4D0E2', woolDk: '#95A5C0', face: '#1B2440', frame: '#6A5A5C', frameDk: '#4A4149',
    cab: '#1B3E57', cabDk: '#224A64', cabLn: '#1A3B53', kick: '#0F2338', knob: '#F3C35A', top: '#8A6448', topDk: '#5B4238', glass: '#2B4A6C', shelf: '#435B80',
    yel: '#F3C35A', yelDk: '#D9A23E', cor: '#EE7F6C', corDk: '#D0644F', grn: '#5FA856', grnDk: '#4B8F48', aqua: '#5FA9C6', aquaDk: '#4A8FAE', white: '#CBD6E5', whiteDk: '#A1B1C9', inside: '#14203A', bars: '#C9D5E6', cat: '#7C8CA6', catDk: '#66768F', metal: '#7489A8', metalDk: '#5C7090',
    leaf: '#3F9A62', leafDk: '#2F7F52', dog: '#EDB062', dogDk: '#CE9047', ear: '#B0723A', nose: '#252C3A', coneIn: '#B4C9D2', coneSh: '#7F9FB9', cone: '#E8F2F6', coneO: 0.26, coneEdge: '#DCEBF0', seam: '#9CC1D6', paper: '#AEBBD0', ink: '#7F97B4', shade: '#0C1530', shadeO: 0.35, cord: '#5A7396', bulb: '#FFF0C0', roof: '#A24A4E', roofDk: '#823A42', barn: '#8C9FBE', barnDk: '#7388AA', barnIn: '#26385A', barnWin: '#FFD98A', pony: '#7C5F5A', ponyDk: '#5E4648', mane: '#2C2836', back: '#203252', backDk: '#182842', steel: '#BCC9DB', steelDk: '#93A4BF', warm: '#FFE3A0', body: '#4A8FAE', bone: '#E6EEF8', tint: '#1C2D4C', tintK: 0.24, cream: '#D9DCE0', creamDk: '#B9C0CC', tube: '#A9BAD2', wallSh: '#0E182D', lowSh: '#112840', grout: '#1E3F5B', flAlt: '#19294F', sunO: 0, sunC: 0, frameLt: '#86706A', topLt: '#B5855A', topLn: '#6E4F3E', cabSh: '#142F47', uni: '#2F4568', uniDk: '#283C5E', uniLn: '#354C72', uniSh: '#22345A', treeLt: '#1B4D52', corLt: '#FFA08C', yelLt: '#FFDD8F', leafLt: '#58B277', matL: '#A6D67A', mat: '#6FB653', matDk: '#3F8245', blk: '#20212F', blk2: '#38384C', blkHi: '#A08E7C', rust: '#CE7D42', rustDk: '#98552F', rustHi: '#F0AE6B', wht: '#FFF6E4', whtSh: '#C3C3D2', whtDk: '#8F93AC', nz: '#171822', eye: '#7A4826', hen: '#D5DEEC', henSh: '#9DADC8', henBk: '#1C2238', comb: '#C2574C', ponyLt: '#94746A', coneLt: '#FDF1D3', wall: '#172641', clothLn: '#DDE5F0', pool1: '#213565', pool2: '#2C4478'}};
// the exam table at night, right under the lamp
var vetmed_LIT = Object.assign({}, vetmed_INK.D, {top: '#D79B62', topDk: '#95613F', topLt: '#FFD594', topLn: '#B87F4C', steel: '#A9B8D0', steelDk: '#7F91B0', white: '#FFF3DC', whiteDk: '#C9C6D2', cor: '#F98B77', corDk: '#C9604F'});
// where things stand
function vetmed_geo(W, H) {
  if (H > W) { var u = Math.min(W / 390, H / 844); return {ph: true, u: u, fl: H * 0.815, ct: H * 0.605, rail: H * 0.52, c0: -20, c1: W * 0.455, win: [W * 0.065, H * 0.075, W * 0.485, H * 0.225], shelf: [W * 0.615, H * 0.066, W * 0.335, H * 0.262], unit: null, chart: [W * 0.05, H * 0.355, 0.6],
    lamp: null, sink: null, plant: [W * 0.075, 0.6], crate: [W * 0.262, 0.74], hen: [W * 0.4, 0.62], hooks: null, stool: null, table: [W * 0.685, H * 0.765, 0.62, 440], dog: 0.56, foot: H * 0.945}; }
  var s = Math.min(W / 1280, H / 800);
  return {ph: false, u: s, fl: H * 0.865, ct: H * 0.59, rail: H * 0.5, c0: -40, c1: W * 0.735, win: [W * 0.041, H * 0.082, W * 0.262, H * 0.346], shelf: [W * 0.492, H * 0.082, W * 0.2, H * 0.38], unit: [W * 0.733, H * 0.13, W * 0.252], chart: [W * 0.334, H * 0.115, 1.02],
    lamp: [W * 0.785, H * 0.08, 0.92], sink: [W * 0.15, 1], plant: [W * 0.04, 0.95], crate: [W * 0.272, 1], hen: [W * 0.196, 0.92], scope: [W * 0.378, 1], scales: [W * 0.452, 1], hooks: [W * 0.522, W * 0.645, 1], stool: [W * 0.4, H * 0.968, 1], table: [W * 0.79, H * 0.765, 1.06, 424], dog: 0.86, foot: H * 0.968};
}
// a pen for small things: shapes given from a thing's own foot (x, y), at its own size k
function vetmed_at(x, y, k) { return {q: function (a, b, w, h, r) { return r ? rrect(x + a * k, y + b * k, w * k, h * k, r * k) : rect(x + a * k, y + b * k, w * k, h * k); }, e: function (a, b, m, n, t) { return vetmed_e(x + a * k, y + b * k, m * k, (n || m) * k, t); },
  b: function (s) { return vetmed_b(vetmed_p(s).map(function (p) { return [x + p[0] * k, y + p[1] * k, p[2]]; })); }, o: function (s) { return vetmed_o(vetmed_p(s).map(function (p) { return [x + p[0] * k, y + p[1] * k, p[2]]; })); }}; }
function vetmed_pale(C, to, k) { var o = {}, q; for (q in C) o[q] = typeof C[q] === 'string' && C[q].charAt(0) === '#' ? mix(C[q], to, k) : C[q]; return o; }
// ---- the farm outside: sheep (grazing, looking up, lying down), a pony, a barn
function vetmed_sheep(A, C, kind) { var wool = A.e(2, -14, 15, 9) + A.e(-7, -18, 7, 6) + A.e(3, -20, 8, 6) + A.e(12, -17, 7, 6);
  if (kind === 2) return [[A.e(1, -8, 16, 8) + A.e(-6, -12, 7, 5) + A.e(5, -13, 8, 5), C.wool], [A.b('-14 -5*,-4 -4,6 -4,16 -5*,12 0*,-10 0*'), C.woolDk], [A.b('14 -13,19 -18,25 -15,25 -11,19 -9'), C.face]];
  var L = [[A.q(-9, -8, 3, 8) + A.q(-4, -8, 3, 8) + A.q(6, -8, 3, 8) + A.q(11, -8, 3, 8), C.face], [wool, C.wool], [A.b('-11 -9*,-4 -8,6 -8,16 -10*,12 -5,2 -4.6,-7 -5'), C.woolDk]];
  return L.concat(kind === 1 ? [[A.b('15 -20,18 -28,24 -28,31 -24,30 -20,23 -18'), C.face], [A.e(17.5, -26, 4, 1.9, 20), C.woolDk]] : [[A.b('-12 -17,-17 -14,-21 -6,-19 -3,-15 -4,-10 -11'), C.face], [A.e(-9, -16.5, 4.4, 2, 24), C.woolDk]]); }
function vetmed_pony(A, C) { return [[A.b('24 -34,34 -30,37 -16,33 -6,30 -18,24 -26'), C.mane], [A.b('-15 -26*,-13 0*,-8 0*,-8 -24*') + A.b('15 -28*,18 -12,16 0*,21 0*,23 -14,24 -28*'), C.ponyDk],
  [A.b('-22 -30,-16 -40,-6 -40,8 -39,20 -40,27 -32,25 -22*,24 -13,26 0*,21 0*,19 -14,14 -20*,2 -18,-9 -19*,-12 -12,-12 0*,-17 0*,-18 -14,-22 -22'), C.pony], [A.b('-22 -61*,-20 -69*,-17.4 -66,-17.6 -59*'), C.ponyDk], [A.b('-12 -26*,-22 -28*,-24 -41,-27 -47,-33 -43.6,-39 -40.6,-42 -42.4,-42.4 -46.4,-37 -53,-30.6 -61,-27 -63.4*,-26 -70.4*,-22.6 -67,-21.4 -62,-17 -57,-8 -40*'), C.pony],
  [A.b('-21 -29,-10 -26,6 -27,20 -29,25 -27*,24.6 -20*,20 -14,14 -20*,2 -18,-9 -19*,-13 -21,-19 -23'), C.ponyDk], [A.b('-14 -38,0 -38,16 -38.6,24 -35,14 -35.6,-2 -34.6') + A.b('-38 -51.4,-32 -59.6*,-31.6 -56,-36 -49.6'), C.ponyLt], [A.b('-42.4 -46.4,-39 -50.6*,-35.6 -47.6,-35.4 -42.4*,-39 -40.6,-42 -42.4'), C.ponyDk],
  [A.b('-21.6 -63*,-15 -59,-8 -48,-2 -39.6*,-11 -41,-16 -50,-21 -58*') + A.b('-27 -64*,-22 -64*,-24.6 -59,-29.4 -57.4*,-28.6 -61') + A.e(-29, -54.4, 1.3, 1.5) + A.e(-40.2, -45, 0.8, 1), C.mane], [A.q(-17, -3, 5, 3) + A.q(21, -3, 5, 3) + A.q(-13, -3, 5, 3) + A.q(16, -3, 5, 3), C.mane]]; }
function vetmed_barn(A, C) { return [[A.b('-34 0*,-34 -25*,-20 -47*,-3 -23*,-6 0*'), C.barn], [A.q(-6, -25, 42, 25), C.barnDk], [A.b('-39 -23*,-20 -49*,-17 -45*,-36 -20*'), C.roof], [A.b('-20 -49*,24 -49*,40 -23*,-4 -23*'), C.roofDk], [A.q(-6, -25, 42, 4) + A.q(-6, -25, 3, 25), C.woolDk], [A.b('4 -45*,8 -45*,-1 -27*,-5 -27*') + A.b('15 -45*,19 -45*,12 -27*,8 -27*') + A.b('26 -45*,29 -45*,26 -27*,22 -27*'), C.roof], [A.q(-27, -17, 14, 17), C.barnIn], [A.q(-28.5, -19, 17, 2.4) + A.q(-28.5, -19, 2, 19) + A.q(-13.5, -19, 2, 19), C.barnDk], [A.q(-23.5, -30, 7, 6) + A.q(4, -17, 7, 7) + A.q(20, -17, 7, 7), C.barnWin]]; }
// the parts of the view that move when the scene is alive: a cloud, and the pony's tail behind its fence
function vetmed_cloud(w, h, C) { var A = vetmed_at(0.2 * w, 0.22 * h, w / 335); return [[A.e(0, 0, 34, 9) + A.e(-11, -8, 13, 12) + A.e(8, -11, 17, 15), C.cloud]]; }
function vetmed_yard(w, h, C) { var k = w / 335, i, fn = '', y0 = h * 0.92, sp = 30 * k; for (i = 0; i < w / sp + 1; i++) fn += rect(i * sp + 4, y0 - 15 * k, 4 * k, 40 * k); fn += rect(-6, y0 - 9 * k, w + 12, 3.4 * k) + rect(-6, y0 + 2 * k, w + 12, 3.4 * k);
  return vetmed_pony(vetmed_at(0.25 * w, 0.985 * h, 1.62 * k), C).concat([[vetmed_b(vetmed_p('-4 95,40 94,104 95*,104 104*,-4 104*').map(function (p) { return [p[0] / 100 * w, p[1] / 100 * h, p[2]]; })), C.fieldDk], [fn, C.fence]]); }
function vetmed_view(w, h, C, dk, ph) { var P = function (s) { return vetmed_b(vetmed_p(s).map(function (p) { return [p[0] / 100 * w, p[1] / 100 * h, p[2]]; })); }, k = w / 335, F = [], id = 'vetmedSky' + (dk ? 'D' : 'L'), at = function (x, y, s) { return vetmed_at(x * w, y * h, s * k); }, A;
  if (dk) { var st = ''; [[8, 12], [17, 34], [27, 8], [36, 24], [47, 12], [58, 30], [66, 8], [91, 34], [95, 10], [12, 46], [44, 38], [70, 27]].forEach(function (q, j) { var m = (j % 3 ? 1 : 1.5) * (ph ? 0.8 : 1); st += vetmed_e(q[0] / 100 * w, q[1] / 100 * h, m, m); }); F.push([st, '#E8EEFB']); }
  F.push([at(0.8, 0.17, 1).e(0, 0, 24), C.disc]);
  if (!ANIM) F = F.concat(vetmed_cloud(w, h, C));
  F.push([P('-4 58,14 49,34 53,56 45,80 51,104 44*,104 104*,-4 104*'), C.hillF], [P('-4 63,20 60,46 64,72 56,104 60*,104 104*,-4 104*'), C.hill]);
  A = at(0.09, 0.64, 1); F.push([A.q(-2.5, -14, 5, 16), C.treeDk], [A.e(0, -31, 18, 21), C.treeDk], [A.e(-2, -33, 15.6, 18.4), C.tree], [A.e(-6, -39, 7, 7.4) + A.e(3, -27, 4.6, 4), C.treeLt]); A = at(0.17, 0.63, 0.8); F.push([A.q(-2, -10, 4, 12), C.treeDk], [A.e(0, -24, 9, 19), C.treeDk], [A.e(-1.6, -25, 6.6, 16), C.tree]);
  F = F.concat(vetmed_barn(at(ph ? 0.65 : 0.635, 0.65, ph ? 1.05 : 0.95), C)); A = at(0.8, 0.615, 1); F.push([A.q(-2, -10, 4, 12), C.treeDk], [A.e(-7, -20, 11, 11) + A.e(6, -24, 13, 14) + A.e(15, -16, 9, 9), C.treeDk], [A.e(-8, -21.6, 9, 9) + A.e(5, -26, 11, 11.6) + A.e(14, -17.6, 7, 7), C.tree], [A.e(1, -30, 5.4, 5) + A.e(-10, -24, 4, 3.6), C.treeLt]);
  F.push([P('-4 65.5,18 62.4*,44 66.6*,40 68,16 64.6,-4 68'), C.hillF], [P('-4 70,26 66,60 69,104 64*,104 104*,-4 104*'), C.field], [P('104 72,72 75.6,46 80*,70 78.4,104 77*') + P('-4 84,24 81.4,52 85*,24 84.4,-4 88*'), C.hill]);
  F = F.concat(vetmed_sheep(at(0.385, 0.7, 0.62), C, 1), vetmed_sheep(at(0.65, 0.775, 0.72), C, 2), vetmed_sheep(at(0.86, 0.83, 1.05), C, 0));
  if (!ANIM) F = F.concat(vetmed_yard(w, h, C));
  return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + C.sky0 + '"/><stop offset=".55" stop-color="' + C.sky1 + '"/></linearGradient></defs><path d="' + rect(0, 0, w, h) + '" fill="url(#' + id + ')"/>' + vetmed_ps(F); }
// ---- what's on the shelves: each thing has a width and is drawn from the middle of its foot
function vetmed_pts(a) { return a.map(function (p) { return n1(p[0]) + ' ' + n1(p[1]) + (p[2] ? '*' : ''); }).join(','); }
function vetmed_sc(s, k, dy) { return vetmed_pts(vetmed_p(s).map(function (p) { return [p[0] * k, p[1] * k + dy, p[2]]; })); }
var vetmed_it = {
  jar: function (w, h, f, l, lv) { return {w: w, d: function (A, C) { return [[A.q(-w / 2, -h, w, h, 5), C.glass], [A.q(-w / 2 + 3, -h * lv, w - 6, h * lv - 3, 3), C[f]], [A.q(-w / 2 + 3, -h * lv, w - 6, 4), C[f + 'Dk']], [A.q(-w / 2 + 4, -h + 5, 3.4, h - 12, 1.7), C.white], [A.q(-w / 2 - 1, -h - 7, w + 2, 9, 3), C[l]], [A.q(-w / 2 + 1, -h - 1, w - 1, 3, 1), C[l + 'Dk']]]; }}; },
  bottle: function (w, h, f, l) { return {w: w, d: function (A, C) { return [[A.b(vetmed_pts([[-w / 2, 0, 1], [-w / 2, -h * 0.62], [-w * 0.2, -h * 0.8], [-w * 0.2, -h, 1], [w * 0.2, -h, 1], [w * 0.2, -h * 0.8], [w / 2, -h * 0.62], [w / 2, 0, 1]])), C[f]], [A.b(vetmed_pts([[w * 0.2, 0, 1], [w * 0.2, -h * 0.66, 1], [w * 0.38, -h * 0.7], [w / 2, -h * 0.62], [w / 2, 0, 1]])), C[f + 'Dk']], [A.q(-w * 0.27, -h - 6, w * 0.54, 8, 2), C[l]], [A.q(-w / 2, -h * 0.5, w, h * 0.3), f === 'white' ? C.grn : C.white]]; }}; },
  spray: function (f) { return {w: 26, d: function (A, C) { return [[A.b('-10 0*,-10 -26,-4 -36*,4 -36*,10 -26,10 0*'), C[f]], [A.q(-10, -20, 20, 11), C.white], [A.b('-5 -36*,-5 -45*,-15 -46*,-15 -51*,6 -51*,9 -45*,4 -44*,4 -36*'), C.metalDk]]; }}; },
  box: function (w, h, f, tag) { return {w: w, d: function (A, C) { return [[A.q(-w / 2, -h, w, h, 2), C[f]], [A.q(w / 2 - 6, -h, 6, h, 2) + A.q(-w / 2, -h * 0.72, w, 2.4), C[f + 'Dk']], [A.q(-w / 2 - 1.5, -h, w + 3, h * 0.24, 2), C[f + 'Dk']], [tag ? A.q(-w * 0.24, -h * 0.56, w * 0.48, h * 0.3, 2) : '', C.white]]; }}; },
  towels: function (w, cs) { return {w: w, d: function (A, C) { var L = []; cs.forEach(function (c, i) { var v = w - (i * 37 % 3) * 3, y = -11 * (i + 1); L.push([A.q(-v / 2, y, v, 10.6, 4.5), C[c]], [A.q(-v / 2 + 4, y + 7.4, v - 5, 3, 1.4), C[c + 'Dk']], [A.q(-v / 2 + 9, y + 1, 3, 6), c === 'white' ? C.aqua : C.white]); }); return L; }}; },
  rolls: function (cs, r) { var n = Math.min(2, cs.length); return {w: n * 2 * r, d: function (A, C) { var L = []; cs.forEach(function (c, i) { var x = i < 2 ? (i - (n - 1) / 2) * 2 * r : 0, y = i < 2 ? -r : -r * 2.73; L.push([A.e(x, y, r), C[c]], [A.e(x, y, r * 0.56), C[c + 'Dk']], [A.e(x, y, r * 0.28), C.white]); }); return L; }}; },
  bag: function (w, h, f, pet) { return {w: w, d: function (A, C) { return [[A.b(vetmed_pts([[-0.46 * w, 0, 1], [-0.5 * w, -h * 0.35], [-0.44 * w, -h * 0.86, 1], [-0.47 * w, -h, 1], [0.47 * w, -h, 1], [0.44 * w, -h * 0.86, 1], [0.5 * w, -h * 0.35], [0.46 * w, 0, 1]])), C[f]], [A.b(vetmed_pts([[0.3 * w, 0, 1], [0.36 * w, -h * 0.4], [0.32 * w, -h * 0.86, 1], [0.44 * w, -h * 0.86, 1], [0.5 * w, -h * 0.35], [0.46 * w, 0, 1]])) + A.q(-w * 0.45, -h * 0.9, w * 0.9, h * 0.05), C[f + 'Dk']], [A.q(-w * 0.44, -h * 0.13, w * 0.88, h * 0.045), C.white], [A.e(0, -h * 0.48, w * 0.33), C.white]].concat(pet(function (s) { return A.b(vetmed_sc(s, w / 60, -h * 0.45)); }, C)); }}; },
  files: function (fs) { var t = fs.reduce(function (a, f) { return a + f[0]; }, 0); return {w: t, d: function (A, C) { var L = [], x = -t / 2; fs.forEach(function (f) { L.push([A.q(x + 0.5, -f[1], f[0] - 1, f[1], 1.5), C[f[2]]], [A.q(x + f[0] * 0.24, -f[1] * 0.8, f[0] * 0.52, f[1] * 0.26, 1), f[2] === 'white' ? C.aqua : C.white]); x += f[0]; }); return L; }}; },
  bowls: function (cs) { return {w: 40, d: function (A, C) { return cs.map(function (c, i) { var y = -i * 7; return [A.b(vetmed_pts([[-14, y, 1], [-20, y - 13, 1], [20, y - 13, 1], [14, y, 1]])), C[c]]; }); }}; },
  basket: function (w, h, f) { return {w: w, d: function (A, C) { return [[A.e(-w * 0.26, -h - 3, 8), C.yel], [A.e(-w * 0.02, -h - 5, 9), C.cor], [A.e(w * 0.26, -h - 2, 8), C.grn], [A.b(vetmed_pts([[-w / 2, -h, 1], [w / 2, -h, 1], [w * 0.42, 0, 1], [-w * 0.42, 0, 1]])), C[f]], [A.q(-w / 2 - 2, -h - 1, w + 4, 7, 3), C[f + 'Dk']]]; }}; },
  cup: function (f) { return {w: 22, d: function (A, C) { return [[A.q(-7, -40, 3, 24, 1.5) + A.q(4, -36, 3, 20, 1.5), C.metalDk], [A.q(-2, -44, 3.4, 28, 1.7), C.yelDk], [A.q(-10, -22, 20, 22, 3), C[f]], [A.q(-10, -8, 20, 4), C.white]]; }}; },
  fern: function () { return {w: 38, d: function (A, C) { return [[A.b('0 -16*,-12 -22,-22 -16,-24 -6*,-16 -14,-4 -14*') + A.b('0 -16*,-6 -30,-16 -34*,-8 -36,2 -28,4 -16*'), C.leafDk], [A.b('0 -16*,2 -32,12 -40*,12 -30,5 -16*') + A.b('0 -16*,12 -24,22 -20,25 -9*,17 -16,5 -14*'), C.leaf], [A.b('-11 -17*,11 -17*,8 0*,-8 0*'), C.white], [A.q(-12, -20, 24, 5, 2), C.whiteDk]]; }}; }
};
// the rabbit on the food bag (drawn about 0,0; 26 wide)
function vetmed_bunHead(B, C) { return [[B('-7 -3,-9 -16,-5 -18,-2 -5') + B('7 -3,9 -16,5 -18,2 -5'), C.catDk], [B('-9 2,-6 -6,0 -7,6 -6,9 2,5 10,-5 10'), C.cat], [B('-2 3*,2 3*,0 5*') + B('-6 -1,-5 -2.4,-4 -1,-5 .4') + B('4 -1,5 -2.4,6 -1,5 .4'), C.nose]]; }
// a run of things on a shelf between x0 and x1, uneven gaps; whatever has no room is left out
function vetmed_row(x0, x1, y, k, things, C, gaps) { var L = [], t = 0, i, x, g, use = []; for (i = 0; i < things.length; i++) { if (t + things[i].w * k + 4 * k * use.length > x1 - x0) break; t += things[i].w * k; use.push(things[i]); }
  g = use.map(function (q, j) { return (gaps && gaps[j]) || 1; }); g.pop(); var sum = g.reduce(function (a, b) { return a + b; }, 0) || 1, room = Math.min(x1 - x0 - t, 34 * k * use.length); x = x0 + (x1 - x0 - t - room) / 2;
  use.forEach(function (q, j) { L = L.concat(q.d(vetmed_at(x + q.w * k / 2, y, k), C)); x += q.w * k + (j < g.length ? room * g[j] / sum : 0); }); return L; }
function vetmed_rows(ph) { var t = vetmed_it; return ph ? [
    [t.jar(26, 34, 'cream', 'cor', 0.7), t.bottle(16, 38, 'aqua', 'white'), t.box(38, 26, 'yel', 1), t.fern()], [t.towels(44, ['cor', 'white', 'grn']), t.spray('grn'), t.rolls(['aqua', 'cor', 'yel'], 8.5)],
    [t.files([[10, 44, 'cor'], [12, 40, 'white'], [9, 46, 'grn'], [11, 42, 'aqua']]), t.jar(24, 30, 'dog', 'yel', 0.75), t.bottle(18, 34, 'white', 'cor')]] : [
    [t.jar(34, 42, 'cream', 'cor', 0.72), t.bottle(20, 46, 'aqua', 'white'), t.bottle(16, 34, 'cor', 'white'), t.box(56, 30, 'yel', 1), t.rolls(['white', 'aqua', 'cor'], 9), t.fern()],
    [t.towels(58, ['cor', 'white', 'yel', 'white']), t.spray('grn'), t.jar(26, 32, 'dog', 'yel', 0.75), t.box(34, 40, 'aqua', 1), t.bottle(24, 50, 'white', 'grn'), t.bottle(17, 38, 'yel', 'white')],
    [t.files([[12, 52, 'grn'], [10, 48, 'cor'], [13, 55, 'white'], [11, 50, 'yel'], [12, 46, 'aqua'], [9, 53, 'grn']]), t.cup('cor'), t.jar(30, 40, 'aqua', 'white', 0.5), t.rolls(['grn', 'yel'], 10)],
    [t.basket(62, 30, 'aqua'), t.bottle(22, 40, 'cor', 'white'), t.towels(54, ['grn', 'white', 'aqua']), t.box(34, 28, 'yel')]]; }
// the open shelves
function vetmed_shelves(b, u, k, C, rows, ys) { var x = b[0], y = b[1], w = b[2], h = b[3], f = 7 * u, L = [[rrect(x, y, w, h, 4 * u), C.back]], yy;
  ys.forEach(function (t, j) { yy = y + (h - f) * t; L = L.concat(vetmed_row(x + f + 5 * u, x + w - f - 5 * u, yy, k, rows[j] || [], C, [[1.4, 0.6, 1, 0.7, 1.5], [0.8, 1.3, 1, 0.6, 1.2], [1.2, 0.8, 1.4, 0.9], [1, 1.2, 2.6, 1.1]][j % 4])); L.push([rect(x, yy + f, w, (j < ys.length - 1 ? 9 : 0) * u), C.backDk], [rect(x, yy, w, f), C.shelf], [rect(x, yy + f - 1.6 * u, w, 1.8 * u), C.uniLn]); });
  L.unshift([rrect(x + 10 * u, y + 8 * u, w, h + 4 * u, 4 * u), C.wallSh]); L.splice(2, 0, [rect(x, y, w, 15 * u) + rect(x, y, 13 * u, h), C.backDk]); L.push([rect(x, y, f, h) + rect(x + w - f, y, f, h) + rect(x - 3 * u, y - 2 * u, w + 6 * u, f), C.shelf], [rect(x + w - 2 * u, y + 5 * u, 2 * u, h - 5 * u), C.uniLn]); return L; }
// a dog's skeleton, side on (150 x 100): neck of seven bones, ribs, shoulder blade, elbow, wrist; hip, knee, hock
function vetmed_chart(C) { var b = vetmed_b, o = vetmed_o, S = function (d, w, da) { return '<path d="' + d + '" fill="none" stroke="' + C.bone + '" stroke-width="' + w + '" stroke-linecap="' + (da ? 'butt' : 'round') + '" stroke-linejoin="round"' + (da ? ' stroke-dasharray="' + da + '"' : '') + '/>'; }, rb = '', i;
  for (i = 0; i < 8; i++) { var x = 62 + i * 3.6, l = 23 - Math.abs(i - 2.5) * 1.6; rb += o([[x, 39], [x + 4, 39 + l * 0.5], [x - 1.5, 39 + l]]); }
  return vetmed_ps([[rrect(0, 0, 174, 138, 4), C.paper], [rrect(14, 11, 74, 7, 3.5), C.grn], [rrect(-3, -4, 180, 8, 4) + rrect(-3, 134, 180, 8, 4), C.grnDk], [rrect(126, 13, 34, 4, 2) + rrect(14, 124, 46, 4, 2) + rrect(68, 124, 30, 4, 2), C.ink]])
    + '<g transform="translate(12 22)">' + vetmed_ps([[b('5 31,16 25,24 21,29 12,33 9*,39 1*,43 14,54 25,64 31,90 33,112 33,120 37,132 31,142 17*,148 19*,139 37,125 47,127 57,122 66,130 75,126 86,123 98*,109 98*,113 88,115 78,107 68,98 62,90 58,77 65,65 68,63 78,61 98*,48 98*,51 88,50 74,46 62,42 52,40 43,32 39,20 39,7 37'), C.body]])
    + S(rb, 1.5) + S(o('55 59,64 63,77 63'), 2.2) + S(o('41 21,49 27,56 35,62 38'), 4.4, '2.7 1.1') + S(o('62 37.5,84 37.5,104 37'), 4, '2.4 .9') + S(o('115 41,124 42,134 35,142 23'), 2.2, '2 1')
    + S(o('64 37*,53 51*'), 4.2) + S(o('53 51*,62 63*'), 3) + S(o('62 62*,56 80*') + o('63.5 60*,58 79*'), 1.9) + S(o('56 82*,55 91*,50 95.5*'), 2.6)
    + S(o('104 36*,118 46*'), 4.4) + S(o('112 43*,102 60*'), 3.2) + S(o('102 60*,121 76*'), 2.5) + S(o('126 72*,121 77*,117 91*,111 95.5*'), 2.6)
    + '<path d="' + b('28 16,34 13,41 17,41 23,35 26,28 26,14 32,8 33*,9 29,20 25') + '" fill="' + C.bone + '"/>' + S(o('36 28*,28 32*,13 35.5*'), 1.8) + '<path d="' + vetmed_e(28, 22, 2.3, 2) + '" fill="' + C.body + '"/></g>'; }
// a Light Sussex hen on the sill, facing left (feet at 0,0; 108 tall): white, with a black tail and a streaked neck
function vetmed_hen(C) { var b = vetmed_b, e = vetmed_e, o = vetmed_o; return [
  {n: 'legs', at: [2, -16], k: [[o('-6 -20*,-7 -2*') + o('-16 0*,-7 -3*,1 0*') + o('10 -20*,10 -2*') + o('1 0*,10 -3*,18 0*'), C.yelDk, 3.4]]},
  {n: 'tail', at: [38, -50], k: [[b('30 -56,44 -84,60 -92*,58 -80,72 -80*,64 -66,72 -58*,56 -42,38 -34'), C.henBk], [b('36 -54,48 -76,58 -84*,52 -66,46 -50'), C.blk2]]},
  {n: 'body', at: [0, 0], k: [[b('-34 -62,-44 -48,-38 -28,-18 -15,12 -13,38 -24,52 -42,54 -62*,38 -58,16 -56,-4 -62,-14 -74'), C.hen], [b('-44 -46,-38 -28,-18 -15,12 -13,38 -24,52 -42,54 -54*,40 -36,16 -26,-14 -28,-34 -38'), C.henSh],
    [b('-16 -48,2 -58,26 -56,46 -48*,42 -40,34 -39*,30 -32,22 -32*,16 -27,0 -30,-12 -38'), C.henSh], [b('-14 -48,2 -56,24 -54,40 -49*,30 -44,22 -45*,18 -39,10 -40*,4 -36,-8 -40'), C.hen]]},
  {n: 'head', at: [-24, -62], k: [[b('-40 -95*,-42 -104,-35 -101*,-33 -110,-27 -102*,-21 -108,-17 -98,-20 -88*,-34 -90'), C.comb], [b('-8 -56,-8 -78,-16 -93,-30 -97,-41 -90,-42 -78,-42 -62,-44 -50*,-34 -52,-28 -44*,-20 -50,-10 -44*'), C.hen], [b('-8 -56,-8 -78,-16 -93*,-18 -74,-20 -58,-20 -50*,-10 -44*'), C.henSh],
    [b('-39 -68,-37 -58,-41 -51*,-43 -60') + b('-31 -72,-28 -60,-32 -50*,-34 -61') + b('-22 -72,-18 -59,-21 -48*,-25 -60') + b('-13 -68,-9 -58,-12 -47*,-16 -57'), C.henBk], [b('-41 -90*,-54 -83*,-41 -79*'), C.yelDk], [b('-42 -80*,-35 -80,-34 -70,-39 -64,-44 -70'), C.comb], [e(-32, -87, 2.7, 2.9), C.nz], [e(-33, -88, 0.9, 0.9), C.hen]]}]; }
// ---- things on the counter (foot at 0,0)
function vetmed_crate(C) { var bars = '', i, b = vetmed_b, e = vetmed_e; for (i = -1; i < 2; i += 2) bars += rect(i * 21 - 1.4, -87, 2.8, 68); bars += rect(-47, -34, 94, 2.8);
  return vetmed_ps([[vetmed_ringR(-30, -130, 60, 30, 12, 8), C.yelDk], [rrect(-75, -112, 150, 66, 24), C.yel], [b('52 -112*,64 -108,73 -98,75 -86*,75 -50*,58 -50*,58 -92'), C.yelDk], [b('-52 -107*,40 -107*,46 -102*,-58 -102*'), C.yelLt], [rrect(-75, -58, 150, 58, 12), C.white], [b('58 -58*,75 -58*,75 -12,70 -3,62 0*,54 0*,58 -8'), C.whiteDk], [rect(-75, -58, 150, 6), C.whiteDk], [rrect(-48, -88, 96, 70, 13), C.inside]])
    + '<g>' + vetmed_ps([[b('-30 -18*,-30 -34,-22 -42,-24 -58,-21 -80*,-9 -70*,0 -71,9 -70*,21 -80*,24 -58,22 -42,30 -34,30 -18*'), C.cat], [b('-18 -73*,-19 -64*,-13 -67*') + b('18 -73*,19 -64*,13 -67*'), C.cor],
      [b('-2.4 -71*,2.4 -71*,1.2 -60*,-1.2 -60*') + b('-8.4 -70*,-5 -70.6*,-4.6 -62*') + b('8.4 -70*,5 -70.6*,4.6 -62*') + b('-23.6 -54*,-14 -51*,-23 -49.6*') + b('23.6 -54*,14 -51*,23 -49.6*') + b('-22.6 -46.5*,-15 -46*,-21 -43*') + b('22.6 -46.5*,15 -46*,21 -43*'), C.catDk],
      [b('0 -53,8 -50,10 -43,0 -38,-10 -43,-8 -50'), C.white], [e(-10.5, -56.5, 5, 4.6) + e(10.5, -56.5, 5, 4.6), C.yel], [e(-10.5, -56.5, 1.9, 4) + e(10.5, -56.5, 1.9, 4) + b('-3 -50*,3 -50*,0 -47*'), C.nz]]) + '</g>'
    + vetmed_ps([[b('-46.5 -30,-30 -33,-8 -28,14 -32,34 -28,46.5 -31*,46.5 -22,38 -18*,-38 -18*,-47 -22'), C.cor], [b('-36 -32.4*,-30 -33*,-28 -18*,-35 -18*') + b('-6 -28.4*,0 -29*,1 -18*,-6 -18*') + b('26 -29.4*,32 -28.4*,31 -18*,25 -18*'), C.clothLn],
      [bars, C.bars], [vetmed_ringR(-50, -90, 100, 74, 14, 5), C.bars], [rrect(-61, -62, 9, 16, 3) + rrect(52, -62, 9, 16, 3), C.yelDk]]) + vetmed_st('M-66 -44 L-56 -44 M-66 -36 L-56 -36 M-66 -28 L-56 -28 M58 -44 L68 -44 M58 -36 L68 -36 M58 -28 L68 -28', C.metal, 3); }
function vetmed_ringR(x, y, w, h, r, t) { return rrect(x, y, w, h, r) + 'M' + PT(x + r, y + t) + ' a' + n1(r - t) + ' ' + n1(r - t) + ' 0 0 0 ' + n1(t - r) + ' ' + n1(r - t) + ' v' + n1(h - 2 * r) + ' a' + n1(r - t) + ' ' + n1(r - t) + ' 0 0 0 ' + n1(r - t) + ' ' + n1(r - t) + ' h' + n1(w - 2 * r) + ' a' + n1(r - t) + ' ' + n1(r - t) + ' 0 0 0 ' + n1(r - t) + ' ' + n1(t - r) + ' v' + n1(2 * r - h) + ' a' + n1(r - t) + ' ' + n1(r - t) + ' 0 0 0 ' + n1(t - r) + ' ' + n1(t - r) + ' Z '; }
function vetmed_plant(C) { var L = '', R = ''; [[-62, 74], [-28, 96], [14, 100], [48, 80]].forEach(function (a, i) { var d = leaf(0, -46, a[1], 13, a[0] - 90); if (i % 2) L += d; else R += d; });
  return vetmed_ps([[R + leaf(0, -46, 60, 11, -168) + leaf(0, -46, 58, 11, -14), C.leafDk], [L, C.leaf], [poly([[-27, -48], [27, -48], [21, 0], [-21, 0]]), C.cor], [rrect(-31, -56, 62, 13, 3), C.cor], [rect(-27, -43, 54, 5), C.corDk]]); }
function vetmed_scope(C) { return vetmed_ps([[vetmed_b('8 -8*,18 -8*,21 -34,17 -58,4 -70*,-2 -62*,9 -52,12 -34'), C.white], [vetmed_b('13 -8*,18 -8*,21 -34,17 -58,11 -65*,14 -50,16 -34'), C.whiteDk], [rrect(-30, -9, 56, 9, 4), C.metalDk], [rect(-26, -34, 38, 5), C.nose], [rect(-19, -38, 18, 4), C.aqua], [rrect(-15, -72, 20, 18, 3), C.white], [rect(-11.5, -53, 7, 11), C.metalDk], [poly([[-13, -71], [-2, -71], [16, -97], [7, -102]]), C.aqua], [poly([[4, -101], [18, -92], [21, -97], [8, -106]]), C.nose], [vetmed_e(14, -24, 5, 5), C.aquaDk]]); }
function vetmed_scales(C) { return vetmed_ps([[rrect(-36, -30, 72, 30, 6), C.white], [rect(-34, -9, 68, 5), C.whiteDk], [rrect(-18, -24, 36, 13, 3), C.aqua], [rect(-7, -38, 14, 9), C.metalDk], [vetmed_b('-66 -54*,-52 -42,-30 -38,30 -38,52 -42,66 -54*,64 -46,48 -34,28 -32,-28 -32,-48 -34,-64 -46'), C.metal], [vetmed_b('-54 -43,-30 -36,30 -36,54 -43*,48 -34,28 -32,-28 -32,-48 -34'), C.metalDk]]); }
function vetmed_tap(C) { return vetmed_st('M0 -5 L0 -44 C0 -66 34 -66 34 -44 L34 -36', C.metal, 8) + vetmed_ps([[rrect(-10, -8, 20, 9, 3) + rrect(28, -39, 12, 7, 2), C.metalDk], [rrect(-22, -24, 20, 6, 3), C.metalDk], [vetmed_b('56 0*,56 -20,61 -27*,71 -27*,76 -20,76 0*'), C.cor], [rect(63, -35, 6, 9) + rect(57, -38, 12, 4), C.white]]); }
// leashes and collars on hooks: each its own length, colour and way of hanging
function vetmed_hooks(x0, x1, y, k, C, ph) { var o = vetmed_ps([[rrect(x0 - 8 * k, y, x1 - x0 + 16 * k, 9 * k, 3 * k), C.shelf]]), n = ph ? 4 : 5, i, X = [];
  for (i = 0; i < n; i++) X.push(x0 + (x1 - x0) * (i + 0.5 + [0, 0.03, -0.04, 0.06, 0.08][i]) / n);
  [['cor', 62, 12], ['aqua', 30, 11], ['grnDk', 70, 9], ['yelDk', 34, 13], ['aquaDk', 56, 10]].slice(0, n).forEach(function (q, j) { var l = q[1], w = q[2], t = vetmed_at(X[j], y + 10 * k, k);
    if (l < 40) o += vetmed_st(t.o(vetmed_pts([[0, 0, 1], [-w, 12], [-w * 0.8, l * 0.85], [0, l], [w * 0.8, l * 0.85], [w, 12], [0, 0, 1]])), C[q[0]], n1(5 * k)) + vetmed_ps([[t.e(0, l + 4, 3.4), C.metalDk]]);
    else o += vetmed_st(t.o(vetmed_pts([[0, 0, 1], [-w, 16], [-w * 0.7, l * 0.8], [0, l * 0.92], [w * 0.7, l * 0.78], [w, 16], [0, 0, 1]])) + t.o(vetmed_pts([[1, 0, 1], [w * 0.4, l * 0.4], [3, l, 1]])), C[q[0]], n1(3 * k)) + vetmed_ps([[t.q(1, l - 1, 4, 9, 2), C.metalDk]]); });
  return o + vetmed_ps([[X.map(function (x) { return rrect(x - 2 * k, y + 5 * k, 4 * k, 9 * k, 2 * k); }).join(''), C.metalDk]]); }
// the exam table: a mat on a wooden top, on a steel foot (top at y = 0, floor at h, w wide), with a folded towel
function vetmed_tableK(h, C, w) { var a = -w / 2; return [[rect(-44, 36, 88, h - 44), C.steel], [rect(14, 36, 30, h - 44) + rect(-44, 36, 88, 13), C.steelDk], [rect(-38, 52, 6, h - 72), C.white], [rrect(-122, h - 16, 244, 16, 6), C.metal], [rect(-118, h - 5, 236, 5), C.metalDk],
    [rrect(a - 6, 10, w + 12, 27, 5), C.top], [rect(a - 6, 28, w + 12, 9), C.topDk], [rrect(a - 4, 10, w + 8, 3.4, 1.7), C.topLt],
    [rrect(a, -1, w, 14, 6), C.mat], [rect(a + 3, 8, w - 6, 5), C.matDk], [rrect(a + 5, -1, w - 10, 3, 1.5), C.matL],
    ['M' + PT(a + 14, 20.5) + ' h' + n1(w * 0.34) + ' M' + PT(a + w * 0.44, 23) + ' h' + n1(w * 0.3) + ' M' + PT(a + w * 0.82, 19.5) + ' h' + n1(w * 0.14), C.topLn, 1.8]]; }
function vetmed_table(h, C, w) { var L = vetmed_tableK(h, C, w), q = L.pop(); return vetmed_ps(L) + vetmed_st(q[0], q[1], q[2]); }
// a kitchen towel over its edge
function vetmed_clothK(C) { return [[vetmed_b('96 -1*,160 -1*,163 30,161 74*,144 76,126 73,97 76*,94 40'), C.cor], [vetmed_b('144 -1*,160 -1*,163 30,161 74*,144 76*,146 40') + vetmed_b('112 4*,116 4*,115 74*,109 75*'), C.corDk], [vetmed_b('95 56*,126 54,162 56*,162 62*,126 60,95 62*') + vetmed_b('95 44*,126 42,163 44*,163 47*,126 45,95 47*'), C.white]]; }
function vetmed_cloth(C) { return vetmed_ps(vetmed_clothK(C)); }
function vetmed_stool(C) { return vetmed_ps([[rrect(-3.5, -104, 7, 80, 2), C.metal], [vetmed_b('-2 -26*,-36 -10*,-36 -5*,0 -19*,36 -5*,36 -10*,2 -26*'), C.metalDk], [vetmed_e(-35, -4, 5, 5) + vetmed_e(35, -4, 5, 5) + vetmed_e(0, -4, 5, 5) + rect(-2, -22, 4, 16), C.nose], [rrect(-39, -120, 78, 18, 8), C.cor], [rrect(-35, -108, 70, 6, 3), C.corDk]]); }
// the clear plastic collar: a cone with its point cut off. A wide rim and a narrow neck, two rings on one axis with the same tilt, so its sides are straight.
// at(angle, 0 rim to 1 neck) is a place on the wall (0 = right, 90 = nearest to us); wall() a panel between two angles; side() all of the near wall; line() a line along a ring
function vetmed_cone() { var A = [-13, -408, 194], B = [19, -286, 91], t = 0.53, c = Math.cos(-14.7 * Math.PI / 180), s = Math.sin(-14.7 * Math.PI / 180), D = Math.PI / 180;
  var at = function (a, q) { var r = A[2] + (B[2] - A[2]) * q, x = r * Math.cos(a * D), y = r * t * Math.sin(a * D); return [A[0] + (B[0] - A[0]) * q + x * c - y * s, A[1] + (B[1] - A[1]) * q + x * s + y * c]; };
  var arc = function (a, z, q) { var n = Math.max(1, Math.ceil(Math.abs(z - a) / 14)), i, o = []; for (i = 0; i <= n; i++) o.push(at(a + (z - a) * i / n, q)); return o; };
  var shut = function (l, m) { var f = function (p, i, h) { return [p[0], p[1], i === 0 || i === h.length - 1 ? 1 : 0]; }; return vetmed_line(l.map(f).concat(m.map(f)), true); };
  return {at: at, rim: vetmed_e(A[0], A[1], A[2], A[2] * t, -14.7), wall: function (a, z, p, q) { return shut(arc(a, z, p), arc(z, a, q)); }, side: function () { return shut(arc(26.5, 153.5, 0), arc(153.5, 26.5, 1)); }, line: function (a, z, q) { return vetmed_line(arc(a, z, q), false); }}; }
// the patient: a Bernese mountain dog, sitting (paws at 0,0; about 520 tall with the collar). Parts in drawing order: {n: name, o: the part it hangs on, at: its joint, k: [[path, ink, stroke width], ...]}
function vetmed_dog(C) { var b = vetmed_b, e = vetmed_e, o = vetmed_o, K = vetmed_cone(), st = [0.17, 0.42, 0.67].map(function (q) { return K.at(131, q); }); return [
  {n: 'tail', at: [-120, -30], k: [
    [b('-110 -60,-150 -58,-186 -48,-214 -56,-236 -78*,-240 -58,-252 -60*,-246 -34,-222 -10,-180 0,-120 0*'), C.blk],
    [b('-236 -78*,-240 -58,-252 -60*,-246 -34,-226 -14*,-216 -24,-218 -34*,-206 -36,-206 -48*,-218 -56'), C.wht], [b('-246 -36,-226 -14*,-216 -24,-218 -34*,-230 -30,-240 -38*'), C.whtSh],
    [b('-116 -54,-152 -52,-186 -42,-206 -46*,-204 -38*,-180 -30,-146 -40,-114 -38*'), C.blk2]]},
  {n: 'body', at: [0, 0], k: [
    // back, chest and both haunches in one outline, with a few tufts
    [b('-60 -300,-96 -268,-116 -226,-130 -190*,-124 -184,-140 -140,-162 -104*,-156 -94,-170 -58,-164 -22,-146 0*,0 3,168 0*,188 -14,198 -48,190 -84*,184 -84,184 -128,170 -172*,163 -174,150 -230,124 -272,96 -302,0 -320'), C.blk],
    // the side towards the window
    [b('-92 -262,-112 -222,-126 -190*,-120 -184,-136 -140,-156 -104*,-150 -94,-164 -58,-158 -26,-144 -8*,-146 -48,-134 -90,-122 -108*,-124 -134,-108 -168*,-112 -192,-96 -232'), C.blk2],
    [b('78 -134,112 -138,144 -116,160 -78,156 -36,140 -6*,144 -46,132 -82,110 -106,84 -112*'), C.blk2],
    // hind feet
    [b('92 -26,120 -34,154 -28,176 -14,178 0*,92 2*,84 -10'), C.wht], [b('94 -38,122 -52,152 -46,168 -18*,150 -28,126 -30,104 -24*'), C.rust], [b('140 -31,160 -26,176 -14,178 0*,150 1*,152 -14'), C.whtSh],
    [b('-150 -26,-128 -36,-104 -30,-96 -12,-100 2*,-152 2*,-160 -8'), C.wht], [b('-156 -30,-136 -48,-110 -40,-100 -20*,-122 -30,-144 -28*'), C.rust],
    [o('118 -13*,120 1*') + o('140 -13*,141 1*') + o('-134 -12*,-136 1*'), C.whtDk, 2.6],
    // the white bib
    [b('-62 -300,-80 -256,-86 -214*,-76 -206,-76 -176*,-62 -172,-56 -134*,-44 -130,-30 -90*,-18 -100,-4 -66*,8 -98,22 -94*,28 -118,46 -128*,48 -154,64 -168*,62 -190,76 -206*,70 -226,76 -244,58 -290,0 -310'), C.wht],
    [b('58 -290,76 -244,70 -226,76 -206*,62 -190,64 -168*,48 -154,46 -128*,28 -118,22 -94*,8 -98,-4 -66*,-6 -92,8 -122*,12 -146,30 -164*,28 -190,44 -210*,38 -240,34 -274'), C.whtSh],
    [b('-70 -244,-62 -216,-64 -190*,-52 -210,-54 -236') + b('-38 -190,-30 -164,-34 -138*,-22 -160,-24 -184') + b('-18 -236,-6 -204,-8 -174*,6 -202,0 -230'), C.whtSh]]},
  {n: 'legL', at: [-52, -150], k: [
    [b('-90 -200,-102 -150,-98 -100,-92 -50,-94 -14*,-24 -14*,-28 -60,-20 -110*,-26 -130,-28 -172,-50 -204'), C.blk], [b('-88 -196,-98 -150,-94 -100,-90 -72*,-78 -84,-80 -122,-70 -150*,-74 -180'), C.blk2],
    [b('-95 -80*,-80 -76,-60 -84,-40 -76,-27 -84*,-28 -34,-94 -32*,-91 -56'), C.rust], [b('-95 -80*,-80 -76,-76 -40*,-92 -36*,-91 -56'), C.rustHi],
    [b('-92 -48*,-76 -40,-62 -52*,-48 -40,-27 -48*,-28 -24,-18 -14,-18 0,-28 5*,-94 5*,-106 0,-104 -14,-94 -24'), C.wht], [b('-40 -43,-27 -48*,-28 -24,-18 -14,-18 0,-28 5*,-46 5*,-40 -14'), C.whtSh], [o('-82 -13*,-83 3*') + o('-62 -15*,-62 3*') + o('-42 -13*,-41 3*'), C.whtDk, 2.6]]},
  {n: 'legR', at: [52, -150], k: [
    [b('28 -196,18 -146,24 -86,28 -50,24 -14*,90 -14*,86 -60,98 -106*,92 -116,96 -160,80 -204'), C.blk], [b('30 -190,21 -146,26 -90*,38 -100,36 -134,48 -156*,42 -178'), C.blk2],
    [b('36 -22,20 -10,18 0,28 5*,92 5*,98 -2,92 -14,78 -22'), C.wht], [b('72 -22,92 -14,98 -2,92 5*,70 5*,74 -10'), C.whtSh], [o('40 -9*,40 3*') + o('59 -9*,59 3*') + o('78 -9*,79 3*'), C.whtDk, 2.6],
    // vet wrap round the sore leg
    [b('23 -96*,56 -102,91 -94*,88 -56,92 -16*,58 -10,21 -14*,27 -54'), C.aqua], [b('72 -100,91 -94*,88 -56,92 -16*,72 -12,76 -54'), C.aquaDk], [o('24 -78*,56 -72,89 -80*') + o('26 -56*,56 -50,88 -60*') + o('24 -34*,56 -29,90 -38*'), C.clothLn, 2.4]]},
  // the far wall of the collar, seen past the head
  {n: 'cone', at: [0, -290], k: [[K.rim, C.coneIn], [K.wall(-62, 26, 0.02, 1), C.coneSh], [K.wall(196, 232, 0.03, 0.8) + K.wall(240, 247, 0.03, 0.8), C.coneLt]]},
  {n: 'head', at: [0, -300], o: 'cone', k: [
    [b('-62 -438,-90 -444,-112 -424,-120 -392,-114 -358*,-100 -352,-88 -374,-80 -402'), C.blk2], [b('-76 -420,-92 -412,-98 -384,-94 -362*,-86 -378,-80 -402'), C.blk],
    [b('-22 -462,18 -460,54 -440,76 -404,80 -366,72 -332*,64 -314,34 -292,-4 -284,-46 -288,-78 -302,-96 -326,-98 -348,-88 -366,-82 -396,-70 -430,-48 -454'), C.blk],
    [b('-48 -450,-68 -426,-78 -396,-82 -378*,-66 -388,-52 -408,-40 -436'), C.blk2],
    [b('14 -366,40 -372,62 -352,70 -328*,62 -312,34 -293,6 -290,0 -318'), C.rust], [b('60 -354,70 -328*,62 -312,34 -293,12 -291*,38 -310,54 -334'), C.rustDk], [b('-86 -368,-74 -374,-64 -362,-70 -340,-92 -336,-96 -346'), C.rust],
    // blaze and muzzle
    [b('-36 -460,-20 -461,-16 -440,-20 -418,-16 -394,-6 -376,14 -360,26 -336,20 -308,0 -290,-34 -285,-72 -293,-96 -314,-104 -336,-98 -356,-82 -370,-58 -382,-44 -400,-40 -428'), C.wht],
    [b('14 -360,26 -336,20 -308,0 -290,-34 -285,-66 -291*,-30 -299,-2 -316,8 -342'), C.whtSh], [e(-78, -324, 2.2, 2) + e(-68, -317, 2.2, 2) + e(-14, -324, 2.2, 2) + e(-4, -317, 2.2, 2) + e(-4, -330, 2.2, 2), C.whtDk],
    [b('-80 -366,-60 -373,-40 -367,-36 -355,-46 -343,-58 -338,-72 -343,-84 -354'), C.nz], [b('-72 -363,-60 -367,-50 -364,-61 -360'), C.blkHi],
    [o('-59 -339*,-58 -318*') + o('-86 -314*,-72 -311,-58 -318*') + o('-58 -318*,-40 -310,-18 -312*'), C.nz, 4]]},
  {n: 'eyes', at: [-20, -388], o: 'head', k: [[e(17, -388, 12.5, 12) + e(-61, -392, 9.5, 11), C.nz], [e(16, -387, 9.4, 9.4) + e(-62, -391, 7, 8.6), C.eye], [e(15.4, -387, 5.8, 6) + e(-62.6, -391, 4.4, 5.6), C.nz], [e(12.4, -391.4, 3.2, 3.2) + e(-64.6, -395.4, 2.6, 2.6), C.wht]]},
  {n: 'lids', at: [-20, -400], o: 'head', k: [[b('4 -420,14 -431,30 -429,37 -417,22 -415') + b('-71 -418,-66 -430,-55 -432,-50 -422,-60 -416'), C.rust]]},
  {n: 'ear', at: [50, -436], o: 'head', k: [[b('34 -454,62 -452,92 -432,114 -396,121 -352,112 -316*,103 -306,96 -312*,80 -318,62 -354,50 -388,36 -416'), C.blk], [b('46 -446,68 -440,88 -414,98 -376,97 -334*,86 -346,72 -378,58 -412'), C.blk2]]},
  // its near wall, over the chin and bib: straight sides down to a coral strap; where one end laps over the other, three poppers
  {n: 'rim', at: [0, -290], o: 'cone', k: [[K.side(), C.cone, 0, C.coneO], [K.wall(26.5, 56, 0, 1), C.coneSh, 0, 0.45], [K.wall(98, 110, 0.03, 0.95) + K.wall(84, 87, 0.03, 0.95), C.coneLt, 0, 0.6], [K.wall(120, 142, 0, 1), C.cone, 0, 0.34],
    [vetmed_line([K.at(120, 0), K.at(120, 1)], false) + vetmed_line([K.at(26.5, 0), K.at(26.5, 1)], false) + vetmed_line([K.at(153.5, 0), K.at(153.5, 1)], false), C.coneEdge, 3],
    [K.line(20, 160, 0.97), C.corDk, 15], [K.line(20, 160, 0.95), C.cor, 10], [K.rim, C.coneEdge, 5.5], [st.map(function (a) { return e(a[0], a[1], 5.6, 4.6, -14); }).join(''), C.coneEdge], [st.map(function (a) { return e(a[0] - 1, a[1] - 1.2, 2.8, 2.2, -14); }).join(''), C.coneLt]]}
]; }
// a drawing made of parts, standing still
function vetmed_still(R) { return R.map(function (p) { return p.k.map(function (f) { return f[2] ? vetmed_st(f[0], f[1], f[2]) : '<path d="' + f[0] + '" fill="' + f[1] + '"' + (f[3] ? ' fill-opacity="' + f[3] + '"' : '') + '/>'; }).join(''); }).join(''); }
SCENES.vetmed = function (W, H, dk, rnd) {
  var G = vetmed_geo(W, H), ph = G.ph, u = G.u, C = vetmed_INK[dk ? 'D' : 'L'], B = vetmed_pale(C, C.tint, dk ? C.tintK : 0.06), mid = Lay(0), near = Lay(0), refl = Lay(0), fl = G.fl, ct = G.ct, rail = G.rail, i, j, x, L, q;
  B.shelf = C.shelf; B.back = C.back; B.backDk = C.backDk; B.wallSh = C.wallSh;
  var pc = function (y) { return n1(y / H * 100) + '%'; }, P = function (d, c, o) { return '<path d="' + d + '" fill="' + c + '"' + (o ? ' fill-opacity="' + o + '"' : '') + '/>'; };
  var sky = 'linear-gradient(180deg,' + C.wall0 + ' 0%,' + C.wall1 + ' ' + pc(rail) + ',' + C.low + ' ' + pc(rail) + ',' + C.low + ' ' + pc(fl) + ',' + C.fl0 + ' ' + pc(fl) + ',' + C.fl1 + ' 100%)';
  // ---- the floor: large tiles, every other one a shade deeper; lying in it, the sun from the window
  var vx = W * 0.5, vy = fl - H * 0.62, bot = H + 30, nx = ph ? 0.36 : 0.155, at = function (n, y) { return vx + n * W * nx * (y - vy) / (H - vy); }, ys = [fl, fl + (H - fl) * 0.3, fl + (H - fl) * 0.78, bot], tl = '', od = '';
  for (j = 0; j < 3; j++) for (i = -8; i < 8; i++) if ((i + j) % 2 === 0) od += poly([[at(i, ys[j]), ys[j]], [at(i + 1, ys[j]), ys[j]], [at(i + 1, ys[j + 1]), ys[j + 1]], [at(i, ys[j + 1]), ys[j + 1]]]);
  for (i = -8; i <= 8; i++) tl += seg(at(i, fl), fl, at(i, bot), bot); tl += seg(-40, ys[1], W + 40, ys[1]) + seg(-40, ys[2], W + 40, ys[2]);
  mid.raw = P(od, C.flAlt) + vetmed_st(tl, C.tile, n1(1.5 * u));
  // where the sun falls: two panes wide; it lies on the floor and climbs the cupboards
  var sx = ph ? [W * 0.04, W * 0.4] : [W * 0.235, W * 0.455], sm = (sx[0] + sx[1]) / 2, g = 5 * u, sf = function (a, b, k) { var h = H + 20 - fl; return poly([[a, fl], [b, fl], [b - h * k, H + 20], [a - h * k, H + 20]]); };
  if (!dk) mid.raw += P(sf(sx[0], sm - g, 0.8) + sf(sm + g, sx[1], 0.8), C.sun, C.sunO);
  // ---- the window: the farm, a wooden frame, a deep sill with the hen on it
  var w = G.win, fw = (ph ? 7 : 12) * u, x0 = w[0], y0 = w[1], ww = w[2], wh = w[3], sy = y0 + wh + fw * 0.7;
  mid.raw += P(rrect(x0 - fw + 9 * u, y0 - fw + 8 * u, ww + 2 * fw, wh + 2 * fw + 12 * u, 3 * u), C.wallSh) + '<svg x="' + n1(x0) + '" y="' + n1(y0) + '" width="' + n1(ww) + '" height="' + n1(wh) + '">' + vetmed_view(ww, wh, C, dk, ph) + '</svg>';
  var mx = x0 + ww * 0.5, my = y0 + wh * 0.4, b1 = fw * 0.62, side = rect(x0 - fw, y0 - fw, fw, wh + 2 * fw) + rect(x0 + ww, y0 - fw, fw, wh + 2 * fw), mit = seg(x0 - fw * 0.75, y0 - fw * 0.75, x0, y0) + seg(x0 + ww + fw * 0.72, y0 - fw * 0.72, x0 + ww, y0) + seg(x0 - fw * 0.55, y0 + wh * 0.12, x0 - fw * 0.55, y0 + wh * 0.58) + seg(x0 + ww + fw * 0.45, y0 + wh * 0.3, x0 + ww + fw * 0.45, y0 + wh * 0.86) + seg(x0 + ww * 0.12, y0 - fw * 0.5, x0 + ww * 0.46, y0 - fw * 0.5);
  L = [[rect(x0, y0, ww, 4 * u) + rect(x0, y0, 4 * u, wh), dk ? C.treeDk : C.frameDk], [side + rect(x0 - fw, y0 - fw, ww + 2 * fw, fw) + rect(x0 - fw, y0 + wh, ww + 2 * fw, fw) + rect(mx - b1 / 2, y0, b1, wh) + rect(x0, my - b1 / 2, ww, b1), C.frame], [rect(mx + b1 / 2 - 2 * u, y0, 2 * u, wh) + rect(x0, my + b1 / 2 - 2 * u, ww, 2 * u) + rect(x0 + ww + fw - 2.4 * u, y0 - fw, 2.4 * u, wh + fw), C.frameDk], [rect(x0 - fw, y0 - fw, ww + 2 * fw, 2.4 * u) + rect(x0 - fw, y0 - fw, 2.4 * u, wh + fw), C.frameLt],
    [rrect(x0 - fw * 1.9, sy, ww + fw * 3.8, fw * 1.25, 3 * u), C.frame], [rect(x0 - fw * 1.9 + 2 * u, sy, ww + fw * 3.8 - 4 * u, 3 * u), C.frameLt], [rect(x0 - fw * 1.9 + 2 * u, sy + fw * 0.86, ww + fw * 3.8 - 4 * u, fw * 0.39), C.frameDk]];
  near.raw = vetmed_ps(L) + vetmed_st(mit, C.frameDk, n1(1.4 * u));
  var hen = G.hen; near.raw += P(vetmed_e(hen[0] + 12 * hen[1] * u, sy + 2 * u, 34 * hen[1] * u, 3.4 * u), C.frameDk, 0.8) + (ANIM ? '' : vetmed_g(hen[0], sy + 1.5 * u, hen[1] * u, vetmed_still(vetmed_hen(C))));
  // ---- the lower wall: tiles, in courses
  var cs = (ct - rail) / (ph ? 3 : 3), tw = cs * 2, t2 = '', n = 0, yy; for (yy = rail + 7 * u; yy < fl; yy += cs, n++) { var xa = ph || yy < ct ? 0 : W * 0.98; if (n) t2 += seg(xa - 10, yy, W + 10, yy); for (x = (n % 2 ? -tw : -tw / 2); x < W + tw; x += tw) if (x > xa) t2 += seg(x, yy, x, Math.min(yy + cs, fl)); }
  mid.raw = mid.raw + vetmed_st(t2, C.grout, n1(1.7 * u)) + P(rect(-40, rail - 3 * u, W + 80, 9 * u), C.rail) + P(rect(-40, rail + 6 * u, W + 80, 4 * u), C.lowSh);
  // ---- the wall: shelves, chart, board, clock, leashes; a shade paler than what stands in front
  L = vetmed_shelves(G.shelf, u, ph ? 0.8 * u : 0.95 * u, B, vetmed_rows(ph), ph ? [0.3, 0.64, 1] : [0.225, 0.485, 0.745, 1]);
  if (ph && dk) L.push([rrect(G.shelf[0] + 14 * u, G.shelf[1] + G.shelf[3] + 1 * u, G.shelf[2] - 28 * u, 4 * u, 2 * u), C.bulb]);
  var shd = function (g, a, b) { return P(rect(g[0] + 6 * u, g[1] + 7 * u, a * g[2] * u, b * g[2] * u), C.wallSh); };
  near.raw += shd(G.chart, 178, 142) + vetmed_ps(L) + vetmed_g(G.chart[0], G.chart[1], G.chart[2] * u, vetmed_chart(B)) + (G.hooks ? vetmed_hooks(G.hooks[0], G.hooks[1], G.shelf[1] + G.shelf[3] + 12 * u, G.hooks[2] * u, B, ph) : '');
  // ---- the tall unit: files and food bags above, drawers of all sizes below
  if (G.unit) { var U = G.unit, ux = U[0], uy = U[1], uw = U[2], ub = fl + 6 * u, um = H * 0.415, t = vetmed_it, d = function (a, b, m, n) { var X = ux + 10 * u + a * (uw - 20 * u), Y = um + 14 * u + b * (ub - um - 34 * u), Z = m * (uw - 20 * u) - 7 * u, V = n * (ub - um - 34 * u) - 7 * u; L.push([rrect(X + 3.5 * u, Y, Z, V, 4 * u), C.uniLn], [rrect(X + 3.5 * u, Y, Z - 2.4 * u, V - 3 * u, 4 * u), C.uniDk], [rrect(X + 3.5 * u + Z * (b > 0.1 && a > 0.4 ? 0.72 : 0.5) - 9 * u, Y + (V > 60 * u ? 12 * u : V / 2 - 3 * u), 18 * u, 6 * u, 3 * u), C.knob]); };
    L = [[rrect(ux + 9 * u, uy + 9 * u, uw + 4 * u, ub - uy - 9 * u, 5 * u), C.wallSh], [rrect(ux, uy, uw, ub - uy, 5 * u), C.uni], [rect(ux + 9 * u, uy + 11 * u, uw - 18 * u, um - uy - 11 * u), C.back], [rect(ux + 9 * u, uy + 11 * u, uw - 18 * u, 10 * u) + rect(ux + 9 * u, uy + 11 * u, 8 * u, um - uy - 11 * u), C.backDk], [rect(ux, ub - 14 * u, uw, 14 * u), C.kick]];
    var u1 = uy + (um - uy) * 0.4; L = L.concat(vetmed_row(ux + 18 * u, ux + uw - 18 * u, u1, u, [t.files([[13, 58, 'aqua'], [11, 52, 'yel'], [14, 60, 'white'], [12, 54, 'cor'], [10, 56, 'grn'], [13, 50, 'aqua']]), t.bowls(['aqua', 'yel', 'cor']), t.box(66, 38, 'grn', 1), t.towels(54, ['yel', 'white', 'cor'])], B, [1.3, 0.8, 1])); L.push([rect(ux + 9 * u, u1, uw - 18 * u, 7 * u), C.uni], [rect(ux + 9 * u, u1 + 7 * u, uw - 18 * u, 9 * u), C.backDk]);
    L = L.concat(vetmed_row(ux + uw - 98 * u, ux + uw - 14 * u, um, u, [t.bag(74, 90, 'yel', vetmed_bunHead)], B)); L.push([rect(ux, um, uw, 9 * u), C.uni], [rect(ux, um + 9 * u, uw, 3 * u), C.uniLn]);
    d(0, 0, 0.3, 0.15); d(0.3, 0, 0.35, 0.15); d(0.65, 0, 0.35, 0.15); d(0, 0.15, 0.5, 0.19); d(0.5, 0.15, 0.5, 0.19); d(0, 0.34, 0.6, 0.66); d(0.6, 0.34, 0.4, 0.24); d(0.6, 0.58, 0.4, 0.42);
    near.raw += vetmed_ps(L); }
  // ---- the counter: a deep sink, painted drawers and doors under a wooden top, an open bay with a pet bed
  var c0 = G.c0, c1 = G.c1, cw = c1 - Math.max(0, c0), dt = ct + 20 * u, db = fl - 10 * u, dh = db - dt, wd = '';
  L = [[rect(c0, ct, c1 - c0, fl - ct + 6 * u), C.cab], [rect(c0, fl - 8 * u, c1 - c0 - (ph ? 8 : 0) * u, 14 * u), C.kick]];
  var cell = function (a, b, m, n, side) { var X = a * cw + 4 * u, Y = dt + b * dh + 4 * u, Z = m * cw - 8 * u, V = n * dh - 8 * u; L.push([rrect(X, Y, Z, V, 5 * u), C.cabLn], [rrect(X, Y, Z - 2.6 * u, V - 3.4 * u, 5 * u), C.cabDk]);
    if (n > 0.5) wd += rrect(X + 9 * u, Y + 26 * u, Z - 20 * u, V - 40 * u, 3 * u); L.push([rrect(side === 1 ? X + Z - 24 * u : side === -1 ? X + 10 * u : X + Z / 2 - 9 * u, Y + (n > 0.5 ? 11 * u : V / 2 - 3 * u), (side ? 14 : 18) * u, 6 * u, 3 * u), C.knob]); };
  if (ph) { cell(0, 0, 0.52, 0.27); cell(0.52, 0, 0.45, 0.27); cell(0, 0.27, 0.36, 0.73, 1); cell(0.36, 0.27, 0.61, 0.36); cell(0.36, 0.63, 0.61, 0.37); }
  else { cell(0, 0, 0.1, 1, 1); cell(0.1, 0.36, 0.1, 0.64, 1); cell(0.2, 0.36, 0.1, 0.64, -1); [0, 0.22, 0.5].forEach(function (b, j) { cell(0.3, b, 0.15, [0.22, 0.28, 0.5][j]); }); cell(0.45, 0, 0.22, 0.3); cell(0.45, 0.3, 0.11, 0.7, 1); cell(0.56, 0.3, 0.11, 0.7, -1); cell(0.87, 0, 0.13, 0.3, -1); cell(0.87, 0.3, 0.13, 0.7, -1);
    // the open bay: a quilted bed on the floor of it, bowls and towels on its shelf
    var bx = 0.67 * cw + 4 * u, bw = 0.2 * cw - 8 * u, by = dt + 4 * u, bh = dh - 8 * u; L.push([rect(bx, by, bw, bh), C.cabSh], [rect(bx, by, bw, 9 * u) + rect(bx, by + bh * 0.42 + 6 * u, bw, 9 * u) + rect(bx, by, 9 * u, bh), C.kick]); L = L.concat(vetmed_row(bx + 12 * u, bx + bw - 10 * u, by + bh * 0.42, u, [vetmed_it.towels(60, ['aqua', 'white', 'cor']), vetmed_it.box(42, 34, 'yel', 1), vetmed_it.bowls(['cor', 'metal'])], C, [1, 0.7])); L.push([rect(bx, by + bh * 0.42, bw, 6 * u), C.cabDk]);
    var A = vetmed_at(bx + bw / 2, by + bh, u); L.push([A.b('-70 -4,-76 -22,-66 -36,-46 -33,0 -30,46 -33,66 -36,76 -22,70 -4,40 0,-40 0'), C.aqua], [A.b('-70 -4,-74 -14,-40 -9,0 -8,40 -9,74 -14,70 -4,40 0,-40 0'), C.aquaDk], [A.b('-50 -19,-42 -28,0 -31,42 -28,50 -19,30 -13,-30 -13'), C.white], [A.b('-46 -17,-30 -18,0 -17,30 -18,46 -17,30 -13,-30 -13'), C.whiteDk]); }
  L.push([rect(c0, ct + 14 * u, c1 - c0, 9 * u), C.cabSh]);
  // sun on the cupboard fronts, over everything painted
  near.raw += vetmed_ps(L) + vetmed_st(wd, C.cabLn, n1(1.8 * u));
  if (!dk) { var sc = function (a, b, y, z) { var k = 0.34, f = function (v, yy) { return v + (fl - 8 * u - yy) * k; }; return poly([[f(a, y), y], [f(b, y), y], [f(b, z), z], [f(a, z), z]]); }, s0 = ct + 23 * u, s1 = fl + 6 * u, s2 = s0 + (s1 - s0) * 0.4;
    near.raw += P(sc(sx[0], sm - g, s0, s2 - g) + sc(sm + g, sx[1], s0, s2 - g) + sc(sx[0], sm - g, s2 + g, s1) + sc(sm + g, sx[1], s2 + g, s1), C.sun, C.sunC); }
  // the wooden top, with its joints and a few long lines of grain
  var ce = c1 + (ph ? 8 : 0) * u, gr = ''; (ph ? [[0.04, 0.4], [0.55, 0.36]] : [[0.02, 0.16], [0.24, 0.13], [0.42, 0.2], [0.68, 0.12], [0.85, 0.11]]).forEach(function (q, i) { gr += seg(q[0] * cw, ct + (i % 2 ? 4.5 : 1.5) * u, (q[0] + q[1]) * cw, ct + (i % 2 ? 4.5 : 1.5) * u); });
  L = [[rrect(c0, ct - 7 * u, ce - c0, 21 * u, 3 * u), C.top], [rect(c0, ct + 8 * u, ce - c0, 6 * u), C.topDk], [rect(c0, ct - 7 * u, ce - c0, 3 * u), C.topLt]];
  if (!dk) L.push([poly([[sx[0] + 100 * u, ct - 7 * u], [sx[1] + 100 * u, ct - 7 * u], [sx[1] + 92 * u, ct + 8 * u], [sx[0] + 92 * u, ct + 8 * u]]), C.topLt]);
  near.raw += vetmed_ps(L) + vetmed_st(gr, C.topLn, n1(1.6 * u));
  if (G.sink) { q = G.sink; near.raw += vetmed_ps([[rrect(q[0] - 66 * u, ct + 48 * u, 140 * u, 14 * u, 6 * u), C.cabSh], [rrect(q[0] - 70 * u, ct - 8 * u, 140 * u, 64 * u, 8 * u), C.white], [rrect(q[0] - 70 * u, ct + 44 * u, 140 * u, 12 * u, 6 * u) + rect(q[0] + 58 * u, ct, 12 * u, 50 * u), C.whiteDk], [rrect(q[0] - 74 * u, ct - 10 * u, 148 * u, 10 * u, 3 * u), C.white], [rect(q[0] - 70 * u, ct, 140 * u, 4 * u), C.uniLn]]); }
  // ---- on the counter, each with its shadow on the wall
  var top = ct - 7 * u, on = function (g, f, sh) { return g ? (sh ? P(sh(vetmed_at(g[0] + 15 * g[1] * u, top, g[1] * u)), C.lowSh) : '') + vetmed_g(g[0], top, g[1] * u, f(C)) : ''; };
  near.raw += on(G.plant, vetmed_plant, function (A) { return A.b('-31 0*,-31 -50*,-46 -80,-30 -70,-26 -112,-6 -84,16 -118,20 -78,44 -86,31 -50*,24 0*'); }) + (G.sink ? vetmed_g(G.sink[0] - 1 * u, top, u, vetmed_st('M0 -5 L0 -44 C0 -66 34 -66 34 -44 L34 -36', C.lowSh, 8)) + P(rrect(G.sink[0] + 50 * u, top - 26 * u, 20 * u, 26 * u, 5 * u), C.lowSh) + vetmed_g(G.sink[0] - 14 * u, top, u, vetmed_tap(C)) : '')
    + on(G.scope, vetmed_scope, function (A) { return A.b('-28 0*,-15 -8*,-15 -70*,8 -104*,20 -94*,6 -70*,20 -50,20 -10*,28 0*'); }) + on(G.scales, vetmed_scales, function (A) { return A.b('-66 -54*,-40 -40,40 -40,66 -54*,54 -36,36 -30*,36 0*,-36 0*,-36 -30*,-54 -36'); })
    + on(G.crate, vetmed_crate, function (A) { return A.q(-75, -112, 150, 112, 16) + A.q(-28, -130, 58, 22, 9); });
  // ---- in front: the stool, the exam table and the dog
  var T = G.table, s = T[2] * u, foot = G.foot - T[1], ds = G.dog * u, dx = T[0] + (ph ? 4 : 0) * u, sh = function (x, y, a, b) { return P(vetmed_e(x, y, a, b), C.shade, C.shadeO); };
  if (G.stool) near.raw += (dk ? sh(G.stool[0] + 12 * u, G.stool[1], 54 * u, 7 * u) : P(vetmed_b(vetmed_pts([[-34, 2], [0, -6], [34, -14], [64, -14], [70, -8], [60, -2], [20, 5], [-20, 8]].map(function (p) { return [G.stool[0] + (p[0] + 8) * u, G.stool[1] + p[1] * u]; }))), C.shade, C.shadeO)) + vetmed_g(G.stool[0], G.stool[1], G.stool[2] * u, vetmed_stool(C));
  if (!dk) near.raw += sh(T[0] + 26 * s, T[1] + foot - 2 * s, 196 * s, 14 * s);
  // at night the lamp makes one warm pool: on the floor round the table, on the wood, the mat and the dog
  if (dk) near.raw += P(vetmed_e(T[0], T[1] + foot, T[3] * 0.8 * s, 34 * s), C.pool1) + P(vetmed_e(T[0], T[1] + foot, T[3] * 0.62 * s, 25 * s), C.pool2) + sh(T[0], T[1] + foot + 1 * s, 138 * s, 9 * s);
  near.raw += vetmed_g(T[0], T[1], s, vetmed_table(foot / s, dk ? vetmed_LIT : C, T[3])) + P(vetmed_e(dx + 22 * ds, T[1] + 2 * s, 196 * ds, 5 * ds), C.matDk, 0.75) + vetmed_g(T[0], T[1], s, vetmed_cloth(C)) + (ANIM ? '' : vetmed_g(dx, T[1] + 1 * s, ds, vetmed_still(vetmed_dog(C))));
  // ---- the lamp
  if (G.lamp) { var l = G.lamp, ls = l[2] * u; near.raw += (dk ? '<defs><radialGradient id="vetmedBulb"><stop offset="0" stop-color="#FFF3CF" stop-opacity=".7"/><stop offset="1" stop-color="#FFE9B0" stop-opacity="0"/></radialGradient></defs>' + P(vetmed_e(l[0], l[1] + 4 * ls, 84 * ls, 40 * ls), 'url(#vetmedBulb)') : '') + vetmed_ps([[rect(l[0] - 1.5 * ls, -40, 3 * ls, l[1] + 40 - 40 * ls), C.cord], [vetmed_e(l[0], l[1], 15 * ls, 9 * ls), C.bulb], [vetmed_b([[l[0] - 52 * ls, l[1], 1], [l[0] - 44 * ls, l[1] - 30 * ls], [l[0] - 14 * ls, l[1] - 48 * ls], [l[0] + 14 * ls, l[1] - 48 * ls], [l[0] + 44 * ls, l[1] - 30 * ls], [l[0] + 52 * ls, l[1], 1]]), C.yel],
    [vetmed_b([[l[0] + 14 * ls, l[1] - 48 * ls, 1], [l[0] + 44 * ls, l[1] - 30 * ls], [l[0] + 52 * ls, l[1], 1], [l[0] + 26 * ls, l[1], 1], [l[0] + 24 * ls, l[1] - 26 * ls]]), C.yelDk], [vetmed_b([[l[0] - 38 * ls, l[1] - 8 * ls, 1], [l[0] - 32 * ls, l[1] - 27 * ls], [l[0] - 14 * ls, l[1] - 40 * ls, 1], [l[0] - 24 * ls, l[1] - 25 * ls], [l[0] - 29 * ls, l[1] - 8 * ls, 1]]), C.yelLt], [rrect(l[0] - 55 * ls, l[1] - 5 * ls, 110 * ls, 7 * ls, 3 * ls), C.yelDk]]); }
  if (ANIM) { ANIM.G = G; ANIM.at = {hen: [hen[0], sy + 1.5 * u, hen[1] * u], dog: [dx, T[1] + 1 * s, ds], cat: G.crate ? [G.crate[0], top, G.crate[1] * u] : null, table: [T[0], T[1] + foot, T[3] * s]}; }
  return {sky: sky, far: Lay(0), refl: refl, mid: mid, near: near};
};
