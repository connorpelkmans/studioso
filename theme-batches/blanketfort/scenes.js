// -- batch blanketfort
// ---------- how this scene is drawn ----------
// Lists of parts: {d: path, f: fill, s: stroke, w: its width, o: opacity}, or a group {t: [x, y, scale x, scale y, degrees], k: [parts]}.
// blanketfort_svg writes a list as SVG (the still scene); the engine can draw the very same lists on a canvas.
function blanketfort_F(d, f, o) { return {d: d, f: f, o: o}; }
function blanketfort_K(d, s, w, o) { return {d: d, s: s, w: w, o: o}; }
function blanketfort_G(x, y, s, k, rot, sy) { return {t: [x, y, s, sy == null ? s : sy, rot || 0], k: k}; }
function blanketfort_svg(list) { var r3 = function (v) { return Math.round(v * 1000) / 1000; };
  function one(p) { if (!p) return '';
    if (p.k) return '<g transform="translate(' + PT(p.t[0], p.t[1]) + ')' + (p.t[4] ? 'rotate(' + n1(p.t[4]) + ')' : '') + 'scale(' + r3(p.t[2]) + ' ' + r3(p.t[3]) + ')">' + p.k.map(one).join('') + '</g>';
    if (!p.d) return '';
    return '<path d="' + p.d.trim() + '" fill="' + (p.f || 'none') + '"' + (p.s ? ' stroke="' + p.s + '" stroke-width="' + n1(p.w) + '" stroke-linecap="round" stroke-linejoin="round"' : '') + (p.o != null ? ' opacity="' + p.o + '"' : '') + '/>'; }
  return list.map(one).join(''); }
function blanketfort_p(a) { return 'M' + a.map(function (p) { return PT(p[0], p[1]); }).join('L') + 'Z'; }
function blanketfort_e(x, y, rx, ry) { if (ry == null) ry = rx; return 'M' + PT(x - rx, y) + 'a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(2 * rx) + ' 0a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(-2 * rx) + ' 0Z'; }
// a smooth line through the points, as n points a piece
function blanketfort_curve(a, n) { var o = [], i, k; for (i = 0; i < a.length - 1; i++) { var p = a[Math.max(0, i - 1)], q = a[i], r = a[i + 1], s = a[Math.min(a.length - 1, i + 2)];
  for (k = 0; k < n; k++) { var t = k / n, u = t * t, v = u * t, f = function (j) { return 0.5 * (2 * q[j] + (r[j] - p[j]) * t + (2 * p[j] - 5 * q[j] + 4 * r[j] - s[j]) * u + (3 * q[j] - p[j] - 3 * r[j] + s[j]) * v); }; o.push([f(0), f(1)]); } } o.push(a[a.length - 1].slice()); return o; }

// ---------- colours ----------
var blanketfort_C = {
  L: {wallA: '#7DADDF', wallB: '#A6CAEC', trim: '#FFFFFF', trimD: '#BDD3EA', floor: '#C9D9EA', floorB: '#ABC3DC', plank: '#BACDE2', seam: '#9DB6D1', sun: '#FFF8DF',
    skyA: '#6DB9F0', skyB: '#D3ECFC', hill: '#A5D8B0', hillD: '#74BC85', tree: '#5FB47A', treeD: '#479B65', trunk: '#A97C52', cloud: '#FFFFFF', house: ['#FFFFFF', '#FFE2A8', '#CFE0F4'], roof: ['#F58F7C', '#5F8FCB', '#E87866'], win: '#7FAEDD', cur: '#FFD26A', curD: '#F8C557', curL: '#FFE196',
    shBack: '#88B1DC', shBackD: '#77A3D3', shFr: '#D5E5F5', shD: '#9FBEDF', door: '#C5D9EE', b: ['#6796CF', '#4F79B4', '#CFE0F3', '#F8CE7C', '#F5A494', '#86C0AB', '#EEF4FB', '#7BA8DD'], bl: '#EEF4FB', bd: '#3F689F',
    sofa: '#4680C4', sofaL: '#6D9FDA', sofaD: '#3367A6', sofaDD: '#2E5994', cloth: '#FFFFFF', str: '#5A94D9', hem: '#2F62A8', two: '#FFD884', inA: '#FFF6D2', inB: '#FFD778', inD: '#F7BC52', inS: '#D9922F', lan: '#FFFFFF', pale: '#BBD8F5',
    wood: '#E5A866', woodL: '#F6CB95', woodD: '#C17F43', wire: '#2C5088', bulb: '#FFCB3D', pin: '#F2B469', coral: '#FF7B64', coralD: '#DB5A46', coralL: '#FFB3A3', yel: '#FFC843', yelD: '#EBA326', white: '#FFFFFF', whiteD: '#D3E0F0', navy: '#2F5E9F', navyD: '#244B83',
    rug: '#6CA3E0', rugL: '#FFFFFF', rugM: '#A6CBF1', shade: '#1F4680', so: 0.2, leaf: '#4DAE6E', leafD: '#328A53', lamp: '#FFDC8A', lampD: '#F4C055', pole: '#416FAA', catO: '#F7A049', catOd: '#DD8230', catK: '#3E4D6C', catKd: '#2E3B57', nose: '#F28C80', ink: '#253F6B', bear: '#CB8C55', bearL: '#EBC190', bearD: '#A96E3D', kraft: '#DDAE74', kraftL: '#EFCB99', kraftD: '#BD8B53', cocoa: '#8A5638'},
  D: {wallA: '#080F25', wallB: '#0C1733', trim: '#253C6E', trimD: '#1B2D58', floor: '#14214A', floorB: '#0F1A39', plank: '#121D42', seam: '#0D1734', sun: '#8FAEE6',
    skyA: '#0A1330', skyB: '#1C3166', hill: '#14284F', hillD: '#112145', tree: '#0D2440', treeD: '#0B1E38', trunk: '#0F2947', cloud: '#2A4076', house: ['#263C6E', '#213563', '#2C4376'], roof: ['#192B56', '#15254C', '#1D305E'], win: '#FFD67A', cur: '#1D2E60', curD: '#182754', curL: '#2A4075',
    shBack: '#0C1736', shBackD: '#09122D', shFr: '#1A2B54', shD: '#152449', door: '#17274E', b: ['#1F3A70', '#192E5B', '#314675', '#75643F', '#5C3F5B', '#224852', '#415588', '#254276'], bl: '#5468A0', bd: '#132143',
    sofa: '#192C5A', sofaL: '#223A70', sofaD: '#152651', sofaDD: '#122145', cloth: '#A3B4DC', str: '#3A62A2', hem: '#294E8C', two: '#D3A548', inA: '#FFF1B8', inB: '#FFC45A', inD: '#CF7A2C', inS: '#A9602A', lan: '#FFF9DF', pale: '#6480B8',
    wood: '#9E6A44', woodL: '#C48F5E', woodD: '#6E4733', wire: '#16264E', bulb: '#FFD766', pin: '#D79A5C', coral: '#D06558', coralD: '#A24944', coralL: '#D99A97', yel: '#D9A344', yelD: '#AC7834', white: '#BDCBEA', whiteD: '#8A9DC9', navy: '#234480', navyD: '#1A3465',
    rug: '#213A70', rugL: '#546FA6', rugM: '#2A4579', shade: '#070E26', so: 0.36, leaf: '#3E8F78', leafD: '#2C7062', lamp: '#FFDD8C', lampD: '#EDB654', pole: '#1F3361', catO: '#C98142', catOd: '#A4622F', catK: '#1C2748', catKd: '#141D38', nose: '#B9686C', ink: '#0F1B3A', bear: '#B0774A', bearL: '#DDAE7C', bearD: '#82543A', kraft: '#6F5C57', kraftL: '#87705F', kraftD: '#5B4A4E', cocoa: '#4E3436'}
};

// ---------- where things stand ----------
// S: one unit of the room; k: one unit of the fort; cx: its middle; by: the floor it stands on; fl: where the wall meets the floor
function blanketfort_lay(W, H) { var ph = H > W * 1.1, S = ph ? W / 390 : Math.min(H / 800, W / 1080), k = ph ? 0.54 * S : S;
  return {ph: ph, S: S, k: k, cx: ph ? W * 0.56 : Math.min(W / 2 + 176 * S, W - 392 * S), by: ph ? H * 0.855 : H * 0.94, fl: ph ? H * 0.775 : H * 0.81}; }
// the fort's roof: O its top edge and I the hem toward us, matched points from the left foot over the broom to the right foot
function blanketfort_sheet(g) { var k = g.k, f = function (a) { return blanketfort_curve(a.map(function (p) { return [g.cx + p[0] * k, g.by - p[1] * k]; }), 8); };
  return {O: f([[-394, 0], [-381, 90], [-360, 190], [-328, 282], [-274, 340], [-206, 350], [-152, 355], [-98, 377], [-46, 416], [2, 452], [50, 418], [102, 376], [154, 352], [208, 348], [272, 334], [322, 274], [354, 180], [376, 84], [388, 0]]),
    I: f([[-262, 0], [-261, 80], [-258, 160], [-255, 216], [-240, 243], [-200, 240], [-150, 247], [-98, 280], [-46, 322], [2, 350], [50, 324], [100, 282], [152, 249], [202, 240], [242, 240], [255, 216], [259, 150], [263, 74], [267, 0]])}; }

