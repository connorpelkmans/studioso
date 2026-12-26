// -- batch blanketfort
// ---------- how this scene is drawn ----------
// Everything is a list of parts: {d: path, f: fill, s: stroke, w: its width, da: dashes, o: opacity}, or a group {t: [x, y, scale x, scale y, degrees], k: [parts]}.
// blanketfort_svg writes a list as SVG (the still scene); the engine draws the very same lists on a canvas.
function blanketfort_F(d, f, o) { return {d: d, f: f, o: o}; }
function blanketfort_K(d, s, w, da, o) { return {d: d, s: s, w: w, da: da, o: o}; }
function blanketfort_G(x, y, s, k, rot, sy) { return {t: [x, y, s, sy == null ? s : sy, rot || 0], k: k}; }
function blanketfort_svg(list) { var r3 = function (v) { return Math.round(v * 1000) / 1000; };
  function one(p) { if (!p) return '';
    if (p.k) return '<g transform="translate(' + PT(p.t[0], p.t[1]) + ')' + (p.t[4] ? 'rotate(' + n1(p.t[4]) + ')' : '') + 'scale(' + r3(p.t[2]) + ' ' + r3(p.t[3]) + ')">' + p.k.map(one).join('') + '</g>';
    if (!p.d) return '';
    return '<path d="' + p.d.trim() + '" fill="' + (p.f || 'none') + '"' + (p.s ? ' stroke="' + p.s + '" stroke-width="' + n1(p.w) + '" stroke-linecap="round" stroke-linejoin="round"' + (p.da ? ' stroke-dasharray="' + p.da + '"' : '') : '') + (p.o != null ? ' opacity="' + p.o + '"' : '') + '/>'; }
  return list.map(one).join(''); }

// ---------- shapes ----------
function blanketfort_p(a) { return 'M' + a.map(function (p) { return PT(p[0], p[1]); }).join('L') + 'Z'; }
function blanketfort_o(a) { return 'M' + a.map(function (p) { return PT(p[0], p[1]); }).join('L'); }
// a smooth curve through the points (closed, or open)
function blanketfort_sm(a, open) { var n = a.length, d = 'M' + PT(a[0][0], a[0][1]), i, m = open ? n - 1 : n;
  for (i = 0; i < m; i++) { var p0 = open ? a[Math.max(0, i - 1)] : a[(i - 1 + n) % n], p1 = a[i], p2 = a[(i + 1) % n], p3 = open ? a[Math.min(n - 1, i + 2)] : a[(i + 2) % n];
    d += 'C' + PT(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6) + ' ' + PT(p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6) + ' ' + PT(p2[0], p2[1]); }
  return d + (open ? '' : 'Z'); }
function blanketfort_e(x, y, rx, ry) { if (ry == null) ry = rx; return 'M' + PT(x - rx, y) + 'a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(2 * rx) + ' 0a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(-2 * rx) + ' 0Z'; }
function blanketfort_mid(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
// a cord between two points, hanging `sag` low at its middle: n + 1 points
function blanketfort_cord(a, b, sag, n) { var o = [], i; for (i = 0; i <= n; i++) { var t = i / n; o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)]); } return o; }
// a few pencil strokes in a shadow: along a -> b, each about `len` long at `ang` degrees, no two alike
function blanketfort_hatch(ax, ay, bx, by, n, len, ang, seed) { var d = '', i; for (i = 0; i < n; i++) { var t = (i + hash(seed + i) * 0.5) / n, l = len * (0.55 + hash(seed + i * 3 + 1) * 0.6), g = (ang + (hash(seed + i * 7) - 0.5) * 9) * Math.PI / 180, x = ax + (bx - ax) * t, y = ay + (by - ay) * t; d += 'M' + PT(x, y) + 'l' + PT(Math.cos(g) * l, Math.sin(g) * l); } return d; }
// the flat square (u, v in 0..1) seen as the four-cornered cloth a (0,0), b (1,0), c (1,1), d (0,1), in true perspective
function blanketfort_quad(a, b, c, d) { var dx1 = b[0] - c[0], dx2 = d[0] - c[0], dx3 = a[0] - b[0] + c[0] - d[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], dy3 = a[1] - b[1] + c[1] - d[1], q = dx1 * dy2 - dx2 * dy1,
    g = (dx3 * dy2 - dx2 * dy3) / q, h = (dx1 * dy3 - dx3 * dy1) / q, A = b[0] - a[0] + g * b[0], B = d[0] - a[0] + h * d[0], D = b[1] - a[1] + g * b[1], E2 = d[1] - a[1] + h * d[1];
  return function (u, v) { var w = g * u + h * v + 1; return [(A * u + B * v + a[0]) / w, (D * u + E2 * v + a[1]) / w]; }; }

// ---------- the inks: brick red in charge, then unbleached cream, faded denim, mustard, cardboard and a brown-black; one green, for the sock and the garden ----------
var blanketfort_C = {
  L: {red: '#C75B4B', redD: '#A2443A', redL: '#DD8872', cream: '#F5EAD3', creamD: '#E3D1B0', blue: '#6F95AE', blueD: '#3F607D', blueL: '#A9C5D1', blueDD: '#2F4A64', must: '#E0AB45', mustD: '#BD872F', mustL: '#EFCD80', kraft: '#BF9163', kraftD: '#956B45', kraftL: '#D8AF80', ink: '#3B2C2A',
    back: '#EFDCC8', backD: '#DBC2AA', green: '#64895A', greenD: '#476B48', greenL: '#8FAE72', shade: '#6B3A38', so: 0.2, pencil: '#5A3634', po: 0.42, catK: '#4B3A36', catE: '#3B2C2A',
    wall: '#F3DDB4', wallD: '#E2C48F', skirt: '#FBF3E2', floor: '#D3A269', floorD: '#B88550', floorL: '#EFC98C', inF: '#B98055', inFd: '#9C6843', frame: '#FBF4E6', frameD: '#D9C7A8', skyA: '#BFDDE2', skyB: '#DDECE4', moon: '#F7E7B4', cloud: '#FBF6EA',
    wood: '#CE8F52', woodD: '#A2683A', woodL: '#EDBB7C', sofa: '#4B6C88', sofaD: '#37546E', sofaL: '#6C8CA3', stuff: '#F5EAD3', bulb: '#F4C24E', bulbR: '#D86A50', bulbOff: '#9A8A78', wire: '#4A5A48', rubber: '#E0AB45', rubberD: '#B98028', bear: '#B4804F', bearD: '#8D5F3A', bearL: '#DDB787', pool: '#FFF3CF'},
  D: {red: '#8A4236', redD: '#5E2D28', redL: '#B8664C', cream: '#C7A67A', creamD: '#8E7354', blue: '#3A526E', blueD: '#22344D', blueL: '#5F7787', blueDD: '#182537', must: '#A97831', mustD: '#735024', mustL: '#D6A04A', kraft: '#7C5A3E', kraftD: '#4F3B2D', kraftL: '#B08254', ink: '#141417',
    back: '#64564A', backD: '#463C35', green: '#476A4B', greenD: '#2C4633', greenL: '#6C8856', shade: '#0E0D10', so: 0.38, pencil: '#100E10', po: 0.5, catK: '#30282A', catE: '#1A1618',
    wall: '#20314F', wallD: '#182742', skirt: '#31476A', floor: '#1D2C47', floorD: '#152138', floorL: '#5D7694', inF: '#3C312B', inFd: '#2C2522', frame: '#5A7192', frameD: '#33476A', skyA: '#0D1830', skyB: '#152747', moon: '#F2E3B8', cloud: '#22375C',
    wood: '#8A5B36', woodD: '#573A29', woodL: '#CB8E4E', sofa: '#233650', sofaD: '#17263B', sofaL: '#3E546C', stuff: '#C7A67A', bulb: '#FFCB5C', bulbR: '#F08A5A', bulbOff: '#4A443E', wire: '#17161A', rubber: '#B07C2E', rubberD: '#6E4C22', bear: '#7E5838', bearD: '#4E382A', bearL: '#C2935E', pool: '#F6D995'}
};

// ---------- where everything is (all of it a little crooked on purpose) ----------
function blanketfort_lay(W, H) { var ph = H > W * 1.1, S = ph ? Math.min(W / 390, H / 780) : Math.min(W / 1280, H / 800), g = {W: W, H: H, ph: ph, S: S}, x = function (v) { return ph ? W * v / 390 : W / 2 + (v - 640) * S; }, y = function (v) { return H * v / 800; }, R = function (v) { return ph ? W - (390 - v) * S : W - (1280 - v) * S; }, L = function (v) { return v * S; }, p = function (a, b) { return [x(a), y(b)]; };
  g.vp = ph ? p(188, 392) : p(604, 404);
  g.P = ph ? p(150, 72) : p(470, 66);            // where the broom pushes the roof up
  g.A = ph ? p(76, 254) : p(292, 256);           // the kitchen chair's top rail
  g.B = ph ? p(322, 318) : p(958, 342);          // the top of the books on the little chair
  g.fl = y(ph ? 548 : 594); g.f = ph ? 0.62 * S : S;       // the doorway's floor line; how big the things on the floor are
  g.chair = {x: g.A[0], y: g.fl, sx: ph ? 0.56 * S : S, sy: (g.fl - g.A[1]) / 338};
  g.small = {x: g.B[0] + 2 * S, y: g.fl + 8 * S, sx: ph ? 0.6 * S : S}; g.small.sy = (g.small.y - g.B[1]) / 262;
  g.chair2 = ph ? null : {x: W - 14 * S, s: 1.25 * S};
  g.boot = ph ? p(168, 604) : p(512, 664);
  g.sofa = ph ? [L(-6), y(770), 0.52 * S] : [L(58), y(806), S]; g.pile = ph ? p(116, 722) : [Math.max(x(346), L(346)), y(780)];
  g.bowl = ph ? p(214, 742) : p(668, 752); g.bear = ph ? p(258, 700) : p(868, 752); g.mug = ph ? p(262, 776) : p(770, 782);
  g.book = ph ? p(140, 786) : p(516, 774); g.sock = ph ? p(228, 584) : p(762, 664); g.rocket = ph ? [R(394), y(794), 0.56 * S] : [R(1128), y(800), 0.88 * S]; g.jar = ph ? null : [R(1000), y(786)];
  g.pool = ph ? [x(283), y(166), 74 * S, 14, 1.22] : [x(1018), y(170), 136 * S, 15, 1.3];
  g.cat = [g.sofa[0] + 96 * g.sofa[2], g.sofa[1] - 324 * g.sofa[2], g.sofa[2] * 1.04];
  // the fairy lights' cords, from peg to peg
  g.cords = ph ? [[[-14, y(236)], p(46, 118), 22], [p(46, 118), p(143, 100), 30], [p(143, 100), p(158, 98), 3], [p(158, 98), p(232, 226), 10], [p(232, 226), p(300, 268), 9]]
    : [[[-20, y(250)], p(118, 152), 34], [p(118, 152), p(300, 96), 60], [p(300, 96), p(449, 96), 26], [p(449, 96), p(492, 98), 5], [p(492, 98), p(676, 226), 30], [p(676, 226), p(918, 318), 22]];
  return g; }
// the two big quilts of the roof, as cloth you can put a point on: u from the ridge to the edge, v from the doorway to over our heads
function blanketfort_slope(g, side) { var vp = g.vp, S = g.S, z = side < 0 ? 3 : 1.95, F = [vp[0] + (g.P[0] - vp[0]) * z, vp[1] + (g.P[1] - vp[1]) * z],
    b = side < 0 ? g.A : [g.B[0] + 26 * g.f, g.B[1] + 4 * S], sg = (side < 0 ? 20 : 26) * S * (g.ph ? 0.7 : 1),
    c = side < 0 ? [Math.min(-300 * S, g.A[0] - 592 * S * (g.ph ? 0.42 : 1)), g.H * (g.ph ? 0.68 : 0.61)] : [vp[0] + (b[0] - vp[0]) * z, vp[1] + (b[1] - vp[1]) * z], q = blanketfort_quad(g.P, b, c, F);
  return function (u, v) { var p = q(u, v); return [p[0], p[1] + sg * 4 * u * (1 - u) * (1 + v * 0.8)]; }; }