// ---------- things ----------
// a ladder-back chair, its back to us: 338 tall, standing on 0,0
function blanketfort_chair(C) { var F = blanketfort_F;
  return [F('M-37 -150H-29L-25 -22H-33ZM28 -150H36L33 -20H25Z', C.woodD), F('M-52 -161H52L49 -141H-50Z', C.woodD), F(rect(-52, -162, 104, 9), C.wood), F(rect(-47, -84, 94, 9) + rect(-47, -47, 94, 8), C.woodD),
    F('M-45 -278C-16 -289 18 -289 45 -278V-254C16 -265 -16 -265 -45 -254ZM-45 -229C-16 -240 18 -240 45 -229V-206C16 -216 -16 -216 -45 -206Z', C.wood), F('M-45 -260C-16 -271 18 -271 45 -260V-254C16 -265 -16 -265 -45 -254ZM-45 -212C-16 -222 18 -222 45 -212V-206C16 -216 -16 -216 -45 -206Z', C.woodD),
    F(rrect(-57, -340, 14, 340, 6) + rrect(43, -340, 14, 340, 6), C.wood), F(rect(-47.5, -334, 4.5, 332) + rect(52.500, -334, 4.5, 332), C.woodD), F(rect(-55, -334, 2.4, 330) + rect(45, -334, 2.4, 330), C.woodL)]; }
// a broom, bristles up, h tall
function blanketfort_broom(C, h) { var F = blanketfort_F, K = blanketfort_K, Y = function (v) { return n1(v - h); };
  return [F(rect(-6, 90 - h, 12, h - 90), C.wood), F(rect(1.5, 90 - h, 4.5, h - 90), C.woodD), F('M-14 ' + Y(92) + 'C-18 ' + Y(72) + ' -40 ' + Y(50) + ' -48 ' + Y(8) + 'L-37 ' + Y(12) + 'L-29 ' + Y(2) + 'L-19 ' + Y(9) + 'L-9 ' + Y(-2) + 'L3 ' + Y(7) + 'L14 ' + Y(0) + 'L24 ' + Y(9) + 'L37 ' + Y(3) + 'L47 ' + Y(13) + 'C38 ' + Y(50) + ' 17 ' + Y(72) + ' 14 ' + Y(92) + 'Z', C.yel),
    F('M14 ' + Y(92) + 'C17 ' + Y(72) + ' 38 ' + Y(50) + ' 47 ' + Y(13) + 'L37 ' + Y(3) + 'L31 ' + Y(6) + 'C26 ' + Y(44) + ' 10 ' + Y(66) + ' 5 ' + Y(92) + 'Z', C.yelD), K('M-30 ' + Y(18) + 'L-14 ' + Y(60) + 'M-12 ' + Y(16) + 'L-6 ' + Y(60) + 'M8 ' + Y(18) + 'L4 ' + Y(60), C.yelD, 2.4), F('M-29 ' + Y(52) + 'Q0 ' + Y(60) + ' 29 ' + Y(52) + 'L26 ' + Y(58) + 'Q0 ' + Y(66) + ' -26 ' + Y(58) + 'Z', C.coral)]; }
function blanketfort_cushion(a, b, w, st) { var o = 'M' + PT(-w, -w * 0.9) + 'Q0 ' + n1(-w * 0.78) + ' ' + PT(w, -w * 0.9), e = 'Q' + n1(w * 0.88) + ' 0 ' + PT(w, w * 0.9) + 'Q0 ' + n1(w * 0.8) + ' ' + PT(-w, w * 0.9), F = blanketfort_F;
  return [F(o + e + 'Q' + n1(-w * 0.88) + ' 0 ' + PT(-w, -w * 0.9) + 'Z', a), st ? F([-0.62, -0.1, 0.42].map(function (u) { return blanketfort_p([[w * u, -w * 0.81], [w * (u + 0.22), -w * 0.81], [w * (u + 0.22), w * 0.82], [w * u, w * 0.82]]); }).join(''), st) : null, F('M' + PT(w, -w * 0.9) + e + 'Q' + PT(w * 0.62, w * 0.66) + ' ' + PT(w, -w * 0.9) + 'Z', b, st ? 0.55 : 1)]; }
// two clouds, not the same
function blanketfort_cloud(x, y, s, big) { return big ? 'M' + PT(x - 34 * s, y) + 'c' + PT(-3 * s, -11 * s) + ' ' + PT(8 * s, -17 * s) + ' ' + PT(15 * s, -12 * s) + 'c' + PT(3 * s, -16 * s) + ' ' + PT(26 * s, -18 * s) + ' ' + PT(31 * s, -3 * s) + 'c' + PT(10 * s, -5 * s) + ' ' + PT(23 * s, 3 * s) + ' ' + PT(20 * s, 15 * s) + 'Z'
  : 'M' + PT(x - 26 * s, y) + 'c' + PT(0, -9 * s) + ' ' + PT(11 * s, -13 * s) + ' ' + PT(18 * s, -7 * s) + 'c' + PT(5 * s, -9 * s) + ' ' + PT(21 * s, -7 * s) + ' ' + PT(22 * s, 1 * s) + 'c' + PT(6 * s, -1 * s) + ' ' + PT(9 * s, 3 * s) + ' ' + PT(8 * s, 6 * s) + 'Z'; }
// the sofa's near end: its arm is 0..190 across, the rest goes off to the left
function blanketfort_sofa(C) { var F = blanketfort_F, K = blanketfort_K;
  return [F('M-420 -60V-424C-260 -444 -60 -448 -6 -434C24 -426 34 -412 34 -388V-60Z', C.sofa), F('M-420 -424C-260 -444 -60 -448 -6 -434C24 -426 34 -412 34 -388V-374C20 -402 -4 -412 -40 -416C-140 -424 -280 -418 -420 -404Z', C.sofaL), F('M-420 -238C-190 -250 -40 -248 14 -236V-120H-420Z', C.sofaL), F('M-420 -160C-190 -146 -40 -148 14 -158V-60H-420Z', C.sofa),
    F('M22 -14H46L42 14H28ZM146 -14H170L164 14H150Z', C.woodD), F('M4 -10C-3 -110 0 -200 -9 -262C-16 -318 26 -336 94 -338C166 -339 206 -318 200 -262C194 -196 197 -104 189 -10Z', C.sofa), F('M189 -10C197 -104 194 -196 200 -262C206 -318 166 -339 94 -338C140 -328 166 -304 162 -258C156 -180 160 -96 150 -10Z', C.sofaD),
    F('M94 -338C26 -336 -16 -318 -9 -262C-7 -244 -5 -226 -4 -206C2 -250 4 -286 26 -306C44 -322 70 -330 94 -338Z', C.sofaL), K('M28 -22C24 -110 29 -190 23 -258C21 -296 49 -312 95 -313C143 -314 170 -297 167 -258C162 -180 166 -100 161 -22', C.sofaL, 3)]; }
// a throw over that arm, its ends knotted into a fringe
function blanketfort_throw(C) { var F = blanketfort_F, K = blanketfort_K, fr = '', i, band = function (y, h) { return 'M22 ' + y + 'Q88 ' + (y + 7) + ' 154 ' + y + 'V' + (y + h) + 'Q88 ' + (y + h + 7) + ' 22 ' + (y + h) + 'Z'; }; for (i = 0; i < 12; i++) fr += seg(27 + i * 11, -142 + 6 * Math.sin((i + 0.5) / 12 * Math.PI), 27 + i * 11, -126 + 6 * Math.sin((i + 0.5) / 12 * Math.PI));
  return [F('M154 -316L164 -300L160 -140L154 -146Z', C.shade, 0.22), K(fr, C.coral, 4.4), F('M22 -146V-318C40 -344 134 -346 154 -318V-146Q88 -139 22 -146Z', C.coral), F(band(-268, 12) + band(-249, 5) + band(-196, 12) + band(-177, 5), C.white), F('M128 -334C140 -331 149 -326 154 -318V-146Q140 -144 126 -143C132 -200 134 -280 128 -334Z', C.coralD, 0.42), F('M22 -318C30 -330 48 -337 66 -340C50 -328 40 -300 40 -276L22 -272Z', C.coralL, 0.55)]; }
// a calico cat asleep on the arm, 0,0 where it lies: one paw and its tail hang down
function blanketfort_cat(C) { var F = blanketfort_F, K = blanketfort_K, G = blanketfort_G;
  return [F('M-88 -20C-108 0 -108 40 -98 78C-94 98 -78 100 -76 86C-86 50 -84 20 -66 0Z', C.catK), F('M-98 78C-94 98 -78 100 -76 86C-78 78 -80 72 -81 66L-101 64Z', C.white),
    F('M-96 8C-106 -24 -98 -58 -74 -76C-44 -96 -8 -98 24 -90C56 -80 78 -62 84 -34L88 10C70 16 50 2 20 4C-20 2 -50 2 -62 12C-74 18 -90 18 -96 8Z', C.white), F('M4 -94C20 -94 38 -88 52 -78C48 -66 34 -70 26 -62C14 -58 2 -70 4 -94Z', C.catO), F('M-96 8C-106 -24 -98 -58 -74 -76C-62 -84 -48 -89 -34 -91C-20 -80 -26 -66 -36 -58C-20 -50 -8 -30 -12 4C-34 2 -52 4 -62 12C-74 18 -90 18 -96 8Z', C.catK),
    F('M-52 4C-58 -14 -44 -26 -26 -22C-12 -18 -8 -8 -10 4Z', C.white), F('M22 4C16 -8 16 -22 26 -32L44 -12C58 -6 74 -4 88 2V9C70 15 50 2 22 4Z', C.whiteD),
    G(58, -36, 1, [F('M-38 -14C-41 -34 -38 -52 -34 -64C-22 -56 -12 -44 -6 -30Z', C.catO), F('M-31 -24C-33 -36 -33 -46 -31 -52C-24 -46 -18 -38 -15 -30Z', C.nose), F('M8 -32C14 -46 24 -56 36 -62C39 -48 38 -32 35 -16Z', C.catK), F('M15 -31C19 -40 26 -47 32 -51C34 -42 34 -32 32 -24Z', C.nose),
      F('M-41 0C-41 -24 -23 -37 0 -37C24 -37 41 -24 41 0C41 20 22 30 0 30C-22 30 -41 20 -41 0Z', C.white), F('M-41 0C-41 -24 -23 -37 -2 -37C0 -22 -6 -8 -18 -4C-28 0 -34 6 -38 13C-40 9 -41 5 -41 0Z', C.catO), F('M6 -37C26 -35 41 -22 41 0C41 5 40 9 38 13C32 0 22 -2 18 -8C12 -16 8 -26 6 -37Z', C.catK), F('M-29 21C-10 27 14 26 32 18C22 32 -14 36 -29 21Z', C.whiteD),
      K('M-24 3C-20 8 -13 8 -9 4M12 4C16 9 23 8 27 3', C.ink, 2.8), F('M-3 10H6L1.6 15Z', C.nose), K('M1.6 15V19', C.ink, 1.8)]),
    F('M24 -6C18 14 18 34 26 41C35 46 45 41 44 30C43 16 48 4 48 -8Z', C.white), F('M34 43C41 43 45 38 44 30C43 16 48 4 48 -8H38C36 10 34 26 34 43Z', C.whiteD)]; }
// a teddy bear, sitting: 158 tall
function blanketfort_teddy(C) { var F = blanketfort_F, K = blanketfort_K, E = blanketfort_e;
  return [F(E(-33, -143, 16) + E(33, -143, 16), C.bear), F(E(-33, -142, 8.500) + E(33, -142, 8.500), C.bearL), F('M-40 -26C-46 -64 -30 -88 0 -88C30 -88 46 -64 40 -26C30 0 -30 0 -40 -26Z', C.bear), F('M40 -26C46 -64 30 -88 6 -88C24 -76 30 -40 14 -6C26 -8 36 -14 40 -26Z', C.bearD), F(E(-2, -42, 22, 26), C.bearL),
    F('M-34 -80C-54 -72 -64 -52 -62 -36C-59 -24 -44 -25 -42 -37C-41 -48 -36 -56 -27 -62Z', C.bear), F('M34 -80C54 -72 64 -52 62 -36C59 -24 44 -25 42 -37C41 -48 36 -56 27 -62Z', C.bear), F('M52 -67C60 -58 63 -47 62 -36C59 -24 44 -25 42 -37C52 -38 55 -52 52 -67Z', C.bearD),
    F(E(-42, -18, 22, 20) + E(42, -18, 22, 20), C.bear), F(E(-43, -18, 13, 12.500) + E(43, -18, 13, 12.500), C.bearL), F(E(0, -114, 45, 38), C.bear), F('M12 -150.600C36 -147 45 -132 45 -114C45 -94 28 -78 6 -76.300C28 -88 34 -126 12 -150.600Z', C.bearD), F(E(-1, -101, 19, 15), C.bearL),
    F('M-8 -110C-5 -114 3 -114 6 -110C5 -104 1 -102 -1 -102C-3 -102 -7 -104 -8 -110Z', C.ink), K('M-1 -102V-95', C.ink, 2), F(E(-19, -120, 4.4) + E(17, -120, 4.4), C.ink), F(E(-17.600, -121.600, 1.4) + E(18.400, -121.600, 1.4), C.white),
    F('M0 -78C-10 -88 -24 -90 -24 -78C-24 -66 -10 -68 0 -78ZM0 -78C10 -88 24 -90 24 -78C24 -66 10 -68 0 -78Z', C.navy), F(E(0, -78, 5.500), C.navyD)]; }
// popcorn: four different pieces, about 24 across; and an enamel bowl of it, 150 across
var blanketfort_POP = ['M-11 2C-14 -5 -8 -11 -3 -8C0 -14 9 -12 8 -5C14 -4 13 5 7 5C6 12 -3 12 -4 7C-9 9 -12 6 -11 2Z', 'M-9 -4C-9 -10 -2 -12 1 -8C6 -12 13 -7 10 -1C14 3 9 10 4 7C0 12 -8 10 -7 5C-13 4 -13 -3 -9 -4Z', 'M-10 5C-14 0 -10 -7 -5 -6C-5 -12 4 -13 6 -8C12 -8 13 0 9 2C11 8 4 11 0 8C-4 12 -11 10 -10 5Z', 'M-8 -7C-4 -13 4 -11 5 -6C11 -7 14 1 9 4C9 10 1 11 -1 7C-6 11 -12 6 -10 1C-14 -2 -12 -7 -8 -7Z'];
function blanketfort_pop(C, i, x, y, s) { return blanketfort_G(x, y, s, [blanketfort_F(blanketfort_POP[i % 4], C.white), blanketfort_F('M-9 3C-5 6 5 5 9 0C10 7 4 9 0 7C-4 11 -10 9 -9 3Z', C.whiteD), i % 3 ? null : blanketfort_F('M-3 -3C1 -7 6 -4 5 -1C2 -2 0 1 -3 -3Z', C.yel)], hash(i + 9) * 360); }
function blanketfort_bowl(C) { var F = blanketfort_F, o = [F('M-66 -64C-60 -82 -40 -88 -30 -100C-14 -100 -8 -112 8 -108C20 -110 28 -98 42 -94C54 -90 64 -80 66 -64Z', C.whiteD)];
  [[-54, -68], [-36, -74], [-16, -72], [4, -74], [26, -72], [46, -74], [58, -67], [-46, -83], [-26, -89], [-4, -92], [18, -91], [38, -85], [-12, -105], [10, -108]].forEach(function (p, i) { o.push(blanketfort_pop(C, i * 3 + 1, p[0], p[1], 1 + hash(i) * 0.2)); });
  o.push(F('M-74 -66C-40 -58 40 -58 75 -66C74 -30 52 -4 34 1H-32C-54 -4 -74 -32 -74 -66Z', C.coral), F('M75 -66C64 -63 54 -62 46 -61C44 -34 30 -10 8 1H34C52 -4 74 -30 75 -66Z', C.coralD), F('M-72 -48C-40 -40 40 -40 73 -48C71 -40 69 -34 66 -28C40 -21 -40 -21 -66 -28C-69 -34 -71 -40 -72 -48Z', C.white), F('M73 -48C62 -45 50 -43.500 41 -43C39 -36 36 -30 32 -24C46 -25 57 -26 66 -28C69 -34 71 -40 73 -48Z', C.whiteD), F('M-75 -69C-40 -61 40 -61 76 -69V-62C40 -54 -40 -54 -75 -62Z', C.coralD)); return o; }
function blanketfort_mug(C) { var F = blanketfort_F, K = blanketfort_K; return [K('M24 -42C44 -46 46 -16 23 -15', C.navyD, 7), F('M-26 -53H26L23 -6C18 3 -18 3 -23 -6Z', C.navy), F('M26 -53L23 -6C19 0 10 2 2 1.500C10 -14 13 -34 12 -53Z', C.navyD), F('M-25.200 -40H25.200L24.200 -27H-24.200Z', C.white), F('M12 -40H25.200L24.200 -27H10.500Z', C.whiteD), F(blanketfort_e(0, -53, 26, 6), C.white), F(blanketfort_e(0, -52.500, 21.500, 4.200), C.cocoa), F(blanketfort_e(-7, -54, 6, 2.600) + blanketfort_e(6, -52.500, 6.500, 2.600), C.white)]; }
// a rocket made from cardboard boxes, painted as far as the tape: 470 tall
function blanketfort_rocket(C) { var F = blanketfort_F, K = blanketfort_K, E = blanketfort_e;
  return [F('M-78 -130L-146 0H-74Z', C.kraftD), F('M-78 -130L-146 0H-132L-77 -106Z', C.kraftL), F('M-78 -332L62 -334L68 0H-74Z', C.kraft), F('M62 -334L104 -324L110 -4L68 0Z', C.kraftD), F('M-78 -332L62 -334L65 -168L-76 -166Z', C.coral), F('M62 -334L104 -324L107 -166L65 -168Z', C.coralD), F('M-76 -166L65 -168L65.300 -150L-75.800 -148ZM65 -168L107 -166V-150L65.300 -150Z', C.white), F('M65 -168L107 -166V-150L65.300 -150Z', C.whiteD),
    F('M-98 -322C-62 -364 -16 -428 4 -474C28 -430 78 -364 122 -318C78 -302 -44 -300 -98 -322Z', C.kraftL), F('M4 -474C28 -430 78 -364 122 -318C104 -311 82 -307 58 -305C48 -360 26 -422 4 -474Z', C.kraft), F('M-98 -322C-44 -300 78 -302 122 -318L119 -308C76 -290 -44 -289 -94 -311Z', C.kraftD),
    F(E(-6, -244, 46), C.white), F(E(-6, -244, 33), C.navy), F('M-6 -277A33 33 0 0 1 -6 -211A44 44 0 0 0 -6 -277Z', C.navyD), F('M-26 -256A24 24 0 0 1 -8 -270L-6 -264A18 18 0 0 0 -20 -252Z', C.pale),
    F('M-50 -112L-34 -92H-43V-62H-57V-92H-66ZM-12 -112L4 -92H-5V-62H-19V-92H-28ZM-66 -52H4V-46H-66Z', C.kraftD), F('M50 0L58 -126L150 6Z', C.kraftL), F('M58 -126L150 6L138 5L57 -108Z', C.kraft)]; }