// the skipping rope from the chair to the little chair: the blanket over the doorway hangs on it
function blanketfort_rope(g) { var c = g.chair, r = g.small; return blanketfort_cord([c.x + 49 * c.sx, c.y - 318 * c.sy], [r.x - 45 * r.sx, r.y - 208 * r.sy], (g.ph ? 14 : 22) * g.S, 16); }

// ---------- the things ----------
// the kitchen chair, from behind: 338 tall, standing on 0,0
function blanketfort_chair(C) { var F = blanketfort_F;
  return [F('M-37 -150L-29 -151L-25 -22L-33 -21ZM28 -151L36 -150L33 -20L25 -21Z', C.woodD), F('M-52 -161C-20 -166 22 -165 52 -160L49 -141C20 -138 -22 -139 -50 -142Z', C.woodD), F('M-52 -161C-20 -166 22 -165 52 -160L51 -153C20 -157 -20 -158 -52 -154Z', C.wood),
    F('M-47 -80L46 -84L46 -75L-47 -71ZM-47 -45L47 -47L47 -39L-47 -37Z', C.woodD),
    F('M-45 -330C-16 -343 18 -343 45 -331L45 -303C18 -314 -16 -314 -45 -302ZM-45 -278C-16 -289 18 -290 45 -279L45 -255C16 -265 -16 -264 -45 -253ZM-45 -229C-16 -239 18 -240 45 -230L45 -207C16 -216 -16 -216 -45 -205Z', C.wood),
    F('M-45 -309C-16 -320 18 -320 45 -309L45 -303C18 -314 -16 -314 -45 -302ZM-45 -259C-16 -270 18 -271 45 -260L45 -255C16 -265 -16 -264 -45 -253ZM-45 -211C-16 -222 18 -222 45 -212L45 -207C16 -216 -16 -216 -45 -205Z', C.woodD),
    F('M-56 -333C-59 -346 -39 -347 -42 -333L-42 -160C-42 -100 -43 -50 -46 0L-58 0C-56 -60 -55 -110 -55 -160ZM43 -334C40 -347 59 -347 56 -334L55 -160C55 -110 57 -60 60 1L48 1C45 -50 43 -100 43 -160Z', C.wood),
    F('M-56 -333C-57 -338 -55 -341 -52 -342L-51 -160C-51 -110 -52 -60 -53 0L-58 0C-56 -60 -55 -110 -55 -160ZM43 -334C43 -339 45 -341 47 -342L47 -160C47 -110 50 -60 52 1L48 1C45 -50 43 -100 43 -160Z', C.woodD),
    F('M-44 -330L-42 -333L-42 -160L-44 -160ZM54 -336L56 -334L55 -160L53 -160Z', C.woodL), F('M-30 -331C-10 -337 14 -337 30 -332L30 -329C14 -334 -10 -334 -30 -328Z', C.woodL)]; }
// the little painted chair with a pile of books on its seat, because it was too short: 262 to the top of the books
function blanketfort_small(C) { var F = blanketfort_F, K = blanketfort_K, B = [[-1, -127, 78, 24, C.redD, C.red, -1], [1, -150, 70, 22, C.mustD, C.must, 1.2], [-2, -172, 80, 22, C.blueDD, C.blueD, -0.8], [1, -194, 62, 22, C.creamD, C.cream, 1.6], [-1, -216, 74, 22, C.redD, C.redL, -1.4], [1, -238, 66, 24, C.kraftD, C.kraft, 1]], o = [];
  o.push(F('M-30 -120L-22 -120L-20 -14L-28 -14ZM22 -120L30 -120L28 -13L20 -13Z', C.blueDD));
  B.forEach(function (b, i) { var w = b[2] / 2, h = b[3]; o.push({t: [b[0], b[1], 1, 1, b[6]], k: [F(rect(-w, -h, 2 * w, h + 1), b[5]), F(rect(-w, -5, 2 * w, 6), b[4]), F(rect(-w + 8, -h, 4, h + 1) + rect(w - 15, -h, 5, h + 1), i % 3 === 1 ? C.redD : C.mustL)]}); });
  o.push(F('M-45 -128C-16 -131 18 -131 46 -127L44 -112C14 -109 -16 -110 -43 -113Z', C.blueD), F('M-39 -56L40 -58L40 -50L-39 -48Z', C.blueD));
  o.push(F('M-27 -190L-21 -190L-20 -127L-26 -127ZM-9 -193L-3 -193L-3 -128L-9 -128ZM8 -193L14 -193L14 -128L8 -128ZM25 -190L31 -190L30 -127L24 -127Z', C.blue));
  o.push(F('M-48 -206C-18 -217 20 -217 49 -207L48 -187C18 -196 -18 -196 -47 -186Z', C.blue), F('M-47 -191C-18 -201 18 -201 48 -192L48 -187C18 -196 -18 -196 -47 -186Z', C.blueD));
  o.push(F('M-52 -207C-53 -218 -38 -218 -39 -207L-40 -110C-40 -70 -43 -30 -46 1L-56 1C-53 -40 -51 -80 -51 -110ZM40 -208C39 -219 54 -219 53 -208L51 -110C51 -80 54 -40 57 0L47 0C44 -30 41 -70 40 -110Z', C.blue));
  o.push(F('M-52 -207C-52 -212 -50 -215 -48 -215L-47 -110C-47 -70 -50 -30 -52 1L-56 1C-53 -40 -51 -80 -51 -110ZM40 -208C40 -212 42 -215 44 -216L44 -110C45 -70 48 -30 51 0L47 0C44 -30 41 -70 40 -110Z', C.blueD));
  // where the paint has worn off
  o.push(F('M-50 -96L-44 -99L-43 -82L-48 -79ZM47 -34L52 -38L54 -20L50 -16ZM-6 -208L6 -210L4 -203L-9 -202Z', C.kraftL), K('M20 -207l9 1', C.kraftL, 2.4));
  return o; }
// the broom, standing on its handle: its bristles push the roof up (0,0 is the foot, `h` how long it is)
function blanketfort_broom(C, h) { var F = blanketfort_F, K = blanketfort_K, d = '', i, t = -h, Y = function (v) { return n1(t + v); };
  for (i = 0; i < 11; i++) { var x = -40 + i * 8 + (hash(i + 4) - 0.5) * 5; d += 'M' + PT(x * 0.42, t + 74) + 'L' + PT(x, t + 8 + hash(i) * 12); }
  return [F('M-5 0L5 0L6.5 ' + Y(80) + 'L-6.5 ' + Y(80) + 'Z', C.kraftL), F('M-5 0L-1.6 0L-2 ' + Y(80) + 'L-6.5 ' + Y(80) + 'Z', C.kraftD), F('M-5.4 -130L5.3 -134L5.7 -178L-5.6 -172Z', C.red), F('M-5.4 -130L-1.8 -131L-2 -174L-5.6 -172Z', C.redD),
    F('M-15 ' + Y(92) + 'C-18 ' + Y(74) + ' -40 ' + Y(50) + ' -49 ' + Y(9) + 'L-37 ' + Y(13) + 'L-31 ' + Y(2) + 'L-20 ' + Y(9) + 'L-9 ' + Y(-3) + 'L3 ' + Y(6) + 'L15 ' + Y(-1) + 'L24 ' + Y(9) + 'L37 ' + Y(3) + 'L47 ' + Y(15) + 'C38 ' + Y(50) + ' 17 ' + Y(74) + ' 15 ' + Y(92) + 'Z', C.must),
    F('M-15 ' + Y(92) + 'C-18 ' + Y(74) + ' -40 ' + Y(50) + ' -49 ' + Y(9) + 'L-37 ' + Y(13) + 'C-32 ' + Y(44) + ' -12 ' + Y(70) + ' -6 ' + Y(92) + 'Z', C.mustD), K(d, C.mustD, 1.7), K('M8 ' + Y(62) + 'L24 ' + Y(20) + 'M14 ' + Y(58) + 'L34 ' + Y(22), C.mustL, 1.8),
    K('M-25 ' + Y(56) + 'C-8 ' + Y(61) + ' 10 ' + Y(60) + ' 26 ' + Y(54) + 'M-20 ' + Y(68) + 'C-6 ' + Y(72) + ' 8 ' + Y(72) + ' 21 ' + Y(67), C.redD, 3), F('M-16 ' + Y(78) + 'L16 ' + Y(77) + 'L14 ' + Y(96) + 'L-14 ' + Y(97) + 'Z', C.kraftD)]; }
// a rubber boot, toe to the right, standing on 0,0: the broom stands in it (its back rim, then its front)
function blanketfort_boot(C) { var F = blanketfort_F, K = blanketfort_K;
  return [F('M-26 -83C-12 -77 12 -77 24 -83C22 -60 21 -48 25 -40C36 -33 58 -34 66 -20C70 -12 68 -6 66 -4L-24 -3C-29 -26 -21 -52 -26 -83Z', C.rubber), F('M-26 -83C-23 -80 -18 -79 -12 -78C-9 -52 -14 -28 -11 -3L-24 -3C-29 -26 -21 -52 -26 -83Z', C.rubberD),
    F('M-27 -6L67 -8C70 -2 68 3 62 4L30 4L27 0L2 0L-2 5L-25 5C-29 2 -29 -2 -27 -6Z', C.ink), F('M34 -29C46 -28 56 -26 60 -18C50 -22 42 -23 33 -23Z', C.mustL), K('M-22 -70C-8 -65 10 -65 21 -70', C.rubberD, 2.4)]; }
// a cushion: soft corners, one of them sat on
function blanketfort_cush(w, h, f, fD) { var F = blanketfort_F, a = w / 2;
  return [F('M' + PT(-a, -h * 0.86) + 'C' + PT(-a * 0.5, -h * 0.98) + ' ' + PT(a * 0.4, -h * 1.02) + ' ' + PT(a * 0.96, -h * 0.9) + 'C' + PT(a * 1.02, -h * 0.6) + ' ' + PT(a * 0.99, -h * 0.3) + ' ' + PT(a * 1.05, -h * 0.05) + 'C' + PT(a * 0.4, h * 0.03) + ' ' + PT(-a * 0.5, h * 0.02) + ' ' + PT(-a * 1.03, 0) + 'C' + PT(-a * 0.93, -h * 0.3) + ' ' + PT(-a * 0.92, -h * 0.6) + ' ' + PT(-a, -h * 0.86) + 'Z', f),
    F('M' + PT(a * 1.05, -h * 0.05) + 'C' + PT(a * 0.4, h * 0.03) + ' ' + PT(-a * 0.5, h * 0.02) + ' ' + PT(-a * 1.03, 0) + 'C' + PT(-a * 0.93, -h * 0.3) + ' ' + PT(-a * 0.92, -h * 0.6) + ' ' + PT(-a, -h * 0.86) + 'C' + PT(-a * 0.8, -h * 0.5) + ' ' + PT(-a * 0.62, -h * 0.26) + ' ' + PT(-a * 0.1, -h * 0.17) + 'C' + PT(a * 0.4, -h * 0.1) + ' ' + PT(a * 0.8, -h * 0.18) + ' ' + PT(a * 1.05, -h * 0.05) + 'Z', fD)]; }