// one patch of the quilt; q(a, b) is a point on it. o: the plain colours, t: the prints on top
function blanketfort_patch(o, t, C, ch, q, k) { var P = blanketfort_p, add = function (m, c, d) { m[c] = (m[c] || '') + d; }, R = function (a, b, c, d) { return P([q(a, b), q((a + c) / 2, b), q(c, b), q(c, d), q((a + c) / 2, d), q(a, d)]); }, all = R(0, 0, 1, 1), dot = function (a, b, r) { var p = q(a, b); return blanketfort_e(p[0], p[1], r * k); };
  var base = {C: 'coral', B: 'str', N: 'navy', Y: 'yel', P: 'pale', d: 'coral', n: 'navy', p: 'yel', f: 'pale', g: 'cloth', w: 'cloth', x: 'cloth', z: 'cloth', s: 'str'}[ch]; add(o, C[base], all);
  if (ch === 'd') add(t, C.cloth, [[0.2, 0.25], [0.5, 0.25], [0.8, 0.25], [0.35, 0.52], [0.65, 0.52], [0.2, 0.78], [0.5, 0.78], [0.8, 0.78]].map(function (p) { return dot(p[0], p[1], 2.7); }).join(''));
  if (ch === 'n') add(t, C.cloth, [[0.27, 0.3], [0.73, 0.3], [0.5, 0.54], [0.27, 0.78], [0.73, 0.78]].map(function (p) { return P([q(p[0] - 0.08, p[1]), q(p[0], p[1] - 0.11), q(p[0] + 0.08, p[1]), q(p[0], p[1] + 0.11)]); }).join(''));
  if (ch === 'p') add(t, C.cloth, [[0.26, 0.28], [0.74, 0.32], [0.5, 0.72]].map(function (p) { return R(p[0] - 0.12, p[1] - 0.035, p[0] + 0.12, p[1] + 0.035) + R(p[0] - 0.032, p[1] - 0.14, p[0] + 0.032, p[1] + 0.14); }).join(''));
  if (ch === 'f') { var z = '', i; for (i = 0; i < 5; i++) { var p = q(0.5, 0.5), an = i * 1.2566 - 1.57; z += blanketfort_e(p[0] + Math.cos(an) * 8 * k, p[1] + Math.sin(an) * 8 * k, 6.4 * k); } add(t, C.cloth, z); add(t, C.yel, dot(0.5, 0.5, 4.6)); }
  if (ch === 'g') { add(t, C.pale, [0, 0.4, 0.8].map(function (a) { return R(a, 0, a + 0.2, 1) + R(0, a, 1, a + 0.2); }).join('')); add(t, C.str, [0, 0.4, 0.8].map(function (a) { return [0, 0.4, 0.8].map(function (b) { return R(a, b, a + 0.2, b + 0.2); }).join(''); }).join('')); }
  if (ch === 'w') add(t, C.coral, [0.08, 0.32, 0.56, 0.8].map(function (b) { return R(0, b, 1, b + 0.12); }).join(''));
  if (ch === 'x') add(t, C.navy, P([q(0.5, 0.5), q(0, 0), q(0.5, 0)]) + P([q(0.5, 0.5), q(1, 0), q(1, 0.5)]) + P([q(0.5, 0.5), q(1, 1), q(0.5, 1)]) + P([q(0.5, 0.5), q(0, 1), q(0, 0.5)]));
  if (ch === 'z') add(t, C.yel, P([q(0, 1), q(0, 0), q(0.5, 0), q(1, 0)]));
  if (ch === 's') add(t, C.cloth, P([q(0.5, 0.08), q(0.62, 0.38), q(0.92, 0.5), q(0.62, 0.62), q(0.5, 0.92), q(0.38, 0.62), q(0.08, 0.5), q(0.38, 0.38)])); }

// ---------- what stands on the shelves: each about 70 tall, standing on 0,0 ----------
function blanketfort_things(C) { var F = blanketfort_F, K = blanketfort_K, E = blanketfort_e, P = blanketfort_p, B = C.b;
  return {
    globe: [F(E(0, -3, 17, 4) + rect(-2, -18, 4, 16), B[3]), K('M-20 -60A27 27 0 0 0 14 -18', B[3], 3.4), F(E(1, -42, 23), B[7]), F('M-14 -56C-6 -64 4 -62 4 -55C4 -49 -4 -50 -6 -44C-10 -42 -18 -48 -14 -56ZM6 -44C14 -48 22 -44 20 -36C16 -28 10 -26 8 -32C6 -36 2 -40 6 -44Z', B[5])],
    boat: [F('M-30 -20H32L22 -4H-22Z', B[4]), F(rect(-30, -21, 62, 4) + rect(-1.5, -68, 3, 48), B[1]), F('M-4 -64V-26H-26Z', B[6]), F('M5 -58V-26H26Z', B[2]), F(rect(-20, -4, 40, 4), B[3])],
    clock: [F(P([[-16, 0], [-10, 0], [-6, -10], [-12, -12]]) + P([[16, 0], [10, 0], [6, -10], [12, -12]]) + E(-14, -53, 8) + E(14, -53, 8), B[1]), F(E(0, -30, 25), B[4]), F(E(0, -30, 19), B[6]), K('M0 -30V-43M0 -30L9 -25', C.bd, 2.6)],
    jar: [F(P([[-9, -30], [-4, -30], [-8, -66], [-13, -65]]) + P([[-14, -66], [-7, -67], [-11.5, -74]]), B[4]), F(P([[0, -30], [5, -30], [6, -72], [1, -72]]) + P([[0.5, -73], [6.5, -73], [3.5, -80]]), B[3]), F(P([[7, -30], [12, -30], [18, -60], [13, -61]]) + P([[12, -62], [19, -60.5], [17, -68]]), B[5]), F(rrect(-17, -40, 34, 40, 5), B[6]), F(rect(-17, -28, 34, 10), B[0])],
    blocks: [F(rect(-37, -24, 24, 24), B[4]), F(rect(-12, -24, 24, 24), B[3]), F(rect(13, -24, 24, 24), B[0]), F(rect(-25, -48, 24, 24), B[5]), F(rect(1, -48, 24, 24), B[2]), F('M-26 -48L-13 -68L0 -48Z', B[1]), F(E(-25, -12, 6) + rect(19, -18, 12, 12), B[6]), F('M0 -18L7 -7H-7Z', B[6])],
    frame: [F(rrect(-29, -70, 58, 70, 3), B[6]), F(rect(-21, -62, 42, 54), B[2]), F('M-21 -8V-26C-12 -32 -4 -22 4 -26S18 -32 21 -28V-8Z', B[5]), F(E(-6, -36, 6) + 'M-15 -8C-15 -34 3 -34 3 -8Z', B[1]), F(E(9, -30, 5) + 'M1 -8C1 -28 17 -28 17 -8Z', B[4])],
    plant: [F('M0 -28C-16 -34 -20 -48 -17 -60C-6 -54 0 -44 0 -28ZM0 -28C14 -32 24 -42 24 -56C10 -54 1 -44 0 -28Z', C.leafD), F('M0 -26C-8 -42 -4 -62 4 -70C12 -56 10 -40 0 -26ZM0 -26C-12 -24 -26 -30 -32 -42C-18 -44 -6 -38 0 -26ZM0 -26C12 -22 26 -26 32 -36C20 -40 8 -36 0 -26Z', C.leaf), F(P([[-18, -30], [18, -30], [13, 0], [-13, 0]]), B[4]), F(rect(-20, -33, 40, 8), B[4]), F(rect(-20, -26, 40, 2), C.coralD)],
    box: [F(rrect(-40, -52, 80, 52, 4), B[2]), F(rrect(-43, -60, 86, 14, 4), B[0]), F(rrect(-13, -36, 26, 15, 3), B[6]), F(rect(-8, -30, 16, 3), B[0])],
    radio: [K('M26 -46L44 -78', B[1], 2.6), F('M-24 -50V-58Q-24 -62 -20 -62H20Q24 -62 24 -58V-50H18V-56H-18V-50Z', B[1]), F(rrect(-42, -50, 84, 50, 8), B[4]), F(rrect(-35, -42, 34, 34, 5), B[6]), F([-37, -30, -23, -16].map(function (v) { return rect(-31, v, 26, 3); }).join(''), B[1]), F(rrect(6, -42, 28, 14, 3), B[6]), F(rect(18, -42, 2.4, 14), C.coralD), F(E(13, -14, 5.5) + E(28, -14, 5.5), B[3])],
    games: [F(rrect(-42, -20, 84, 20, 2), B[0]), F(rrect(-38, -38, 78, 18, 2), B[3]), F(rrect(-40, -57, 74, 19, 2), B[5]), F(rrect(-30, -71, 60, 14, 2), B[4]), F(rect(-34, -15, 30, 10) + rect(-32, -52, 26, 9) + rect(-22, -67, 28, 6), B[6]), F(rect(-30, -33, 34, 8), B[1]), F(E(28, -10, 5) + E(17, -10, 5) + P([[14, -44], [20, -53], [26, -44]]), B[6]), F(E(26, -29, 5), B[4])],
    train: [F(rrect(-40, -34, 26, 26, 3), B[0]), F(rect(-43, -40, 32, 7), B[1]), F(rrect(-12, -28, 40, 20, 6), B[4]), F(rect(14, -42, 9, 15) + P([[10, -42], [27, -42], [24, -49], [13, -49]]), B[1]), F(rect(-34, -29, 13, 11), B[6]), F(rect(-4, -28, 5, 20), B[3]), F('M28 -8H38L30 -20H28Z', B[1]), F(E(-30, -7, 7) + E(-6, -7, 7) + E(14, -7, 7), C.bd), F(E(-30, -7, 2.6) + E(-6, -7, 2.6) + E(14, -7, 2.6), B[6])],
    vase: [K('M0 -30C-2 -44 -10 -50 -12 -58M0 -30C0 -46 2 -54 2 -66M0 -30C4 -42 12 -46 15 -54', C.leafD, 2.4), F('M-19 -58C-19 -68 -15 -70 -12 -66C-9 -70 -5 -68 -5 -58Q-12 -52 -19 -58ZM-5 -66C-5 -76 -1 -78 2 -74C5 -78 9 -76 9 -66Q2 -60 -5 -66ZM8 -54C8 -64 12 -66 15 -62C18 -66 22 -64 22 -54Q15 -48 8 -54Z', B[3]), F('M-8 -36H8C6 -28 16 -22 14 -10C13 -3 8 0 0 0C-8 0 -13 -3 -14 -10C-16 -22 -6 -28 -8 -36Z', B[1]), F('M-14.500 -14H14.500L14 -8H-14Z', B[2])],
    shell: [F('M-30 0C-32 -20 -16 -36 0 -36C16 -36 32 -20 30 0Z', B[4]), K('M0 -2V-34M-12 -2L-15 -29M12 -2L15 -29M-21 -2L-26 -16M21 -2L26 -16', C.coralL, 2.2)]}; }
// a run of books from x0 to x1 standing on y, up to h tall; adds to o[colour]; the last one may lean
function blanketfort_books(o, C, x0, x1, y, h, seed, s) { var x = x0, i = 0, last = -1, put = function (c, d) { o[c] = (o[c] || '') + d; }, q = blanketfort_p;
  while (true) { var r = hash(seed + i * 7), w = (10 + r * 9) * s, bh = h * (0.62 + hash(seed + i * 13 + 5) * 0.33), c = Math.floor(hash(seed + i * 17 + 3) * 8), k = hash(seed + i * 5 + 2), iw = w - 0.8 * s; if (c === last) c = (c + 3) % 8; if (x + w > x1) break; last = c; var m = '+' + (c === 6 || c === 2 ? C.b[7] : c === 3 ? C.b[6] : C.bl);
    if (x + w * 2.4 > x1 && k > 0.3 && i > 2) { var tl = Math.min(bh * 0.2, x1 - x - w), z = function (u) { return [x + 1 + tl * u, y - bh * 0.96 * u]; }, a = z(0.88), b = z(0.78); put(C.b[c], q([z(0), [x + w, y], [x + w + tl, y - bh * 0.96 + w * 0.2], z(1)])); put(m, q([a, [a[0] + w - 1, a[1] + w * 0.18], [b[0] + w - 1, b[1] + w * 0.16], b])); break; }
    put(C.b[c], rect(x, y - bh, iw, bh));
    if (k < 0.34) put(m, rect(x, y - bh * 0.86, iw, 2.6 * s) + rect(x, y - bh * 0.78, iw, 1.6 * s)); else if (k < 0.62) put(m, rect(x + iw * 0.22, y - bh * 0.76, iw * 0.56, bh * 0.3)); else if (k < 0.82) put(m, rect(x, y - bh * 0.2, iw, 3.4 * s) + rect(x, y - bh * 0.88, iw, 2 * s));
    x += w; i++; } }
// books lying flat, n of them, standing on x, y
function blanketfort_pile(o, C, x, y, n, seed, s) { var i, yy = y; for (i = 0; i < n; i++) { var w = (54 - i * 5 + hash(seed + i) * 8) * s, h = (10 + hash(seed + i + 9) * 5) * s, c = (Math.floor(hash(seed) * 8) + i * 3) % 8, dx = (hash(seed + i + 4) - 0.5) * 8 * s, m = '+' + (c === 6 || c === 2 ? C.b[7] : C.bl); o[C.b[c]] = (o[C.b[c]] || '') + rrect(x - w / 2 + dx, yy - h, w, h - 0.6 * s, 1.6 * s); o[m] = (o[m] || '') + rect(x - w / 2 + dx + 7 * s, yy - h, 3.4 * s, h - 0.6 * s); yy -= h; } return yy; }
// the bookcase built into the wall: from x to the right edge, shelves from y0 down to y1, cupboards under them down to y2
function blanketfort_case(C, x, W, y0, y1, y2, s, rows) { var F = blanketfort_F, G = blanketfort_G, T = blanketfort_things(C), out = [], o = {}, props = [], fr = '', fs = '', dr = '', dd = '', kn = '', i, r, bays = [], bx = x + 12 * s, wd = [152, 126, 170, 138, 156, 128];
  for (i = 0; bx < W + 60; i++) { bays.push([bx, wd[i % 6] * s]); bx += (wd[i % 6] + 9) * s; }
  // what's in each: b books, p a pile, or a thing; the numbers are where along the shelf it goes
  var plan = [[['b', 0.02, 0.98], ['b', 0.02, 0.5, 'globe', 0.76], ['p', 0.24, 0, 'b', 0.5, 0.98], ['b', 0.02, 0.56, 'plant', 0.775]],
    [['boat', 0.5], ['b', 0.02, 0.98], ['games', 0.5], ['box', 0.5]],
    [['b', 0.02, 0.62, 'vase', 0.82], ['radio', 0.3, 'b', 0.6, 0.99], ['b', 0.02, 0.98], ['p', 0.24, 0, 'jar', 0.56]],
    [['games', 0.38, 'jar', 0.85], ['b', 0.02, 0.98], ['train', 0.5], ['b', 0.02, 0.98]],
    [['b', 0.02, 0.98], ['frame', 0.24, 'p', 0.68, 0], ['b', 0.02, 0.7, 'shell', 0.84], ['box', 0.5]],
    [['clock', 0.26, 'plant', 0.7], ['b', 0.02, 0.98], ['blocks', 0.5], ['b', 0.02, 0.98]]], rh = (y1 - y0) / rows;
  out.push(F(rect(x, y0 - 16 * s, W - x + 60, y2 - y0 + 16 * s), C.shBack));
  bays.forEach(function (b, bi) { for (r = 0; r < rows; r++) { var yb = y0 + rh * (r + 1) - 8 * s, c = plan[bi % 6][(r + (bi > 5 ? 2 : 0)) % 4], j = 0; fs += rect(b[0], y0 + rh * r, b[1], 11 * s) + rect(b[0], y0 + rh * r, 7 * s, rh - 8 * s);
      while (j < c.length) { var K0 = c[j]; if (K0 === 'b') { blanketfort_books(o, C, b[0] + b[1] * c[j + 1] + 5 * s, b[0] + b[1] * c[j + 2], yb, rh - 24 * s, bi * 100 + r * 31 + 11, s); j += 3; } else if (K0 === 'p') { blanketfort_pile(o, C, b[0] + b[1] * c[j + 1], yb, 3 + ((bi + r) % 2), bi * 17 + r * 5 + 3, s); j += 3; } else { props.push(G(b[0] + b[1] * c[j + 1], yb, Math.min(1.08, (rh / s - 20) / 80) * s, T[K0])); j += 2; } }
      fr += rect(b[0] - 2, yb, b[1] + 4, 8 * s); }
    fr += rect(b[0] - 9.5 * s, y0 - 12 * s, 10 * s, y1 - y0 + 14 * s);
    // the cupboard under it: two doors
    var dw = (b[1] + 9 * s) / 2, x1 = b[0] - 4.5 * s, dy = y1 + 18 * s, dh = y2 - dy - 16 * s; [0, 1].forEach(function (n) { dr += rrect(x1 + dw * n + 5 * s, dy, dw - 10 * s, dh, 3 * s); dd += rrect(x1 + dw * n + 15 * s, dy + 11 * s, dw - 30 * s, dh - 22 * s, 2 * s); kn += blanketfort_e(x1 + dw + (n ? 11 : -11) * s, dy + 16 * s, 3 * s); }); });
  out.push(F(fs, C.shBackD)); Object.keys(o).forEach(function (c) { if (c[0] !== '+') out.push(F(o[c], c)); }); Object.keys(o).forEach(function (c) { if (c[0] === '+') out.push(F(o[c], c.slice(1), 0.85)); }); out = out.concat(props);
  out.push(F(fr + rect(x, y0 - 16 * s, W - x + 60, 16 * s), C.shFr), F(rect(x - 8 * s, y0 - 30 * s, W - x + 80, 16 * s), C.shFr), F(rect(x, y0 - 14 * s, W - x + 60, 4 * s), C.shD),
    F(rect(x, y1 + 6 * s, W - x + 60, y2 - y1 - 6 * s), C.door), F(rect(x - 6 * s, y1 - 2 * s, W - x + 80, 12 * s), C.shFr), F(rect(x, y1 + 10 * s, W - x + 60, 4 * s), C.shD), F(dr, C.shFr), F(dd, C.door), F(kn, C.pole), F(rect(x, y2 - 9 * s, W - x + 60, 9 * s), C.shD));
  return out; }