// the sofa's near end: its arm is 0..190 across, the rest goes off the left edge
function blanketfort_sofa(C, ph) { var F = blanketfort_F, K = blanketfort_K;
  return [F('M-260 -60L-260 -452C-160 -476 -60 -478 -6 -462C24 -454 34 -440 34 -414L34 -60Z', C.sofa), F('M-260 -452C-160 -476 -60 -478 -6 -462C24 -454 34 -440 34 -414L34 -396C20 -426 -4 -440 -40 -444C-120 -452 -200 -446 -260 -432Z', C.sofaL), F('M-14 -290L34 -320L34 -60L-14 -60Z', C.sofaD),
    F('M-260 -238C-150 -250 -40 -248 14 -236L14 -120L-260 -120Z', C.sofaL), F('M-260 -158C-150 -146 -40 -148 14 -158L14 -100L-260 -100Z', C.sofa),
    F('M4 -6C-3 -110 0 -200 -9 -262C-16 -318 26 -336 94 -338C166 -339 206 -318 200 -262C194 -196 197 -104 189 -6Z', C.sofa), F('M4 -6C-3 -110 0 -200 -9 -262C-16 -318 26 -336 94 -338C48 -326 30 -302 32 -262C36 -180 30 -90 42 -6Z', C.sofaD),
    F('M94 -338C166 -339 206 -318 200 -262C197 -240 196 -220 195 -198C188 -244 188 -284 168 -306C150 -324 122 -332 94 -338Z', C.sofaL), K('M26 -20C22 -110 27 -190 21 -258C19 -298 48 -315 95 -316C146 -317 175 -300 172 -258C167 -180 171 -100 166 -20', C.sofaL, 2.6),
    F('M22 -6L48 -6L43 14L27 14ZM148 -6L174 -6L169 14L153 14Z', C.kraftD),
    // where the cat does its nails
    ph ? null : K('M114 -212L116 -150M104 -200L107 -160M148 -214L150 -140M157 -202L157 -156M128 -208L131 -146M138 -200L139 -152', C.sofaD, 2.4), ph ? null : {t: [133, -178, 1, 1, -32], k: [F('M-30 -8C-34 -8 -36 -4 -36 0C-36 5 -33 9 -29 9L29 9C34 9 36 5 36 0C36 -5 34 -9 29 -9Z', C.kraftL || C.bearL), F('M-11 -9L10 -9L10 9L-11 9Z', C.cream), K('M-28 -3l0 .1M-22 3l0 .1M-19 -4l0 .1M19 -3l0 .1M24 3l0 .1M29 -3l0 .1M-29 3l0 .1M17 4l0 .1', C.kraftD, 2.2)]}]; }
// the cat asleep on the sofa's arm, 0,0 where it lies: `ear` twitches (degrees), `br` breathes (0..1), `tl` swings its tail (-1..1), `up` opens its eyes
function blanketfort_catTail(a) { var o = [], i, b = [], n = 14; for (i = 0; i <= n; i++) { var u = i / n, x = -74 - 16 * Math.sin(u * 1.7) + a * 30 * u * u, y = -14 + 112 * u - 20 * Math.max(0, u - 0.7) * (1 + Math.abs(a)), w = (8 + 8 * Math.sin(Math.min(1, u * 1.15) * 2.7)) * (u > 0.94 ? 0.66 : 1); o.push([x - w, y + (i % 3 === 1 ? 2.5 : 0)]); b.unshift([x + w, y + (i % 3 === 2 ? 2.5 : 0)]); }
  o.push([o[n][0] + 9 + a * 5, o[n][1] + 11]); return o.concat(b); }
function blanketfort_cat(C, br, ear, tl, up) { var F = blanketfort_F, K = blanketfort_K, tp = blanketfort_catTail(tl);
  return [{d: blanketfort_sm(tp), f: C.catK, v: 1}, {d: blanketfort_sm(tp.slice(10, 21)), f: C.cream, v: 1},
    {t: [0, 0, 1, 1 + br * 0.022, 0], k: [F('M-96 8C-106 -20 -100 -52 -80 -69L-85 -78L-68 -76C-46 -92 -16 -98 14 -92L27 -89C56 -80 78 -62 84 -34L88 10C70 16 50 2 20 4C-20 2 -50 2 -62 12C-74 20 -90 20 -96 8Z', C.cream), F('M2 -94C18 -95 38 -89 52 -78C48 -66 34 -70 26 -62C14 -58 2 -68 2 -80Z', C.must), F('M-96 8C-106 -20 -100 -52 -80 -69L-85 -78L-68 -76C-58 -83 -46 -88 -34 -91C-20 -80 -26 -66 -36 -58C-20 -50 -8 -30 -12 4C-34 2 -52 4 -62 12C-74 20 -90 20 -96 8Z', C.catK),
      F('M-52 4C-58 -14 -44 -26 -26 -22C-12 -18 -8 -8 -10 4Z', C.cream), F('M22 4C16 -8 16 -22 26 -32L44 -12C58 -6 74 -4 88 2L88 9C70 15 50 2 22 4Z', C.creamD)]},
    {t: [58, -36 - br * 1.4, 1, 1, 2], k: [{t: [-24, -22, 1, 1, -4 + ear], k: [F('M-13 6C-16 -14 -15 -30 -11 -42C0 -34 12 -22 17 -8Z', C.must), F('M-7 0C-9 -12 -9 -22 -8 -30C-1 -23 6 -14 9 -6Z', C.redL)]}, {t: [22, -24, 1, 1, 4 - ear * 0.4], k: [F('M-15 -8C-10 -22 0 -33 12 -40C15 -28 15 -12 12 6Z', C.catK), F('M-7 -7C-4 -16 2 -23 9 -29C10 -20 10 -10 8 0Z', C.redL)]},
      F('M-41 0C-41 -24 -23 -37 0 -37C24 -37 41 -24 40 -1L47 5L38 8C34 24 18 30 0 30C-20 30 -34 23 -38 9L-48 8Z', C.cream), F('M-41 0C-41 -24 -23 -37 -2 -37C0 -22 -6 -8 -18 -4C-28 0 -34 4 -38 9L-48 8Z', C.must), F('M6 -37C26 -35 41 -22 40 -1L47 5L38 8C30 -2 22 -2 18 -8C12 -16 8 -26 6 -37Z', C.catK), F('M-24 24C-8 32 16 31 30 20C22 34 -10 38 -24 24Z', C.creamD),
      up ? F(blanketfort_e(-16, 2, 6.4, 6.8) + blanketfort_e(20, 2, 6.4, 6.8), C.mustL) : K('M-24 3C-20 8 -13 8 -9 4M12 4C16 9 23 8 27 3', C.catE, 2.8), up ? F(blanketfort_e(-17.500, 1.5, 3, 5.4) + blanketfort_e(18.500, 1.5, 3, 5.4), C.catE) : null, F('M-3 10L6 10L1.6 15Z', C.redL), K('M1.6 15C1 20 -4 21 -7 19M1.6 15C2 20 7 21 10 18', C.catE, 1.8), K('M-26 13L-50 10M-26 17L-48 21M28 12L52 8M28 16L50 20', C.creamD, 1.2)]},
    F('M24 -6C18 14 18 34 26 41C35 46 45 41 44 30C43 16 48 4 48 -8Z', C.cream), F('M24 -6C18 14 18 34 26 41C29 43 31 43 33 43C27 32 29 12 34 -8Z', C.creamD), K('M31 42L31 35M38 42L37 35', C.kraftD, 1.6)]; }
// the bear that has the torch, sitting on 0,0; the middle of the torch's glass
var blanketfort_LENS = [102.4, -143];
function blanketfort_bear(C) { var F = blanketfort_F, K = blanketfort_K;
  return [F('M-84 2C-40 9 60 9 104 1C70 -9 -50 -9 -84 2Z', C.shade, C.so), F('M-54 -166C-58 -186 -34 -196 -24 -182L-20 -164ZM20 -178C30 -194 54 -186 50 -166L36 -154Z', C.bearD), F('M-49 -168C-50 -180 -36 -184 -29 -176L-28 -166ZM27 -176C34 -185 47 -179 45 -168L36 -162Z', C.bearL),
    F('M-46 -22C-56 -64 -40 -100 -2 -102C36 -102 54 -66 47 -20C30 0 -30 0 -46 -22Z', C.bear), F('M-46 -22C-56 -64 -40 -100 -2 -102C-26 -88 -32 -56 -22 -8C-32 -10 -40 -14 -46 -22Z', C.bearD), K('M4 -98C9 -70 9 -40 3 -8', C.bearD, 1.8, '5 4'), F('M10 -56L30 -60L33 -38L13 -35Z', C.red), K('M12 -58l1 5M19 -60l1 5M27 -61l1 5M14 -34l-1 -5M23 -35l-1 -5M31 -37l-1 -5', C.cream, 1.6),
    F('M-50 -134C-50 -164 -28 -178 -1 -178C28 -178 48 -162 47 -132C46 -106 26 -92 -2 -92C-30 -92 -50 -106 -50 -134Z', C.bear), F('M-50 -134C-50 -164 -28 -178 -1 -178C-24 -168 -36 -148 -33 -124C-31 -110 -22 -100 -8 -92C-32 -92 -50 -106 -50 -134Z', C.bearD),
    F('M-20 -120C-20 -132 -10 -138 2 -138C15 -138 24 -131 23 -119C22 -107 12 -102 1 -102C-11 -102 -20 -108 -20 -120Z', C.bearL), F('M-7 -130C-3 -134 7 -134 11 -130C10 -123 4 -120 2 -120C-1 -120 -6 -124 -7 -130Z', C.ink), K('M2 -120L2 -114M-6 -112C-3 -108 7 -108 10 -112', C.ink, 2),
    F(blanketfort_e(-19, -143, 5.4), C.ink), F(blanketfort_e(25, -143, 6.8), C.blueD), K('M22.6 -145.4l4.8 4.8M27.4 -145.4l-4.8 4.8', C.cream, 1.4), F(blanketfort_e(-17.4, -145, 1.6), C.cream),
    // its legs, their soles to us
    F('M-82 -18C-86 -44 -62 -56 -44 -46C-26 -38 -24 -10 -40 0C-56 8 -78 2 -82 -18Z', C.bear), F('M-74 -20C-76 -38 -60 -46 -49 -39C-38 -32 -38 -14 -48 -8C-58 -3 -72 -6 -74 -20Z', C.bearL), F('M22 -4C10 -18 18 -44 38 -50C58 -54 76 -38 72 -18C68 2 38 8 22 -4Z', C.bear), F('M31 -10C24 -20 30 -38 43 -41C56 -43 66 -32 63 -20C60 -6 42 -2 31 -10Z', C.bearL), K('M44 -34l8 14M54 -33l-10 11', C.red, 2.2),
    // the torch, and the arm round it
    {t: [74, -46, 1, 1, 16], k: [F('M-12 26L12 26L13 -68L-13 -68Z', C.red), F('M-12 26L-4 26L-4 -68L-13 -68Z', C.redD), F('M-13 -66L13 -66L23 -92L-23 -92Z', C.red), F('M-13 -66L-5 -66L-10 -92L-23 -92Z', C.redD), F('M-24 -91L24 -91L24 -102L-24 -102Z', C.cream), F('M-24 -91L-10 -91L-10 -102L-24 -102Z', C.creamD), F('M-22 -102C-12 -107 12 -107 22 -102Z', C.pool), F('M4 -40L10 -40L10 -26L4 -26Z', C.ink), F('M-13 14L13 14L13 20L-13 20Z', C.creamD)]},
    F('M30 -92C50 -92 66 -80 84 -70C96 -62 94 -46 80 -46C62 -48 42 -56 30 -66Z', C.bear), F('M34 -70C50 -60 66 -53 86 -49C84 -46 82 -46 80 -46C62 -48 42 -56 32 -68Z', C.bearD), F('M-42 -92C-62 -84 -70 -64 -66 -44C-60 -36 -48 -38 -46 -48C-44 -58 -42 -66 -34 -74Z', C.bear), F('M-42 -92C-62 -84 -70 -64 -66 -44C-62 -39 -57 -38 -53 -40C-58 -56 -54 -76 -42 -92Z', C.bearD)]; }
// pieces of popcorn, four different ones, each about 24 across
var blanketfort_POP = [['M-11 2C-14 -5 -8 -11 -3 -8C0 -14 9 -12 8 -5C14 -4 13 5 7 5C6 12 -3 12 -4 7C-9 9 -12 6 -11 2Z', 'M-11 2C-9 3 -7 2 -6 0C-5 4 0 6 4 4C3 8 -2 9 -4 7C-9 9 -12 6 -11 2Z', 'M-2 -2C1 -4 4 -2 3 1C0 3 -3 1 -2 -2Z'], ['M-9 -4C-9 -10 -2 -12 1 -8C6 -12 13 -7 10 -1C14 3 9 10 4 7C0 12 -8 10 -7 5C-13 4 -13 -3 -9 -4Z', 'M-7 5C-13 4 -13 -3 -9 -4C-9 1 -5 2 -2 1C0 5 5 5 8 2C11 5 8 9 4 7C0 12 -8 10 -7 5Z', 'M0 -4C4 -4 5 -1 3 0C0 1 -2 -2 0 -4Z'],
  ['M-10 5C-14 0 -10 -7 -5 -6C-5 -12 4 -13 6 -8C12 -8 13 0 9 2C11 8 4 11 0 8C-4 12 -11 10 -10 5Z', 'M-10 5C-12 2 -12 -1 -10 -4C-8 1 -5 3 -1 2C2 6 7 5 9 2C11 8 4 11 0 8C-4 12 -11 10 -10 5Z', 'M1 -3C4 -5 7 -2 5 0C2 2 -1 0 1 -3Z'], ['M-8 -7C-4 -13 4 -11 5 -6C11 -7 14 1 9 4C9 10 1 11 -1 7C-6 11 -12 6 -10 1C-14 -2 -12 -7 -8 -7Z', 'M-10 1C-13 -1 -12 -5 -10 -6C-10 -2 -7 0 -4 -1C-3 3 1 5 5 3C8 4 9 4 9 4C9 10 1 11 -1 7C-6 11 -12 6 -10 1Z', 'M-3 -5C0 -6 2 -4 1 -2C-2 -1 -4 -2 -3 -5Z']];
function blanketfort_pop(C, i, x, y, s, r) { var p = blanketfort_POP[i % 4]; return {t: [x, y, s, s, r], k: [blanketfort_F(p[0], C.cream), blanketfort_F(p[1], C.creamD), blanketfort_F(p[2], C.must)]}; }
// the enamel mixing bowl, 150 across, on 0,0
function blanketfort_bowl(C) { var F = blanketfort_F, o = [F('M-70 4C-30 12 50 11 84 3C50 -6 -40 -6 -70 4Z', C.shade, C.so), F('M-66 -64C-60 -82 -40 -88 -30 -102C-14 -100 -8 -114 8 -110C20 -112 28 -98 42 -96C54 -90 64 -80 66 -64Z', C.creamD)], q = [[-54, -68], [-38, -76], [-18, -72], [4, -74], [26, -72], [46, -74], [58, -66], [-46, -84], [-26, -90], [-4, -94], [18, -92], [38, -86], [-14, -106], [10, -110], [0, -80], [30, -80]];
  q.forEach(function (p, i) { o.push(blanketfort_pop(C, i * 3 + 1, p[0], p[1], 0.9 + hash(i) * 0.25, hash(i + 9) * 360)); });
  o.push(F('M-74 -66C-40 -58 40 -58 75 -67C74 -30 52 -4 34 1L-32 2C-54 -4 -74 -32 -74 -66Z', C.cream), F('M-74 -66C-66 -64 -56 -62 -46 -61C-44 -34 -32 -12 -10 2L-32 2C-54 -4 -74 -32 -74 -66Z', C.creamD), F('M-75 -68C-40 -60 40 -60 76 -69L75 -60C40 -52 -40 -52 -74 -59Z', C.blueD), F('M53 -57C57 -59 61 -57 60 -53C60 -49 55 -50 54 -47C51 -49 50 -54 53 -57Z', C.ink), F('M20 -65L30 -66L28 -57L22 -57Z', C.cream)); return o; }
// a mug of cocoa
function blanketfort_mug(C) { var F = blanketfort_F, K = blanketfort_K; return [F('M-30 3C-10 8 26 8 44 1C24 -5 -16 -5 -30 3Z', C.shade, C.so), K('M24 -40C42 -44 46 -18 24 -14', C.creamD, 7), F('M-26 -52C-10 -47 12 -47 26 -52L23 -6C18 3 -18 3 -23 -6Z', C.cream), F('M-26 -52C-22 -51 -18 -50 -14 -49C-15 -30 -14 -12 -10 1C-18 0 -22 -3 -23 -6Z', C.creamD), F('M-25.4 -36L25.2 -37L24.6 -28L-24.8 -27Z', C.red), F('M-26 -52C-22 -59 22 -59 26 -52C16 -46 -16 -46 -26 -52Z', C.creamD), F('M-22 -52C-18 -56 18 -56 22 -52C14 -48 -14 -48 -22 -52Z', C.kraftD), F('M-10 -55L-1 -57L1 -51L-8 -50ZM4 -56L12 -54L10 -49L3 -51Z', C.cream)]; }
// the sketchbook, open at the plan of the fort
function blanketfort_sketch(C) { var F = blanketfort_F, K = blanketfort_K; return [F('M-96 6L92 12L106 -6L-84 -12Z', C.shade, C.so), F('M-92 0L-62 -46L4 -42L6 6Z', C.cream), F('M4 -42L70 -45L98 3L6 6Z', C.cream), F('M4 -42L-10 -43L-16 5L6 6Z', C.creamD), F('M-92 0L6 6L98 3L98 8L6 11L-92 5Z', C.kraftD),
  K('M-66 -8L-38 -34L-14 -9M-38 -34L-41 -6M-60 -8L-46 -8M-34 -7L-20 -8', C.red, 2.4), K('M-52 -36l4 3M-28 -38l-3 4', C.mustD, 2.2), K('M22 -30L56 -32M23 -22L62 -24M24 -14L50 -15', C.blue, 1.8), K('M66 -12l10 -7M66 -19l11 6', C.red, 2),
  F('M104 -16L142 -30L145 -24L108 -9L100 -9Z', C.blueD), F('M106 -16L112 -11L108 -9L100 -9Z', C.kraftL), F('M96 24L136 18L138 25L98 31L90 28Z', C.must), F('M98 24L100 31L90 28Z', C.mustD)]; }
// the odd sock
function blanketfort_sock(C) { var F = blanketfort_F, K = blanketfort_K; return [F('M-40 6C-10 11 40 9 56 2C40 -4 -20 -4 -40 6Z', C.shade, C.so), F('M-42 -30C-34 -38 -22 -38 -14 -33C-8 -22 2 -18 18 -20C38 -22 54 -14 52 -3C49 6 28 6 8 5C-16 5 -34 0 -38 -12Z', C.green), F('M-38 -12C-34 0 -16 5 8 5C28 6 49 6 52 -3C40 1 16 -2 0 -6C-18 -10 -26 -18 -30 -27C-36 -24 -40 -18 -38 -12Z', C.greenD), K('M-39 -22C-32 -28 -22 -28 -14 -25M-36 -14C-29 -19 -20 -19 -11 -17', C.cream, 3), F('M34 -19C46 -17 53 -11 52 -3C47 -1 42 -1 36 -2C33 -8 32 -14 34 -19Z', C.cream), F('M-12 -6C-8 -10 0 -8 0 -3C-4 -1 -10 -2 -12 -6Z', C.ink)]; }
// the cardboard rocket, half painted, on 0,0: 470 tall
function blanketfort_rocket(C) { var F = blanketfort_F, K = blanketfort_K;
  return [F('M-150 2L-72 -122L-70 -4Z', C.kraftD), F('M-150 2L-146 -6L-72 -122L-72 -112L-140 2Z', C.kraftL), F('M-74 0L-80 -330L62 -334L70 0Z', C.kraft), F('M62 -334L104 -322L112 -4L70 0Z', C.kraftD),
    // painted as far as it got
    F('M-80 -330L62 -334L66 -196L56 -186L50 -200L38 -168L30 -190L14 -176L6 -196L-8 -160L-18 -182L-34 -174L-40 -192L-56 -150L-62 -176L-77 -170Z', C.red), F('M62 -334L104 -322L107 -210L96 -188L88 -214L78 -178L66 -196Z', C.redD), K('M-66 -154L-65 -138M-44 -178L-45 -150M10 -178L9 -154M44 -186L44 -160', C.red, 4),
    F('M-96 -322C-62 -364 -16 -428 4 -474C28 -430 78 -364 120 -318C78 -300 -44 -298 -96 -322Z', C.kraftL), F('M4 -474C28 -430 78 -364 120 -318C104 -311 82 -307 58 -305C48 -360 26 -422 4 -474Z', C.kraft), K('M-8 -444C-24 -406 -38 -360 -44 -309', C.kraftD, 1.8, '6 5'), F('M-96 -322C-44 -298 78 -300 120 -318L118 -309C76 -290 -44 -288 -92 -312Z', C.kraftD), F('M-34 -318L8 -322L10 -290L-32 -287ZM58 -321L88 -326L92 -297L62 -291Z', C.creamD, 0.85),
    // the window: a paper plate
    F('M-52 -254C-52 -284 -30 -300 -5 -299C22 -298 40 -280 39 -252C38 -226 18 -210 -6 -210C-32 -211 -52 -228 -52 -254Z', C.cream), F('M-38 -254C-38 -274 -24 -286 -6 -285C14 -284 26 -272 25 -253C24 -234 12 -224 -6 -224C-24 -224 -38 -235 -38 -254Z', C.blueD), F('M-38 -254C-38 -274 -24 -286 -6 -285C-20 -276 -26 -262 -24 -246C-23 -238 -19 -230 -13 -225C-28 -226 -38 -237 -38 -254Z', C.blueDD),
    // the box's own printing, the wrong way up
    F('M-52 -104L-40 -104L-40 -72L-32 -72L-46 -54L-60 -72L-52 -72ZM-20 -104L-8 -104L-8 -72L0 -72L-14 -54L-28 -72L-20 -72ZM-62 -48L4 -50L4 -45L-62 -43Z', C.kraftD), K('M18 -128C30 -140 48 -138 54 -124M-68 -140C-30 -146 10 -146 60 -142', C.ink, 1.6, '7 5', 0.6),
    F('M52 -2L62 -126L156 6Z', C.kraftL), F('M-86 -40L-40 -52L-36 -40L-82 -28ZM40 -70L82 -60L79 -47L37 -57Z', C.creamD, 0.8)]; }
// the jam jar of red paint
function blanketfort_jar(C) { var F = blanketfort_F, K = blanketfort_K; return [F('M-28 3C-8 8 26 7 40 0C22 -6 -14 -6 -28 3Z', C.shade, C.so), K('M4 -34L24 -92', C.kraftL, 5), F('M20 -88L29 -85L36 -104C32 -110 27 -111 24 -106Z', C.red), F('M-22 -48C-12 -45 12 -45 22 -48L23 -4C16 3 -16 3 -23 -4Z', C.blueL, 0.8), F('M-22.6 -26C-10 -22 10 -22 22.8 -27L23 -4C16 3 -16 3 -23 -4Z', C.red), F('M-22 -48C-16 -53 16 -53 22 -48C14 -44 -14 -44 -22 -48Z', C.cream), F('M-22.6 -26C-20 -25 -16 -24 -12 -24L-10 2C-16 1 -20 -1 -23 -4Z', C.redD), F('M30 6C36 2 48 4 46 9C42 13 30 12 30 6Z', C.red)]; }
// a clothes peg biting a line at 0,0 (kind: 0 wood, 1 red plastic, 2 blue plastic, 3 a big safety pin)
function blanketfort_peg(C, kind) { var F = blanketfort_F, K = blanketfort_K; if (kind === 3) return [K('M-18 5C-23 1 -21 -6 -15 -5L16 0M-18 5L15 11', C.ink, 4.4), K('M-18 5C-23 1 -21 -6 -15 -5L16 0M-18 5L15 11', C.creamD, 2.4), F('M13 -5C22 -5 25 2 24 7C23 13 18 15 13 14Z', C.blue)];
  var a = kind === 1 ? C.red : kind === 2 ? C.blueL : C.woodL, b = kind === 1 ? C.redD : kind === 2 ? C.blueD : C.woodD; return [F('M-7 -16L-1 -15L-1 18L-5 19L-7 4Z', b), F('M1 -15L7 -17L7 4L5 19L0 18Z', a), K('M-7 -1L7 -2', C.ink, 2.2)]; }
// a paper star on a thread, cut out of squared paper: 0,0 is its middle
function blanketfort_pstar(C, r, seed) { var F = blanketfort_F, i, a = [], b = []; for (i = 0; i < 10; i++) { var an = -Math.PI / 2 + i * Math.PI / 5, q = (i % 2 ? 0.44 : 1) * r * (0.92 + hash(seed + i) * 0.18); a.push([Math.cos(an) * q, Math.sin(an) * q]); } for (i = 0; i < 10; i += 2) b.push(blanketfort_p([a[i], a[(i + 1) % 10], [0, 0]])); var c = seed > 22 ? [C.blue, C.blueD] : [C.cream, C.creamD]; return [F(blanketfort_p(a), c[0]), F(b.join(''), c[1])]; }
// the fairy lights: every cord from peg to peg, hung by eye; `br` (-1..1) lets them all sink and rise a little with the roof
function blanketfort_lights(g, br) { var o = {cords: [], bulbs: []}, n = 0;
  g.cords.forEach(function (c) { var cd = blanketfort_cord(c[0], c[1], (c[2] + br * 3) * g.S, 14), l = Math.sqrt(Math.pow(c[1][0] - c[0][0], 2) + Math.pow(c[1][1] - c[0][1], 2)), m = Math.round(l / ((g.ph ? 27 : 38) * g.S)), k; o.cords.push(cd); if (l < 60 * g.S) return;
    for (k = 0; k < m; k++) { var t = (k + 0.5 + (hash(n + 21) - 0.5) * 0.5) / m, f = t * 14, i = Math.floor(f), q = blanketfort_mid(cd[i], cd[Math.min(14, i + 1)], f - i); o.bulbs.push({x: q[0], y: q[1], a: (hash(n + 5) - 0.5) * 46, n: n, red: n % 7 === 3, off: n === (g.ph ? 7 : 16)}); n++; } });
  return o; }