SCENES.blanketfort = function (W, H, dk, rnd) {
  var C = blanketfort_C[dk ? 'D' : 'L'], g = blanketfort_lay(W, H), S = g.S, k = g.k, ph = g.ph, F = blanketfort_F, K = blanketfort_K, G = blanketfort_G, P = blanketfort_p, E = blanketfort_e, fl = g.fl, by = g.by, i;
  var far = Lay(0), mid = Lay(0), near = Lay(0), R = [], M = [], N = [], id = 'bfort' + (dk ? 'd' : 'l') + Math.round(W) + 'x' + Math.round(H), defs = '';
  var X = function (v) { return ph ? v * S : W / 2 + (v - 640) * S; };
  function grad(n, x0, y0, x1, y1, st) { defs += '<linearGradient id="' + id + n + '" gradientUnits="userSpaceOnUse" x1="' + n1(x0) + '" y1="' + n1(y0) + '" x2="' + n1(x1) + '" y2="' + n1(y1) + '">' + st.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>'; }).join('') + '</linearGradient>'; return 'url(#' + id + n + ')'; }
  function glow(n, x, y, r, st) { defs += '<radialGradient id="' + id + n + '" gradientUnits="userSpaceOnUse" cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + n1(r) + '">' + st.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join('') + '</radialGradient>'; return 'url(#' + id + n + ')'; }

  // ---------- far: the room ----------
  var sk = 18 * S, y, st, pl = '';
  R.push(F(rect(-40, fl - sk, W + 80, sk), C.trim), F(rect(-40, fl - sk, W + 80, 3 * S), C.trimD));
  // the window and the street in it
  var ww = (ph ? 112 : 220) * S, wh = (ph ? 176 : 272) * S, wx = ph ? 46 * S : X(196), wy = H * (ph ? 0.165 : 0.125), fr = (ph ? 6 : 9) * S, ws = ph ? 0.5 * S : S;
  var ux = function (u) { return wx + ww * u; }, uy = function (v) { return wy + wh * v; }, su = '';
  R.push(F(rect(wx - fr, wy - fr, ww + 2 * fr, wh + 2 * fr), C.trim), F(rect(wx, wy, ww, wh), grad('sk', 0, wy, 0, wy + wh, [[0, C.skyA], [1, C.skyB]])));
  if (dk) { for (i = 0; i < 18; i++) if (Math.hypot((0.06 + hash(i + 3) * 0.88 - 0.73) * ww, (0.04 + hash(i + 41) * 0.46 - 0.2) * wh) > 28 * ws + 4 * S) su += E(ux(0.06 + hash(i + 3) * 0.88), uy(0.04 + hash(i + 41) * 0.46), (0.8 + hash(i + 9) * 0.6) * S); R.push(F(su, '#FFFFFF', 0.85), F(E(ux(0.73), uy(0.2), 16 * ws + 3 * S), '#FFF3CF')); }
  else R.push(F(blanketfort_cloud(ux(0.3), uy(0.25), 1.05 * ws, true) + blanketfort_cloud(ux(0.76), uy(0.42), 0.95 * ws), C.cloud));
  R.push(F('M' + PT(wx, uy(0.7)) + 'C' + PT(ux(0.22), uy(0.56)) + ' ' + PT(ux(0.44), uy(0.6)) + ' ' + PT(ux(0.6), uy(0.67)) + 'S' + PT(ux(0.9), uy(0.57)) + ' ' + PT(ux(1), uy(0.62)) + 'V' + n1(uy(1)) + 'H' + n1(wx) + 'Z', C.hill));
  var hs = [[0.1, 38, 40, 22, 0, 0, 2], [0.305, 46, 30, 26, 1, 1, 0], [0.62, 34, 48, 20, 2, 2, 1], [0.82, 46, 36, 28, 0, 1, 1]], body = ['', '', ''], roof = ['', '', ''], win = '', dw = '';
  hs.forEach(function (h, n) { var x = ux(h[0]), b = uy(0.87), w = h[1] * ws, t = b - h[2] * ws, rf = h[3] * ws; body[h[4]] += rect(x - w / 2, t, w, h[2] * ws); if (n === 1) dw += rect(x + w * 0.2, t - rf * 1.05, 6 * ws, rf * 0.8); roof[h[5]] += n === 2 ? P([[x - w / 2 - 3 * ws, t], [x - w / 2 - 3 * ws, t - rf * 0.5], [x + w / 2 + 3 * ws, t - rf * 1.3], [x + w / 2 + 3 * ws, t]]) : P([[x - w / 2 - 4 * ws, t], [x, t - rf], [x + w / 2 + 4 * ws, t]]);
    (h[6] === 0 ? [[-0.3, 0.3], [0.06, 0.3]] : h[6] === 1 ? [[-0.3, 0.2], [0.06, 0.2], [-0.3, 0.6]] : [[-0.12, 0.25]]).forEach(function (q) { win += rect(x + w * q[0], t + h[2] * ws * q[1], 8 * ws, 9 * ws); }); });
  R.push(F(dw, C.roof[1])); body.forEach(function (d, n) { R.push(F(d, C.house[n])); }); roof.forEach(function (d, n) { R.push(F(d, C.roof[n])); }); R.push(F(win, C.win));
  var tb = uy(0.9); R.push(F(rect(ux(0.47) - 2.5 * ws, tb - 34 * ws, 5 * ws, 34 * ws) + rect(ux(0.95) - 2 * ws, tb - 24 * ws, 4 * ws, 24 * ws), C.trunk), F('M' + PT(ux(0.47) - 22 * ws, tb - 34 * ws) + 'c' + PT(-9 * ws, -16 * ws) + ' ' + PT(2 * ws, -26 * ws) + ' ' + PT(8 * ws, -27 * ws) + 'c' + PT(4 * ws, -17 * ws) + ' ' + PT(26 * ws, -15 * ws) + ' ' + PT(28 * ws, 1 * ws) + 'c' + PT(13 * ws, 5 * ws) + ' ' + PT(12 * ws, 22 * ws) + ' ' + PT(5 * ws, 26 * ws) + 'Z', C.tree), F(P([[ux(0.95) - 10 * ws, tb - 18 * ws], [ux(0.95), tb - 62 * ws], [ux(0.95) + 10 * ws, tb - 18 * ws]]), C.treeD));
  R.push(F('M' + PT(wx, uy(0.9)) + 'C' + PT(ux(0.12), uy(0.83)) + ' ' + PT(ux(0.2), uy(0.88)) + ' ' + PT(ux(0.34), uy(0.87)) + 'S' + PT(ux(0.72), uy(0.83)) + ' ' + PT(ux(1), uy(0.89)) + 'V' + n1(uy(1)) + 'H' + n1(wx) + 'Z', C.hillD));
  R.push(F(rect(ux(0.5) - 3 * ws, wy, 6 * ws, wh) + rect(wx, uy(0.31), ww, 5 * ws) + rect(wx - fr * 2, wy + wh + fr * 0.6, ww + fr * 4, 12 * ws), C.trim), F(rect(wx - fr * 2, wy + wh + fr * 0.6 + 9 * ws, ww + fr * 4, 3.4 * ws), C.trimD));
  // the bookcase
  var cx0 = ph ? 206 * S : X(494), cs = ph ? 0.68 * S : 1.04 * S, c0 = ph ? H * 0.135 : 140 * S; blanketfort_case(C, cx0, W, c0, H * (ph ? 0.63 : 0.6), fl, cs, ph ? 5 : 3).forEach(function (p) { R.push(p); });
  R.push(F(rect(cx0 - 8 * cs, c0 - 14 * cs, 8 * cs, fl - c0 + 14 * cs), C.shade, dk ? 0.22 : 0.1));
  // the floor
  R.push(F(rect(-40, fl, W + 80, H - fl + 40), grad('fl', 0, fl, 0, H, [[0, C.floorB], [1, C.floor]])));
  var ys = [fl], pk = '', jn = ''; y = fl; st = 13 * S; while (y < H + 10) { y += st; ys.push(y); st *= 1.36; }
  for (i = 0; i < ys.length - 1; i++) { pl += rect(-40, ys[i], W + 80, 1.4 * S); if (i % 2) pk += rect(-40, ys[i], W + 80, ys[i + 1] - ys[i]); for (var jx = (hash(i + 5) * 300 - 60) * S; jx < W + 40; jx += (300 + hash(i * 7 + Math.round(jx / S / 50)) * 160) * S) jn += rect(jx, ys[i], 1.8 * S, ys[i + 1] - ys[i]); }
  R.push(F(pk, C.plank, 0.7), F(pl + jn, C.seam, 0.75));
  // the window's light on it, four panes of it
  var lw = function (u, v) { return [lerp(lerp(wx + ww * 0.36, wx + ww * 1.2, u), lerp(wx + ww * 0.72, wx + ww * 1.86, u), v), lerp(fl + 7 * S, ph ? by + 2 * S : H * 0.965, v)]; }, pn = '';
  [[0, 0.47], [0.53, 1]].forEach(function (a) { [[0, 0.44], [0.5, 1]].forEach(function (b) { pn += P([lw(a[0], b[0]), lw(a[1], b[0]), lw(a[1], b[1]), lw(a[0], b[1])]); }); }); R.push(F(pn, C.sun, dk ? 0.16 : 0.85));

  // ---------- middle: lamp, curtains, sofa ----------
  var tx = ph ? 13 * S : X(80), ty = fl + (ph ? 6 : 8) * S, tk = ph ? 0.92 * S : 1.34 * S;
  if (dk) M.push(F(E(tx, ty - 304 * tk, 150 * tk), glow('lm', tx, ty - 304 * tk, 150 * tk, [[0, '#FFCF7A', 0.5], [0.5, '#FFB870', 0.16], [1, '#FFB870', 0]])));
  M.push(F(E(tx, ty, 30 * tk, 6 * tk), C.shade, C.so), G(tx, ty, tk, [F(rect(-2.5, -300, 5, 298) + E(0, -3, 25, 5), C.pole), F('M-40 -276L-25 -338H25L40 -276Z', C.lamp), F('M11 -338H25L40 -276H19Z', C.lampD), F(rect(-42, -279, 84, 5) + rect(-27, -341, 54, 5), C.lampD)]));
  var cw = ww * 0.17, ct = wy - 27 * ws, cb = ph ? wy + wh + 34 * S : fl - 24 * S, tie = lerp(ct, cb, 0.6);
  [-1, 1].forEach(function (d) { var x0 = d < 0 ? wx - fr - 30 * ws : wx + ww + fr + 30 * ws, q = function (v) { return x0 - d * v; }, wd = 30 * ws + fr + cw, col = function (a0, a1, b0, b1, c0, c1) { return 'M' + PT(q(wd * a0), ct) + 'H' + n1(q(wd * a1)) + 'C' + PT(q(wd * a1), lerp(ct, tie, 0.5)) + ' ' + PT(q(wd * (b1 + (a1 - b1) * 0.2)), lerp(ct, tie, 0.82)) + ' ' + PT(q(wd * b1), tie) + 'L' + PT(q(wd * c1), cb) + 'H' + n1(q(wd * c0)) + 'L' + PT(q(wd * b0), tie) + 'C' + PT(q(wd * (b0 + (a0 - b0) * 0.2)), lerp(ct, tie, 0.82)) + ' ' + PT(q(wd * a0), lerp(ct, tie, 0.5)) + ' ' + PT(q(wd * a0), ct) + 'Z'; };
    M.push(F(col(0, 1, 0, 0.44, 0, 0.66), C.cur), F(col(0.2, 0.34, 0.1, 0.16, 0.12, 0.22) + col(0.52, 0.64, 0.22, 0.28, 0.32, 0.42) + col(0.84, 1, 0.36, 0.44, 0.54, 0.66), C.curD), F(rrect(Math.min(q(-2 * ws), q(wd * 0.47)), tie - 5 * ws, wd * 0.47 + 2 * ws, 10 * ws, 3 * ws), C.white));
    var rg = ''; for (i = 0; i < 5; i++) rg += E(q(wd * (0.08 + i * 0.21)), ct - 1 * ws, 4 * ws); M.push(F(rg, C.pole)); });
  M.push(F(rrect(wx - fr - 40 * ws, ct - 9 * ws, ww + 2 * fr + 80 * ws, 7 * ws, 3 * ws) + E(wx - fr - 42 * ws, ct - 5.5 * ws, 7 * ws) + E(wx + ww + fr + 42 * ws, ct - 5.5 * ws, 7 * ws), C.pole));
  // ---------- near: the fort ----------
  var U = function (v) { return g.cx + v * k; }, V = function (v) { return by - v * k; };
  var rw = 372 * k, ry = V(-17), rh = (ph ? 54 : 47) * k, dots = '';
  for (i = 0; i < 52; i++) { var an = (i + 0.5) / 52 * Math.PI * 2; dots += E(g.cx + Math.cos(an) * rw * 0.95, ry + Math.sin(an) * rh * 0.91, 4 * k, 2.2 * k); }
  N.push(F(E(g.cx + 6 * k, ry + 5 * k, rw, rh), C.shade, C.so), F(E(g.cx, ry, rw, rh), C.rug), F(dots, C.rugL), F(E(g.cx, ry, rw * 0.9, rh * 0.82), C.rugL), F(E(g.cx, ry, rw * 0.875, rh * 0.775), C.rugM), F(E(g.cx, ry, rw * 0.77, rh * 0.6), C.coral), F(E(g.cx, ry, rw * 0.752, rh * 0.565), C.rug));
  var sh2 = blanketfort_sheet(g), O = sh2.O, I = sh2.I, n = O.length - 1, mi = 72, q, j;
  var len = [0]; for (q = 1; q <= n; q++) len.push(len[q - 1] + Math.hypot((O[q][0] + I[q][0] - O[q - 1][0] - I[q - 1][0]) / 2, (O[q][1] + I[q][1] - O[q - 1][1] - I[q - 1][1]) / 2));
  var at = function (A, v) { var j = 1; while (j < n && len[j] < v) j++; var u = (v - len[j - 1]) / (len[j] - len[j - 1] || 1); return [A[j - 1][0] + (A[j][0] - A[j - 1][0]) * u, A[j - 1][1] + (A[j][1] - A[j - 1][1]) * u]; };
  var Q = function (s, v) { var a = at(O, s), b = at(I, s); return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]; }, strip4 = function (s0, s1, v0, v1) { var a = [], b = [], m = Math.max(2, Math.ceil((s1 - s0) / (13 * k))), z; for (z = 0; z <= m; z++) { var s = lerp(s0, s1, z / m); a.push(Q(s, v0)); b.unshift(Q(s, v1)); } return P(a.concat(b)); };
  // the shadow it throws on the wall and the floor
  N.push(F(P(O.map(function (p) { return [p[0] + 24 * k, Math.min(fl, p[1] + 16 * k)]; })), C.shade, dk ? 0.34 : 0.22), F(P([[U(-250), V(0)], [U(340), V(0)], [U(420), V(20)], [U(400), V(46)], [U(-200), V(30)]]), C.shade, dk ? 0.3 : 0.16), F(E(U(6), V(-1), 372 * k, 9 * k), C.shade, C.so));
  if (dk) N.push(F(E(g.cx, ry, rw * 0.9, rh * 0.82), glow('out', g.cx, V(14), rw * 0.8, [[0, '#FFCB78', 0.95], [0.5, '#E79C78', 0.5], [1, '#8D86C8', 0]])));
  // inside: a yellow sheet at the back with the light on it, and the floor in there
  N.push(F(P(I), glow('in', U(-52), V(232), 300 * k, [[0, C.inA], [0.42, C.inB], [1, C.inD]])));
  var fold = '', id2 = ''; [[-228, 12], [-118, 14], [-40, 9], [48, 14], [122, 10], [222, 12]].forEach(function (u) { fold += P([[U(u[0] * 0.9), V(Math.abs(u[0]) > 200 ? 240 : 300)], [U(u[0] * 0.9 + u[1] * 0.5), V(Math.abs(u[0]) > 200 ? 240 : 300)], [U(u[0] + u[1] * 1.5), V(16)], [U(u[0] - u[1] * 0.4), V(16)]]); });
  for (i = 0; i < 9; i++) for (j = -6; j <= 6; j++) { var dx = (j + (i % 2 ? 0.5 : 0)) * 40, dy = 40 + i * 36; if (Math.abs(dx) < (dy > 236 ? 330 - dy : 246)) id2 += E(U(dx), V(dy), 4.4 * k); }
  N.push(F(id2, C.lan, 0.6), F(fold, C.inD, dk ? 0.4 : 0.55), F(P([[U(-262), by], [U(267), by], [U(262), V(17)], [U(-258), V(17)]]), C.inS, 0.75));
  // the broom that holds it up, the lantern, the cushions and the bear
  N.push(G(U(6), V(8), k, blanketfort_broom(C, 524), 0.4));
  var lx = U(-62), ly = V(234); N.push(K(seg(lx, V(318), lx, ly - 24 * k), C.wire, 1.8 * k), F(E(lx, ly, 29 * k, 26 * k), C.lan), F('M' + PT(lx + 10 * k, ly - 24.500 * k) + 'C' + PT(lx + 36 * k, ly - 18 * k) + ' ' + PT(lx + 36 * k, ly + 18 * k) + ' ' + PT(lx + 10 * k, ly + 24.500 * k) + 'C' + PT(lx + 22 * k, ly + 10 * k) + ' ' + PT(lx + 22 * k, ly - 10 * k) + ' ' + PT(lx + 10 * k, ly - 24.500 * k) + 'Z', C.inB, 0.55), K([-14, -5, 5, 14].map(function (v) { var w = 29 * Math.sqrt(1 - v * v / 690); return 'M' + PT(lx - w * k, ly + v * k) + 'Q' + PT(lx, ly + (v + 5) * k) + ' ' + PT(lx + w * k, ly + v * k); }).join(''), C.inD, 1.6 * k, 0.8), F(rect(lx - 9 * k, ly - 29 * k, 18 * k, 5 * k) + rect(lx - 7 * k, ly + 25 * k, 14 * k, 4 * k), C.wire));
  [[-196, 0], [196, 1]].forEach(function (c) { N.push(G(U(c[0]), V(c[1] ? 2 : 0), 0.93 * k, blanketfort_chair(C))); });
  N.push(F(P(I.slice(26, n - 25).map(function (p) { return [p[0], p[1] + 13 * k]; }).concat(I.slice(26, n - 25).reverse())), dk ? C.shade : C.inS, dk ? 0.3 : 0.45));
  N.push(G(U(-56), V(62), k, blanketfort_cushion(C.sofaL, C.sofa, 50), -5), G(U(52), V(66), k, blanketfort_cushion(C.sofaL, C.sofa, 48), 6), G(U(-102), V(38), k, blanketfort_cushion(C.coral, C.coralD, 38), -11), G(U(-30), V(32), k, blanketfort_cushion(C.white, C.whiteD, 32, C.str), 9), G(U(118), V(32), k, blanketfort_cushion(C.yel, C.yelD, 33), 11), F(E(U(58), V(0), 66 * k, 6 * k), C.shade, C.so), G(U(54), V(-2), 0.95 * k, blanketfort_teddy(C)));
  // the striped sheet, over the right-hand chair
  var s9 = len[mi] - 20 * k, un = (len[n] - s9) / (9 * 2.1 + 1.1), st2 = ''; for (q = 0; q < 9; q++) st2 += strip4(s9 + un * (q * 2.1 + 1.1), s9 + un * (q * 2.1 + 2.15), 0, 1);
  N.push(F(strip4(s9, len[n], 0, 1), C.cloth), F(st2, C.str), F(strip4(s9, len[n], 0.9, 1), C.hem));
  // the quilt, over the left-hand one: two rows of patches with white between them
  var s8 = len[mi] + 14 * k, plan = ['CgNpfCBxYnwN', 'YnxCsYgNdPfB'], nc = plan[0].length, cs2 = [0], o1 = {}, o2 = {}; for (q = 1; q < nc; q++) cs2.push(q / nc + (hash(q + 3) - 0.5) * 0.022); cs2.push(1);
  N.push(F(strip4(0, s8, 0, 1), C.cloth));
  plan.forEach(function (row, r) { row.split('').forEach(function (ch, c) { var a0 = s8 * cs2[c] + 1.5 * k, a1 = s8 * cs2[c + 1] - 1.5 * k, w = Math.hypot(Q(a0, 0)[0] - Q(a0, 1)[0], Q(a0, 0)[1] - Q(a0, 1)[1]) / k, m = 1.5 / w, mv = 0.5 + (hash(c * 3 + 1) - 0.5) * 0.06, v0 = r ? mv + m : 0.02, v1 = r ? 0.94 : mv - m; blanketfort_patch(o1, o2, C, ch, function (a, b) { return Q(lerp(a0, a1, a), lerp(v0, v1, b)); }, k); }); });
  Object.keys(o1).forEach(function (c) { N.push(F(o1[c], c)); }); Object.keys(o2).forEach(function (c) { N.push(F(o2[c], c)); });
  // how they hang: folds down from the broom and from the chair tops, the side away from the window in shade
  var fo = function (s, w0, w1, v0, v1) { return P([Q(s - w0 * k, v0), Q(s + w0 * k, v0), Q(s + w1 * k, v1), Q(s - w1 * k * 0.4, v1)]); }, lc = len[34], rc = len[n - 34];
  N.push(F(fo(len[mi] - 34 * k, 2, 13, 0, 1) + fo(len[mi] - 92 * k, 1, 11, 0.1, 1) + fo(lc + 46 * k, 1, 12, 0.15, 1) + fo(lc - 6 * k, 3, 14, 0, 1) + fo(lc - 92 * k, 1, 10, 0.2, 1) + fo(lc - 176 * k, 9, 2, 0.05, 0.95) + fo(len[mi] + 46 * k, 2, 14, 0, 1) + fo(len[mi] + 120 * k, 1, 11, 0.1, 1), C.shade, dk ? 0.3 : 0.17),
    F(strip4(rc - 4 * k, len[n], 0, 1), C.shade, dk ? 0.34 : 0.2), F(strip4(lc - 150 * k, len[mi], 0, 0.045), '#FFFFFF', dk ? 0.12 : 0.6));
  N.push(F(strip4(0, s8, 0.94, 1.02), C.coral), F(strip4(s8 - 5 * k, s8 + 1.500 * k, 0, 1.02), C.coral));
  if (dk) N.push(K('M' + I.slice(30, n - 29).map(function (p) { return PT(p[0], p[1] + 1 * k); }).join('L'), '#FFD98A', 2.4 * k, 0.75));
  // the string of lights, held with clothespins
  var pq = [lc - 128 * k, lc + 8 * k, (lc + len[mi]) / 2 + 6 * k, len[mi], (rc + len[mi]) / 2 - 6 * k, rc - 8 * k, rc + 128 * k].map(function (s) { return Q(s, 0.16); }), wire = '', bulbs = [];
  for (i = 0; i < pq.length - 1; i++) { var a = pq[i], b = pq[i + 1], c = [], nb = i === 0 || i === 5 ? 4 : 3; for (j = 0; j <= 12; j++) { var t = j / 12; c.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) + (i === 0 || i === 5 ? 14 : 20) * k * 4 * t * (1 - t)]); } wire += 'M' + c.map(function (p) { return PT(p[0], p[1]); }).join('L'); for (j = 0; j < nb; j++) { var u = (j + 0.6) / (nb + 0.2) * 12, m = Math.floor(u), f = u - m; bulbs.push([lerp(c[m][0], c[m + 1][0], f), lerp(c[m][1], c[m + 1][1], f)]); } }
  N.push(K(wire, C.wire, 2.4 * k)); if (dk) { defs += '<radialGradient id="' + id + 'b"><stop offset="0" stop-color="' + C.bulb + '" stop-opacity="0.75"/><stop offset="1" stop-color="' + C.bulb + '" stop-opacity="0"/></radialGradient>'; bulbs.forEach(function (b) { N.push(F(E(b[0], b[1] + 10 * k, 24 * k), 'url(#' + id + 'b)')); }); }
  bulbs.forEach(function (b) { N.push(F(rect(b[0] - 3 * k, b[1] - 1 * k, 6 * k, 6 * k), C.wire), F(E(b[0], b[1] + 11 * k, 6 * k, 7.6 * k), C.bulb), F(E(b[0] - 2 * k, b[1] + 9 * k, 1.8 * k, 2.6 * k), '#FFFFFF', 0.8)); });
  pq.forEach(function (p, j) { N.push(G(p[0], p[1], k, [F('M-6.500 -13H-0.600V13H-5Z', C.woodD), F('M0.600 -13H6.500L5 13H0.600Z', C.pin), F(rect(-7, -2, 14, 3), C.wire)], [8, 4, -12, 0, 12, -4, -8][j])); });

  // ---------- in front of it ----------
  var bk = [U(-6), V(-34)], bw2 = 1.16 * k; N.push(F(E(bk[0] + 4 * k, bk[1] + 4 * k, 48 * k, 6 * k), C.shade, C.so), G(bk[0], bk[1], bw2, [F('M-39 3L-32 -20Q-14 -26 0 -19Q14 -26 32 -20L39 3Q18 -2 0 6Q-18 -2 -39 3Z', C.navyD), F('M-36 0L-29 -21Q-13 -26 0 -19V3Q-16 -4 -36 0Z', C.white), F('M36 0L29 -21Q13 -26 0 -19V3Q16 -4 36 0Z', C.whiteD), F('M-24 -5L-16 -18L-7 -4H-11L-16 -12L-20 -5Z', C.coral), K('M7 -14Q15 -17.500 25 -15M8 -9.500Q16 -13 27 -10.500M9 -5Q16 -8 22 -7', C.str, 1.8)], -3));
  N.push(F(E(U(-128), V(-31), 62 * k, 8 * k), C.shade, C.so), G(U(-134), V(-31), 0.8 * k, blanketfort_bowl(C)), blanketfort_pop(C, 2, U(-66), V(-35), 0.8 * k), blanketfort_pop(C, 5, U(-82), V(-41), 0.75 * k));
  N.push(F(E(U(120), V(-30), 30 * k, 5 * k), C.shade, C.so), G(U(114), V(-30), 0.86 * k, blanketfort_mug(C)));
  var rk = ph ? [W - 49 * S, by + 46 * S, 0.3 * S] : [Math.min(U(388), W - 60 * S), H * 0.968, 0.62 * S]; N.push(F(E(rk[0] + 26 * rk[2], rk[1], 150 * rk[2], 12 * rk[2]), C.shade, C.so), G(rk[0], rk[1], rk[2], blanketfort_rocket(C), 1));
  // the sofa's arm and the cat on it
  var sf = ph ? [7 * S, by + 82 * S, 0.43 * S] : [X(142), H * 1.0, 0.86 * S]; N.push(F(P([[sf[0], sf[1] - 6 * sf[2]], [sf[0] + 190 * sf[2], sf[1] - 8 * sf[2]], [sf[0] + 246 * sf[2], sf[1] - 30 * sf[2]], [sf[0] + 240 * sf[2], sf[1] - 44 * sf[2]], [sf[0] + 100 * sf[2], sf[1] - 40 * sf[2]]]), C.shade, C.so), G(sf[0], sf[1], sf[2], blanketfort_sofa(C).concat(blanketfort_throw(C))), F(E(sf[0] + 98 * sf[2], sf[1] - 322 * sf[2], 92 * sf[2], 9 * sf[2]), C.shade, C.so), G(sf[0] + 98 * sf[2], sf[1] - 326 * sf[2], sf[2] * 1.02, blanketfort_cat(C)));

  far.raw = '<defs>' + defs + '</defs>' + blanketfort_svg(R); mid.raw = blanketfort_svg(M); near.raw = blanketfort_svg(N);
  if (ANIM) { ANIM.win = [wx, wy, ww, wh]; }
  return {sky: 'linear-gradient(180deg,' + C.wallA + ' 0%,' + C.wallB + ' ' + Math.round(fl / H * 100) + '%)', far: far, mid: mid, near: near};
};