function blanketfort_bulb(C, b, lit) { var F = blanketfort_F, no = b.off || !lit, c = no ? C.bulbOff : b.red ? C.bulbR : C.bulb; return [F('M-3.4 -3L3.4 -3L3.4 4L-3.4 4Z', C.wire), F('M-3.4 3.4C-7.6 9 -6.4 17 0 21C6.4 17 7.8 9 3.4 3.4Z', c), F('M-3.4 3.4C-7.6 9 -6.4 17 0 21C-2.6 16 -3 9 -0.8 3.4Z', no ? C.kraftD : b.red ? C.redL : C.mustL, no ? 0.5 : 0.75)]; }
// the torch's round of light: it falls on a sloping quilt, so it's a leaning oval that wavers a little over the folds (its outline, k times its full size)
var blanketfort_oval = (function () { var o = [], i; for (i = 0; i < 48; i++) { var a = i / 48 * Math.PI * 2; o.push([Math.cos(a), Math.sin(a), 1 + 0.006 * Math.sin(a * 5 + 1) + 0.005 * Math.sin(a * 8)]); } return o; })();
function blanketfort_spot(g, x, y, k) { var r = g.pool[2] * k, c = Math.cos(g.pool[3] * Math.PI / 180), s = Math.sin(g.pool[3] * Math.PI / 180), as = g.pool[4]; return blanketfort_oval.map(function (p) { var u = p[0] * r * as * p[2], v = p[1] * r * p[2]; return [x + u * c - v * s, y + u * s + v * c]; }); }
// its beam, from the torch's glass to the near side of the oval `o` round x, y
function blanketfort_beam(g, o, x, y) { var lx = g.bear[0] + blanketfort_LENS[0] * g.f, ly = g.bear[1] + blanketfort_LENS[1] * g.f, dx = x - lx, dy = y - ly, d = Math.sqrt(dx * dx + dy * dy), w = 20 * g.f, nx = -dy / d * w, ny = dx / d * w, hi = -9, lo = 9, ih = 0, il = 0, n = o.length, out = [[lx + nx, ly + ny]], i;
  o.forEach(function (p, k) { var px = p[0] - lx, py = p[1] - ly, a = Math.atan2(dx * py - dy * px, dx * px + dy * py); if (a > hi) { hi = a; ih = k; } if (a < lo) { lo = a; il = k; } });
  var far = function (st) { var m = 0, q = 0, k; for (k = ih; k !== il; k = (k + st + n) % n) { m += Math.pow(o[k][0] - lx, 2) + Math.pow(o[k][1] - ly, 2); q++; } return m / Math.max(1, q); }, st = far(1) < far(-1) ? 1 : -1;
  for (i = ih; i !== il; i = (i + st + n) % n) out.push(o[i]); out.push(o[il], [lx - nx, ly - ny]); return out; }
// a wisp of steam, `u` of the way through its life
function blanketfort_steam(u, seed) { var a = [], b = [], i; for (i = 0; i <= 7; i++) { var t = i / 7, y = -58 - u * 34 - t * 46, x = Math.sin(t * 4.2 + seed + u * 2) * (4 + t * 8), w = 4.6 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)) * (1 - 0.3 * t); a.push([x - w, y]); b.unshift([x + w, y]); } return blanketfort_sm(a.concat(b)); }
// the thing over the doorway that never stays put: the third peg along the rope
function blanketfort_pegs(g) { var r = blanketfort_rope(g), at = g.ph ? [1.2, 5, 8.6, 12.4, 15] : [0.9, 3.1, 6.4, 8.3, 11.6, 14.8], kinds = g.ph ? [0, 1, 0, 3, 2] : [0, 1, 0, 3, 0, 2]; return at.map(function (t, i) { var k = Math.floor(t), p = blanketfort_mid(r[k], r[Math.min(16, k + 1)], t - k); return {x: p[0], y: p[1] + (hash(i + 3) - 0.5) * 3 * g.S, k: kinds[i], a: 3 + (hash(i + 40) - 0.5) * 22}; }); }
function blanketfort_stars(g) { return g.ph ? [[30, 0, 196, 11]].map(function (s, i) { return {x: g.W * s[0] / 390, y0: 0, l: g.H * s[2] / 800, r: s[3] * g.S * 1.1, i: i}; }) : [[205, 0, 252, 21], [386, 0, 176, 15], [742, 0, 118, 18]].map(function (s, i) { return {x: g.W / 2 + (s[0] - 640) * g.S, y0: 0, l: g.H * s[2] / 800, r: s[3] * g.S, i: i}; }); }

SCENES.blanketfort = function (W, H, dk, rnd) {
  var C = blanketfort_C[dk ? 'D' : 'L'], g = blanketfort_lay(W, H), S = g.S, ph = g.ph, f = g.f, F = blanketfort_F, K = blanketfort_K, G = blanketfort_G, P = blanketfort_p, vp = g.vp, i, j, k;
  var far = Lay(0), mid = Lay(0), near = Lay(0), R = [], M = [], N = [], c = g.chair, r2 = g.small;
  var X = function (v) { return ph ? W * v / 390 : W / 2 + (v - 640) * S; }, Y = function (v) { return H * v / 800; };
  // a point on the ray from the vanishing point through (x, y), where it reaches xx
  function ray(x, y, xx) { return [xx, vp[1] + (y - vp[1]) * (xx - vp[0]) / (x - vp[0])]; }
  var rope = blanketfort_rope(g), LS = blanketfort_slope(g, -1), RS = blanketfort_slope(g, 1), BL = [g.A[0] - 56 * c.sx, g.fl], BR = [g.B[0] + 26 * f, g.fl], bB = RS(1, 0);

  // ---------- the room outside the fort ----------
  var dx0 = X(ph ? 80 : 300), dx1 = X(ph ? 330 : 990), wl = Y(ph ? 520 : 560), w0 = X(ph ? 166 : 604), w1 = X(ph ? 268 : 812), wt = Y(ph ? 262 : 292), wb = Y(ph ? 466 : 518), ww = w1 - w0, wh = wb - wt, fr = 9 * f + 2 * S;
  R.push(F(rect(dx0, Y(120), dx1 - dx0, H * 0.7), C.wall), F(rect(dx0, wl - 26 * f, dx1 - dx0, 26 * f), C.skirt), F(rect(dx0, wl, dx1 - dx0, g.fl - wl + 30 * S), C.floor));
  R.push(F(P([[dx0, wl], [dx1, wl], [dx1, wl + 5 * f], [dx0, wl + 4 * f]]), C.floorD));
  R.push(F(P(rope.map(function (p, n) { return [p[0] + 12 * S, p[1] + (44 + 7 * Math.sin(n * 1.3 + 1)) * S]; }).concat([[dx1 + 20 * S, rope[16][1]], [dx0, rope[0][1]]])), C.shade, C.so * 0.8));
  // the window, and the garden in it
  R.push(F(rect(w0 - fr, wt - fr, ww + fr * 2, wh + fr * 2), C.frame), F(rect(w0, wt, ww, wh), C.skyA), F(rect(w0, wt + wh * 0.56, ww, wh * 0.44), C.skyB));
  var hx = function (u) { return w0 + ww * u; }, hy = function (v) { return wt + wh * v; }, ly = function (v) { return hy(1 - (1 - v) * 0.7); };
  if (dk) { var st = ''; for (i = 0; i < 26; i++) { var su = 0.03 + hash(i + 60) * 0.94, sv = 0.26 + hash(i + 91) * 0.42; if (Math.pow((su - 0.625) * ww, 2) + Math.pow((sv - 0.61) * wh, 2) > Math.pow(26 * f, 2)) st += circ(hx(su), hy(sv), (0.6 + hash(i + 7) * 0.8) * (ph ? 0.8 : 1)); } R.push(F(st, C.cream, 0.85), F(blanketfort_e(hx(0.625), hy(0.61), 12 * f + 2 * S), C.moon)); }
  else R.push(F('M' + PT(hx(0.5), hy(0.58)) + 'C' + PT(hx(0.55), hy(0.52)) + ' ' + PT(hx(0.62), hy(0.55)) + ' ' + PT(hx(0.65), hy(0.49)) + 'C' + PT(hx(0.7), hy(0.41)) + ' ' + PT(hx(0.8), hy(0.44)) + ' ' + PT(hx(0.82), hy(0.51)) + 'C' + PT(hx(0.9), hy(0.48)) + ' ' + PT(hx(0.96), hy(0.53)) + ' ' + PT(hx(0.99), hy(0.59)) + 'C' + PT(hx(0.85), hy(0.61)) + ' ' + PT(hx(0.7), hy(0.6)) + ' ' + PT(hx(0.5), hy(0.58)) + 'Z', C.cloud));
  var land = dk ? [C.wall, C.blueDD, '#0F1A2C'] : [C.greenL, C.green, C.greenD];
  R.push(F('M' + PT(w0, ly(0.7)) + 'C' + PT(hx(0.3), ly(0.58)) + ' ' + PT(hx(0.55), ly(0.76)) + ' ' + PT(w1, ly(0.62)) + 'L' + PT(w1, wb) + 'L' + PT(w0, wb) + 'Z', land[0]));
  // the neighbours' shed and the big pear tree
  R.push(F(P([[hx(0.73), ly(0.84)], [hx(0.73), ly(0.68)], [hx(0.83), ly(0.59)], [hx(0.95), ly(0.68)], [hx(0.95), ly(0.84)]]), dk ? '#0F1A2C' : C.redD), F(P([[hx(0.7), ly(0.69)], [hx(0.83), ly(0.56)], [hx(0.98), ly(0.69)], [hx(0.95), ly(0.7)], [hx(0.83), ly(0.61)], [hx(0.73), ly(0.7)]]), dk ? C.blueD : C.ink), F(rect(hx(0.79), ly(0.71), ww * 0.07, wh * 0.06), dk ? C.bulb : C.cream));
  R.push(F('M' + PT(hx(0.2), ly(0.95)) + 'L' + PT(hx(0.215), ly(0.66)) + 'L' + PT(hx(0.26), ly(0.66)) + 'L' + PT(hx(0.27), ly(0.95)) + 'Z', dk ? '#0B1424' : C.kraftD), F('M' + PT(hx(0.08), ly(0.62)) + 'C' + PT(hx(0.02), ly(0.52)) + ' ' + PT(hx(0.07), ly(0.44)) + ' ' + PT(hx(0.12), ly(0.43)) + 'C' + PT(hx(0.12), ly(0.32)) + ' ' + PT(hx(0.23), ly(0.27)) + ' ' + PT(hx(0.28), ly(0.34)) + 'L' + PT(hx(0.31), ly(0.31)) + 'C' + PT(hx(0.38), ly(0.35)) + ' ' + PT(hx(0.42), ly(0.45)) + ' ' + PT(hx(0.39), ly(0.51)) + 'C' + PT(hx(0.46), ly(0.58)) + ' ' + PT(hx(0.41), ly(0.69)) + ' ' + PT(hx(0.31), ly(0.68)) + 'L' + PT(hx(0.27), ly(0.71)) + 'C' + PT(hx(0.2), ly(0.68)) + ' ' + PT(hx(0.12), ly(0.7)) + ' ' + PT(hx(0.08), ly(0.62)) + 'Z', land[1]),
    F('M' + PT(hx(0.08), ly(0.62)) + 'C' + PT(hx(0.13), ly(0.6)) + ' ' + PT(hx(0.16), ly(0.63)) + ' ' + PT(hx(0.2), ly(0.6)) + 'C' + PT(hx(0.26), ly(0.63)) + ' ' + PT(hx(0.35), ly(0.6)) + ' ' + PT(hx(0.42), ly(0.62)) + 'C' + PT(hx(0.4), ly(0.68)) + ' ' + PT(hx(0.36), ly(0.69)) + ' ' + PT(hx(0.31), ly(0.68)) + 'L' + PT(hx(0.27), ly(0.71)) + 'C' + PT(hx(0.2), ly(0.68)) + ' ' + PT(hx(0.12), ly(0.7)) + ' ' + PT(hx(0.08), ly(0.62)) + 'Z', land[2]));
  R.push(F('M' + PT(w0, ly(0.88)) + 'C' + PT(hx(0.3), ly(0.82)) + ' ' + PT(hx(0.6), ly(0.93)) + ' ' + PT(w1, ly(0.85)) + 'L' + PT(w1, wb) + 'L' + PT(w0, wb) + 'Z', land[2]));
  R.push(F(rect(hx(0.49), wt, fr * 0.7, wh) + rect(w0, hy(0.47), ww, fr * 0.6), C.frame), F(rect(hx(0.49), wt, fr * 0.22, wh) + rect(w0, hy(0.47) + fr * 0.42, ww, fr * 0.18), C.frameD), F(P([[w0 - fr * 1.9, wb + fr * 0.3], [w1 + fr * 1.8, wb + fr * 0.2], [w1 + fr * 1.8, wb + fr * 1.5], [w0 - fr * 1.9, wb + fr * 1.6]]), C.frame), F(P([[w0 - fr * 1.9, wb + fr * 1.6], [w1 + fr * 1.8, wb + fr * 1.5], [w1 + fr * 1.5, wb + fr * 2.1], [w0 - fr * 1.6, wb + fr * 2.2]]), C.wallD));
  // the light it throws on the floor, out here and in through the doorway
  if (!ph) R.push(F(P([[X(848), Y(396)], [X(902), Y(400)], [X(898), Y(470)], [X(845), Y(466)]]), C.kraftD), F(P([[X(854), Y(403)], [X(895), Y(406)], [X(892), Y(463)], [X(851), Y(460)]]), C.blueL), F('M' + PT(X(856), Y(459)) + 'L' + PT(X(870), Y(432)) + 'L' + PT(X(880), Y(446)) + 'L' + PT(X(885), Y(440)) + 'L' + PT(X(891), Y(462)) + 'Z', C.greenD));

  // ---------- the fort's floor ----------
  var fl = g.fl, L0 = ray(BL[0], BL[1], -45), R0 = ray(BR[0], BR[1], W + 45);
  M.push(F(P([[-45, H + 45], L0, BL, BR, R0, [W + 45, H + 45]]), C.inF));
  var bd = '', jn = ''; for (i = -9; i <= 9; i++) { var bx = vp[0] + i * (ph ? 30 : 62) * S + 8 * S; if (bx > BL[0] - 260 * S && bx < BR[0] + 260 * S) { var y0 = fl; if (bx < BL[0]) y0 = ray(BL[0], BL[1], bx)[1]; if (bx > BR[0]) y0 = ray(BR[0], BR[1], bx)[1]; var t1 = (H + 40 - vp[1]) / (fl - vp[1]), t0 = 1; while (t0 < 2) { var qx = vp[0] + (bx - vp[0]) * t0, qy = vp[1] + (fl - vp[1]) * t0, wy = qx < BL[0] ? ray(BL[0], BL[1], qx)[1] : qx > BR[0] ? ray(BR[0], BR[1], qx)[1] : fl; if (qy >= wy - 1) break; t0 += 0.03; }
    bd += seg(vp[0] + (bx - vp[0]) * t0, vp[1] + (fl - vp[1]) * t0, vp[0] + (bx - vp[0]) * t1, H + 40); if (hash(i + 30) > 0.3) { var tj = 1.15 + hash(i + 12) * 0.7, nx = bx + (ph ? 30 : 62) * S; jn += seg(vp[0] + (bx - vp[0]) * tj, vp[1] + (fl - vp[1]) * tj, vp[0] + (nx - vp[0]) * tj, vp[1] + (fl - vp[1]) * tj); } } }
  M.push(K(bd, C.inFd, 2 * S), K(jn, C.inFd, 1.8 * S));
  // daylight (or the moon) through the doorway, in the shape of the window
  var lp = function (u, v) { return [lerp(lerp(X(ph ? 172 : 610), X(ph ? 268 : 812), u), lerp(X(ph ? 60 : 420), X(ph ? 196 : 700), u), v), lerp(wl + 4 * S, Y(ph ? 640 : 716), v)]; };
  [[0, 0.47], [0.52, 1]].forEach(function (a) { [[0, 0.44], [0.5, 1]].forEach(function (b) { M.push(F(P([lp(a[0], b[0]), lp(a[1], b[0]), lp(a[1], b[1]), lp(a[0], b[1])]), C.floorL, dk ? 0.34 : 0.72)); }); });

  // ---------- the rug: somebody's braided one, a bit egg-shaped ----------
  var rg = ph ? [X(206), Y(716), 186 * S, 64 * S] : [X(660), Y(738), 392 * S, 80 * S];
  function oval(q, s) { var a = [], n; for (n = 0; n < 16; n++) { var t = n / 16 * Math.PI * 2; a.push([rg[0] + Math.cos(t) * rg[2] * q * (1 + (hash(s + n) - 0.5) * 0.035) + (Math.cos(t) > 0 ? 6 * S : 0), rg[1] + Math.sin(t) * rg[3] * q * (1 + (hash(s + n + 20) - 0.5) * 0.05)]); } return blanketfort_sm(a); }
  M.push(G(0, 6 * S, 1, [F(oval(1.015, 3), C.shade, C.so)]), F(oval(1, 3), C.redD), F(oval(0.93, 5), C.cream), F(oval(0.86, 9), C.red), F(oval(0.64, 14), C.creamD), F(oval(0.59, 11), C.blueD), F(oval(0.33, 17), C.red));
  var bt = ''; for (i = 0; i < 96; i++) { var ta = (i + hash(i) * 0.3) / 96 * Math.PI * 2, q1 = 0.69 + 0.1 * (i % 2); if (hash(i + 50) > 0.8) continue; bt += seg(rg[0] + Math.cos(ta) * rg[2] * q1, rg[1] + Math.sin(ta) * rg[3] * q1, rg[0] + Math.cos(ta + 0.035) * rg[2] * (q1 + 0.05), rg[1] + Math.sin(ta + 0.035) * rg[3] * (q1 + 0.05)); } M.push(K(bt, C.redD, 2 * S));

  // ---------- the cloth behind the chairs ----------
  M.push(F(P([[-45, L0[1] + 1], [-45, Y(230)], [g.A[0] - 60 * c.sx, Y(ph ? 250 : 262)], [rope[1][0] + 6 * S, rope[1][1]], [rope[1][0] + (ph ? 4 : 10) * S, fl + 2 * S], BL]), C.blueD));
  M.push(F(P([[g.A[0] - 30 * c.sx, g.A[1] + 6 * S], [g.A[0] - 14 * c.sx, g.A[1] + 6 * S], [g.A[0] - 6 * c.sx, fl], [g.A[0] - 34 * c.sx, fl]]) + P([[g.A[0] + 24 * c.sx, g.A[1]], [g.A[0] + 36 * c.sx, g.A[1]], [g.A[0] + 38 * c.sx, fl], [g.A[0] + 16 * c.sx, fl]]) + P([[g.A[0] - 82 * c.sx, g.A[1]], [g.A[0] - 70 * c.sx, g.A[1]], [g.A[0] - 80 * c.sx, fl + 40 * S], [g.A[0] - 112 * c.sx, fl + 40 * S]]), C.blueDD));
  // the inside-out quilt's long side, down to the floor on the right
  var wr = [], q, WR = function (v, d) { var a = RS(1, d), s = (a[0] - vp[0]) / (bB[0] - vp[0]), b = [vp[0] + (BR[0] - vp[0]) * s, vp[1] + (BR[1] - vp[1]) * s]; return blanketfort_mid(a, b, v); };
  for (i = 0; i <= 8; i++) wr.push(WR(0, i * 0.18)); for (i = 8; i >= 0; i--) wr.push(WR(1.012, i * 0.18)); wr.push([r2.x - 36 * r2.sx, r2.y - 8 * S], [r2.x - 34 * r2.sx, g.B[1] + 20 * S]);
  M.push(F(P(wr), C.backD));
  [[0.05, 0.05, 0.1, 0.2], [0.24, 0.05, 0.3, 0.14], [0.45, 0.06, 0.5, 0.16]].forEach(function (a) { M.push(F(P([WR(0.03, a[0]), WR(0.03, a[0] + a[1] * 0.4), WR(0.99, a[2] + a[3] * 0.5), WR(0.99, a[2])]), C.shade, dk ? 0.3 : 0.12)); });

  // ---------- the roof over the doorway: the yellow wool blanket, hung on the skipping rope ----------
  var hem = rope.map(function (p, n) { return [p[0], p[1] + (18 + 9 * Math.sin(n * 1.3 + 1) + (n > 11 ? 9 : 0)) * S * (ph ? 0.75 : 1)]; }), toP = function (t, a) { return (a || rope).map(function (p) { return blanketfort_mid(p, g.P, t); }); };
  M.push(F(P([g.P, [c.x - 6 * c.sx, c.y - 322 * c.sy], [c.x + 30 * c.sx, c.y - 306 * c.sy]].concat(hem, [[r2.x + 6 * r2.sx, g.B[1] + 2 * S], [bB[0], bB[1]]])), C.must));
  var fold = function (a, b, t, col, o) { var p0 = blanketfort_mid(rope[a], g.P, 0), p1 = blanketfort_mid(rope[b], g.P, 0), z = [g.P[0] + (p0[0] > g.P[0] ? 14 : -14) * f, g.P[1] + 26 * f]; M.push(F(P([z, [hem[a][0], hem[a][1]], [hem[b][0], hem[b][1]], blanketfort_mid(p1, z, t)]), col, o)); };
  fold(2, 4, 0.45, C.mustD); fold(6, 7, 0.6, C.mustD); fold(9, 11, 0.38, C.mustD); fold(13, 14, 0.5, C.mustD);
  if (!dk) { fold(4, 6, 0.3, C.mustL, 0.7); fold(11, 13, 0.4, C.mustL, 0.7); } else fold(7, 9, 0.35, C.mustL, 0.4);
  // its one wide stripe, woven a little off, and the satin edge that's coming away at one end
  var rA = rope[0], rB = rope[2], rY = rope[14], rZ = rope[16], wide = function (t) { return toP(t, [[rA[0] - (rB[0] - rA[0]) * 0.9, rA[1] - (rB[1] - rA[1]) * 0.9]].concat(rope, [[rZ[0] + (rZ[0] - rY[0]) * 1.6, rZ[1] + (rZ[1] - rY[1]) * 0.8]])); }, s0 = wide(0.13), s1 = wide(0.27); M.push(F(P(s0.concat(s1.slice().reverse())), C.blueD, 0.92), F(P(wide(0.30).concat(wide(0.325).slice().reverse())), C.cream, 0.9));
  M.push(F(P(rope.map(function (p, n) { return blanketfort_mid(p, hem[n], 0.42); }).concat(hem.slice().reverse())), C.mustL), K(blanketfort_o(rope.map(function (p, n) { return blanketfort_mid(p, hem[n], 0.55); })), C.mustD, 1.4 * S, n1(6 * S) + ' ' + n1(5 * S)));
  M.push(K(blanketfort_hatch(rope[1][0], rope[1][1] - 6 * S, rope[6][0], rope[6][1] - 8 * S, 9, 26 * f, -96, 4) + blanketfort_hatch(rope[9][0], rope[9][1] - 6 * S, rope[13][0], rope[13][1] - 6 * S, 7, 22 * f, -100, 31), C.pencil, 1.6 * S, null, C.po));

  // ---------- the patchwork quilt, on the left: strips of odd widths, sewn by somebody learning ----------
  var plan = ph ? ['RcBM', 'DLrC', 'MKRD', 'rBCL', 'CDmR', 'LRcB', 'BMLK'] : ['RcBML', 'DLrCb', 'MKRDc', 'rBCLM', 'CDmRK', 'LRcBD', 'BmLKr', 'RsDcM'], nv = plan.length, inks = {R: C.red, r: C.redD, C: C.cream, c: C.cream, B: C.blue, b: C.blue, D: C.blueD, M: C.must, m: C.must, L: C.redL, K: C.cream, s: C.cream}, vs = [0], seamD = '', off = [];
  M.push(F(P([LS(0, 0), LS(0.25, 0), LS(0.5, 0), LS(0.75, 0), LS(1, 0), LS(1, 0.25), LS(1, 0.5), LS(1, 0.75), LS(1, 1), LS(0, 1)]), C.redD));
  for (j = 1; j < nv; j++) vs.push(vs[j - 1] + (0.95 / nv) * (0.86 + hash(j + 2) * 0.34)); vs.push(1);
  plan.forEach(function (row, j) { var n = row.length, us = [0], u; for (i = 1; i < n; i++) us.push(i / n + (hash(j * 9 + i) - 0.5) * 0.11); us.push(1);
    row.split('').forEach(function (ch, i) { var at = function (a, b) { return LS(us[i] + (us[i + 1] - us[i]) * a + (b - 0.5) * (hash(j * 5 + i) - 0.5) * 0.02, vs[j] + (vs[j + 1] - vs[j]) * b); }, box = [at(0, 0), at(0.33, 0), at(0.67, 0), at(1, 0), at(1, 1), at(0.67, 1), at(0.33, 1), at(0, 1)];
      if (box.every(function (p) { return p[1] < -40; }) || box.every(function (p) { return p[0] < -40; })) return;
      M.push(F(P(box), inks[ch])); var d = '', q, s2, mis = function (a, b) { var p = at(a, b); return [p[0] + 1.6 * S, p[1] + 1.2 * S]; }, qd = function (a0, b0, a1, b1) { return P([mis(a0, b0), mis(a1, b0), mis(a1, b1), mis(a0, b1)]); };
      if (ch === 'c') { for (q = 0; q < 4; q++) d += qd(0.06 + q * 0.25, 0, 0.17 + q * 0.25 + (q === 2 ? 0.04 : 0), 1); M.push(F(d, C.redL)); }
      if (ch === 'K') { for (q = 0; q < 6; q++) d += qd(0, 0.05 + q * 0.16, 1, 0.1 + q * 0.16); M.push(F(d, C.blue)); }
      if (ch === 'r') { [[0.2, 0.22], [0.55, 0.16], [0.86, 0.27], [0.36, 0.53], [0.72, 0.58], [0.16, 0.8], [0.52, 0.88], [0.88, 0.84]].forEach(function (e) { var a = []; for (q = 0; q < 8; q++) a.push(mis(e[0] + Math.cos(q * 0.785) * 0.07, e[1] + Math.sin(q * 0.785) * 0.075)); d += blanketfort_sm(a); }); M.push(F(d, C.cream)); }
      // (little sprigs: a stalk and its leaves; cream on navy, blue on cream)
      if ((ch === 'D' || ch === 's') && Math.abs(blanketfort_mid(box[0], box[4], 1)[1] - box[0][1]) + Math.abs(box[4][0] - box[0][0]) > 74 * S) { var lf2 = function (x, y, an, l) { var c1 = Math.cos(an), s1 = Math.sin(an), w = l * 0.27; return blanketfort_sm([mis(x, y), mis(x + c1 * l * 0.5 - s1 * w, y + s1 * l * 0.5 + c1 * w), mis(x + c1 * l, y + s1 * l), mis(x + c1 * l * 0.5 + s1 * w, y + s1 * l * 0.5 - c1 * w)]); };
        [[0.24, 0.3, 1], [0.72, 0.24, -0.6], [0.5, 0.62, 0.4], [0.17, 0.82, -1], [0.83, 0.8, 0.9]].forEach(function (e, z) { var tl = e[2] * 0.5, sx = Math.sin(tl), sy = -Math.cos(tl), a0 = Math.atan2(sy, sx); d += P([mis(e[0] - sx * 0.08 - 0.008, e[1] - sy * 0.08), mis(e[0] - sx * 0.08 + 0.008, e[1] - sy * 0.08), mis(e[0] + sx * 0.05, e[1] + sy * 0.05)]) + lf2(e[0] + sx * 0.03, e[1] + sy * 0.03, a0, 0.1) + lf2(e[0], e[1], a0 + 0.95, 0.085) + (z === 3 ? '' : lf2(e[0] - sx * 0.03, e[1] - sy * 0.03, a0 - 0.95, 0.085)); }); M.push(F(d, ch === 'D' ? C.cream : C.blueL)); }
      if (ch === 'b') { for (q = 0; q < 3; q++) for (s2 = 0; s2 < 3; s2++) if ((q + s2) % 2 === 0) d += qd(q / 3, s2 / 3, (q + 1) / 3, (s2 + 1) / 3); M.push(F(d, C.blueL)); }
      if (ch === 'm') { [[0.25, 0.25], [0.7, 0.3], [0.45, 0.62], [0.82, 0.75], [0.14, 0.82]].forEach(function (e) { d += qd(e[0] - 0.09, e[1] - 0.025, e[0] + 0.09, e[1] + 0.025) + qd(e[0] - 0.025, e[1] - 0.08, e[0] + 0.025, e[1] + 0.08); }); M.push(F(d, C.redD)); }
      seamD += blanketfort_o([at(0.07, 0.94), at(0.07, 0.07), at(0.5, 0.06), at(0.93, 0.07), at(0.93, 0.94)]); }); });
  M.push(K(seamD, dk ? '#D6A878' : '#FFF9EC', 1.3 * S, n1(4.5 * S) + ' ' + n1(4 * S), dk ? 0.3 : 0.6));
  // how it hangs: pulled into folds from the broom, and the part over our heads in shadow
  var lf = function (u0, v0, u1, v1, wd, col, o) { M.push(F(P([LS(u0, v0), LS((u0 + u1) / 2, (v0 + v1) / 2 - wd * 0.8), LS(u1, v1 - wd), LS(u1, v1 + wd * 0.6), LS((u0 + u1) / 2, (v0 + v1) / 2 + wd * 0.3)]), col, o)); };
  lf(0.02, 0.02, 1, 0.13, 0.05, C.shade, dk ? 0.34 : 0.2); lf(0.05, 0.06, 1, 0.42, 0.06, C.shade, dk ? 0.34 : 0.18); lf(0.3, 0.1, 1, 0.3, 0.035, dk ? C.mustL : '#FFF9EC', dk ? 0.16 : 0.3);
  var sh = []; for (i = 0; i <= 10; i++) sh.push(LS(i / 10, 0.52 + 0.1 * Math.sin(i * 0.9 + 0.6) + (i % 3 === 1 ? 0.03 : 0))); M.push(F(P(sh.concat([LS(1, 1), LS(0, 1)])), C.shade, dk ? 0.42 : 0.2));
  // its edge along the doorway side
  var eb = []; for (i = 0; i <= 8; i++) eb.push(LS(i / 8, 0)); M.push(F(P(eb.map(function (p) { return [p[0], p[1] - 1]; }).concat(eb.slice().reverse().map(function (p, n) { return [p[0] - 5 * S, p[1] + (8 + (n % 2)) * S * (ph ? 0.7 : 1)]; }))), C.redD));

  // ---------- the other quilt, on the right: inside out, its label showing ----------
  var ro = []; for (i = 0; i <= 8; i++) ro.push(RS(i / 8, 0)); for (i = 1; i <= 6; i++) ro.push(RS(1, i * 0.24)); ro.push(RS(0, 1.44)); M.push(F(P(ro), C.back));
  // the patches on its good side, just showing through, and the stitching round them
  var QU = [0, 0.2, 0.41, 0.61, 0.81, 1], QV = [0, 0.1, 0.22, 0.34, 0.47, 0.6, 0.75, 0.92, 1.1];
  if (dk && !ANIM) M.push(blanketfort_glow(C, g)[0]); var gh = [];
  [[0, 1, 0], [1, 3, 1], [2, 0, 2], [2, 2, 0], [3, 1, 1], [4, 3, 0], [3, 4, 2], [1, 5, 0], [4, 5, 1], [2, 6, 1], [0, 4, 2], [3, 7, 0]].forEach(function (a) { var u0 = QU[a[0]] + 0.008, u1 = QU[a[0] + 1] + 0.006, v0 = QV[a[1]] + 0.004, v1 = QV[a[1] + 1] + 0.003; gh.push(F(P([RS(u0, v0), RS((u0 + u1) / 2, v0), RS(u1, v0), RS(u1, v1), RS((u0 + u1) / 2, v1), RS(u0, v1)]), [C.red, C.blue, C.must][a[2]], dk ? 0.13 : 0.12)); });
  var ql = ''; QU.slice(1, 5).forEach(function (u) { var a = []; for (i = 0; i <= 6; i++) a.push(RS(u + (hash(i + u * 50) - 0.5) * 0.008, i * 0.24)); ql += blanketfort_o(a); }); QV.slice(1).forEach(function (v) { var a = []; for (i = 0; i <= 8; i++) a.push(RS(i / 8, v + (hash(i + v * 70) - 0.5) * 0.008)); ql += blanketfort_o(a); });
  gh.push(K(ql, dk ? '#8A7664' : '#B9977C', 1.7 * S, n1(7 * S) + ' ' + n1(5 * S), 0.85)); gh.forEach(function (p) { M.push(p); });
  var rf = function (u0, v0, u1, v1, wd, col, o) { M.push(F(P([RS(u0, v0), RS((u0 + u1) / 2, (v0 + v1) / 2 - wd * 0.8), RS(u1, v1 - wd), RS(u1, v1 + wd * 0.6), RS((u0 + u1) / 2, (v0 + v1) / 2 + wd * 0.3)]), col, o)); };
  rf(0.02, 0.03, 0.98, 0.1, 0.045, C.shade, dk ? 0.32 : 0.13); rf(0.06, 0.1, 0.6, 0.62, 0.05, C.shade, dk ? 0.28 : 0.1);
  // its red binding along the doorway, and the label
  var rb = []; for (i = 0; i <= 10; i++) rb.push(RS(i / 10, 0)); M.push(F(P(rb.concat(rb.slice().reverse().map(function (p, n) { return [p[0] - (n > 6 ? 4 : 5) * S, p[1] + (11 - (n % 3)) * S * (ph ? 0.7 : 1)]; }))), C.red), K(blanketfort_o(rb.map(function (p) { return [p[0] - 2 * S, p[1] + 5 * S]; })), C.redL, 1.4 * S, n1(5 * S) + ' ' + n1(5 * S)));
  var lb = RS(ph ? 0.55 : 0.33, ph ? 0.06 : 0.062); M.push(G(lb[0], lb[1], ph ? 0.72 * S : 1.25 * S, [F('M-23 -13L25 -15L26 18L-22 20Z', C.shade, C.so), F('M-25 -16L23 -18L24 15L-24 17Z', dk ? '#D9C09A' : '#FFFDF6'), K('M-18 -9L12 -10M-18 -3L4 -4', C.redD, 2.4), K('M-17 5l2.500 7l7 .2l2.500 -7M0 5l8 .4l-.6 7l-8 -.6ZM14 4.500l6 7M20 4.300l-6 7.400M-17.500 4.600q5 2.400 12 .4', C.ink, 1.5), K('M-26 -13l4 0M-26 -6l4 0M-25 1l3 0M-25 8l3 0M-25 14l3 0M21 -15l4 0M21 -8l4 0M22 -1l4 0M22 6l4 0M22 12l4 0', C.red, 1.6)], ph ? 38 : 28));
  if (!ph) M.push(K('M' + PT(RS(0.61, 0.13)[0], RS(0.61, 0.13)[1]) + 'q-8 10 -3 22q4 8 -3 15M' + PT(RS(0.41, 0.3)[0], RS(0.41, 0.3)[1]) + 'q9 6 6 18', C.red, 1.5 * S));
  M.push(K(blanketfort_hatch(RS(0.1, 0.03)[0], RS(0.1, 0.03)[1] - 2 * S, RS(0.28, 0.03)[0], RS(0.28, 0.03)[1] - 6 * S, 6, 24 * f, -56, 60), C.pencil, 1.5 * S, null, C.po * 0.7));

  // ---------- the striped sheet, tied back to the chair with a dressing gown cord ----------
  var tieX = c.x + (ph ? 66 : 64) * c.sx, tieY = Y(ph ? 416 : 448), n9 = 9, ed = [], T0 = rope[0], T1 = rope[ph ? 6 : 4];
  for (i = 0; i <= n9; i++) { var p9 = i / n9, a9 = [], tx = lerp(T0[0] - 2 * S, T1[0], p9), kx = tieX + (p9 - 0.5) * (ph ? 15 : 26) * S, bx9 = lerp(T0[0] - 6 * S, T0[0] + (ph ? 34 : 70) * S, p9) + (i % 2) * 3 * S, ty = rope[0][1] + (rope[ph ? 6 : 4][1] - rope[0][1]) * p9 + 4 * S;
    for (k = 0; k <= 6; k++) { var tq = k / 6; a9.push([kx + (tx - kx) * Math.pow(1 - Math.pow(tq, 2.1), 0.85), ty + (tieY - ty) * tq]); } for (k = 1; k <= 4; k++) { var tz = k / 4; a9.push([kx + (bx9 - kx) * (1 - Math.pow(1 - tz, 1.8)), tieY + (fl + 5 * S + (i % 2) * 3 * S - tieY) * tz]); } ed.push(a9); }
  M.push(F(blanketfort_sm(ed[0].concat(ed[n9].slice().reverse()).map(function (p) { return [p[0] + 9 * S, p[1] + 3 * S]; })), C.shade, C.so)); var sc = '', sb = '', sd = '';
  for (i = 0; i < n9; i++) { var band = blanketfort_o(ed[i]) + 'L' + ed[i + 1].slice().reverse().map(function (p) { return PT(p[0], p[1]); }).join('L') + 'Z'; if (i % 2) sb += band; else sc += band; if (i === 3 || i === 6) sd += band; }
  M.push(F(P(ed[0].concat(ed[n9].slice().reverse())), C.cream), F(sb, C.blue), F(sd, C.shade, dk ? 0.4 : 0.22));
  M.push(G(tieX, tieY, ph ? 0.56 * S : S, [F('M-22 -9C-8 -4 10 -4 24 -11L25 3C10 9 -8 9 -23 5Z', C.red), F('M-23 5C-8 9 10 9 25 3L25 -2C10 3 -8 4 -22 0Z', C.redD), K('M4 2C10 20 2 34 8 52M0 3C-6 16 -2 26 -8 38', C.red, 4.4), F('M3 50L13 52L15 72L10 68L6 73L2 68ZM-12 36L-4 38L-5 56L-10 52L-14 55Z', C.redD)]));

  // ---------- what holds it all up ----------
  M.push(K(blanketfort_o(rope), dk ? '#5B4A3A' : '#8A5A3C', 3.4 * S), F(blanketfort_e(c.x, c.y + 2 * S, 74 * c.sx, 6 * S), C.shade, C.so), {t: [c.x, c.y, c.sx, c.sy, 0], k: blanketfort_chair(C)});
  // the rope's two wooden handles: one end round the chair, the other round the books
  M.push(G(T0[0] - 2 * S, T0[1] - 2 * S, c.sx, [K('M-14 2C-8 -4 4 -4 10 2M-14 8C-8 3 4 3 10 8', dk ? '#5B4A3A' : '#8A5A3C', 3.6), K('M-8 6C-12 22 -8 32 -10 44', dk ? '#5B4A3A' : '#8A5A3C', 3.2), F('M-15 42L-5 42L-3 74C-6 79 -14 79 -17 74Z', C.red), F('M-15 42L-11 42L-12 78C-15 77 -17 76 -17 74Z', C.redD)]));
  M.push(F(blanketfort_e(r2.x, r2.y + 2 * S, 70 * r2.sx, 6 * S), C.shade, C.so), {t: [r2.x, r2.y, r2.sx, r2.sy, 0], k: blanketfort_small(C)});
  // the quilt's corner on top of the books, with a tin on it so it stays
  M.push(G(g.B[0] + 2 * S, g.B[1], r2.sx, [F('M-46 6C-30 -5 20 -7 44 0C46 10 44 22 40 34C34 24 30 18 22 19C12 20 8 30 0 25C-8 18 -14 14 -24 18C-32 20 -38 30 -44 22Z', C.back), F('M-46 6C-44 14 -44 18 -44 22C-38 30 -32 20 -24 18C-14 14 -8 18 0 25C8 30 12 20 22 19C30 18 34 24 40 34L41 26C35 15 30 9 22 11C12 13 8 22 0 16C-8 10 -14 6 -24 9C-34 12 -38 18 -46 6Z', C.backD), F('M-19 -30C-8 -26 8 -26 20 -30L19 -2C8 2 -8 2 -18 -2Z', C.blue), F('M-19 -30C-16 -29 -12 -28 -9 -27L-9 1C-13 0 -16 -1 -18 -2Z', C.blueD), F('M-19 -30C-12 -35 14 -35 20 -30C12 -26 -10 -26 -19 -30Z', C.creamD), F('M-9 -21L14 -22L13 -9L-9 -8Z', C.cream), F('M-3 -18L7 -18.500L5 -11L-1 -11Z', C.red)]));
  if (g.chair2) M.push({t: [g.chair2.x, ray(BR[0], BR[1], g.chair2.x)[1] + 4 * S, g.chair2.s, (ray(BR[0], BR[1], g.chair2.x)[1] - RS(1, 0)[1] - (ray(bB[0], bB[1], g.chair2.x)[1] - bB[1])) / 340, 0], k: blanketfort_chair(C)});
  // the broom in its boot: the pole of the tent
  var bh = Math.sqrt(Math.pow(g.boot[0] - g.P[0], 2) + Math.pow(g.boot[1] - 34 * f - g.P[1], 2)), ba = Math.atan2(g.P[0] - g.boot[0], g.boot[1] - 34 * f - g.P[1]) * 180 / Math.PI, bs = ph ? 0.72 * S : S;
  M.push(F(blanketfort_e(g.boot[0] + 14 * f, g.boot[1] + 3 * f, 66 * f, 8 * f), C.shade, C.so), G(g.boot[0], g.boot[1], f, [F('M-25 -84C-14 -89 12 -89 23 -83L21 -76L-23 -77Z', C.ink)]), G(g.boot[0], g.boot[1] - 34 * f, bs, blanketfort_broom(C, bh / bs), ba), G(g.boot[0], g.boot[1], f, blanketfort_boot(C)));
  // the pegs, no two the same
  var pegs = blanketfort_pegs(g); pegs.forEach(function (p, i) { if (ANIM && i === 2) return; M.push(G(p.x, p.y, ph ? 0.66 * S : 1.06 * S, blanketfort_peg(C, p.k), p.a)); });
  [[LS(0.36, 0), 24, 0], [LS(0.7, 0), 34, 1], [RS(0.24, 0), -26, 0], [RS(0.66, 0), -20, 2]].forEach(function (p) { M.push(G(p[0][0], p[0][1] + 2 * S, ph ? 0.62 * S : S, blanketfort_peg(C, p[2]), p[1])); });

  // ---------- the fairy lights, the paper stars and the torch's light (the engine draws them when it runs) ----------
  if (dk) g.cords.forEach(function (q, n) { if (n === (ph ? 2 : 3)) return; var cd = blanketfort_cord(q[0], q[1], q[2] * S, 8); M.push(F(blanketfort_sm(cd.map(function (p, z) { return [p[0], p[1] - (6 + 5 * hash(z + n * 9)) * S]; }).concat(cd.slice().reverse().map(function (p, z) { return [p[0] + 5 * S, p[1] + (38 + 16 * hash(z + n * 5 + 3)) * S * (ph ? 0.65 : 1)]; }))), C.bulb, 0.17)); });
  if (!ANIM) { blanketfort_hang(C, g, dk).forEach(function (p) { M.push(p); }); if (dk) M.push(blanketfort_glow(C, g)[1]); }

  // ---------- in front ----------
  N.push(G(g.sofa[0], g.sofa[1], g.sofa[2], blanketfort_sofa(C, ph)));
  if (!ANIM) N.push(G(g.cat[0], g.cat[1], g.cat[2], blanketfort_cat(C, 0, 0, 0)));
  var px = g.pile[0], py = g.pile[1]; N.push(F(blanketfort_e(px + 6 * f, py + 2 * f, 128 * f, 12 * f), C.shade, C.so), G(px, py, f, blanketfort_cush(214, 78, C.red, C.redD), -1.5), G(px - 6 * f, py - 40 * f, f, [K('M-34 -33C-8 -36 20 -34 40 -30', C.redL, 2, '5 5')]));
  N.push(G(px - 22 * f, py - 66 * f, f, blanketfort_cush(168, 66, C.cream, C.creamD).concat([F('M-62 -57L-50 -59L-56 -6L-68 -5ZM-30 -62L-18 -63L-20 -7L-32 -7ZM4 -64L16 -64L18 -5L6 -5ZM38 -62L50 -61L56 -5L43 -5Z', C.blue)]), 3), G(px + 44 * f, py - 118 * f, f, blanketfort_cush(112, 74, C.must, C.mustD).concat([F(blanketfort_e(4, -38, 6, 5), C.redD), K('M4 -38L-10 -52M4 -38L18 -50M4 -38L-6 -22', C.mustD, 2)]), 12));
  if (g.jar) N.push(G(g.jar[0], g.jar[1], S, blanketfort_jar(C)));
  N.push(G(g.sock[0], g.sock[1], f * 0.9, blanketfort_sock(C), -8), F(blanketfort_e(g.rocket[0], g.rocket[1], 130 * g.rocket[2], 9 * S), C.shade, C.so), G(g.rocket[0], g.rocket[1], g.rocket[2], blanketfort_rocket(C), 1.5));
  N.push(G(g.bear[0], g.bear[1], f, blanketfort_bear(C)), G(g.bowl[0], g.bowl[1], f, blanketfort_bowl(C)), G(g.mug[0], g.mug[1], f * 1.05, blanketfort_mug(C)), G(g.book[0], g.book[1], f, blanketfort_sketch(C), -4));
  // the popcorn that missed
  [[128, 36, 1], [-104, -26, 5], [-88, -4, 2], [58, 20, 3]].forEach(function (p, n) { N.push(blanketfort_pop(C, p[2], g.bowl[0] + p[0] * f, g.bowl[1] + p[1] * f, 0.95 * f, n * 80)); });

  far.raw = blanketfort_svg(R); mid.raw = blanketfort_svg(M); near.raw = blanketfort_svg(N);
  if (ANIM) { ANIM.win = [w0, wt, ww, wh, fr]; ANIM.quilt = gh; }
  return {sky: C.wall, far: far, mid: mid, near: near};
};
// what hangs from the roof: the fairy lights and the paper stars, at rest
function blanketfort_hang(C, g, dk) { var o = [], L = blanketfort_lights(g, 0), K = blanketfort_K, G = blanketfort_G, S = g.S;
  blanketfort_stars(g).forEach(function (s) { o.push(K(seg(s.x, s.y0 - 40, s.x + 2 * S, s.l - s.r * 0.8), C.creamD, 1.4 * S), G(s.x + 2 * S, s.l, 1, blanketfort_pstar(C, s.r, s.i * 11 + 2), 6 - s.i * 9)); });
  L.cords.forEach(function (c) { o.push(K(blanketfort_sm(c, true), C.wire, 2.2 * S)); });
  g.cords.forEach(function (c, i) { o.push(G(c[1][0], c[1][1], g.ph ? 0.5 * S : 0.8 * S, blanketfort_peg(C, i % 3), (i % 2 ? 18 : -12))); });
  L.bulbs.forEach(function (b) { o.push(G(b.x, b.y, g.ph ? 0.72 * S : 1.02 * S, blanketfort_bulb(C, b, true), b.a)); }); return o; }
// the torch's light on the quilt, at rest
function blanketfort_glow(C, g) { var o = blanketfort_spot(g, g.pool[0], g.pool[1], 0.8); return [blanketfort_F(blanketfort_p(o), C.pool, 0.6), blanketfort_F(blanketfort_p(blanketfort_beam(g, o, g.pool[0], g.pool[1])), C.pool, 0.1)]; }
