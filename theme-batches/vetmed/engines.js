// -- batch vetmed engines
// ---------- the patients on their way home: side on, facing right, feet at y = 0. Parts as in the scene: {n: name, o: hangs on, at: joint, k: [[path, ink, stroke width], ...]}
// their inks by daylight
function vetmed_furs() { var C = {gold: '#E3A85C', goldDk: '#C48840', goldLt: '#F4C985', ear: '#B57733', wool: '#FFFFFF', woolDk: '#D9E3EA', face: '#3F4350', faceLt: '#5E6373', pig: '#F6B9AB', pigDk: '#E2968A', pigLt: '#FFD3C8', hoof: '#6B5550', gin: '#E98F4A', ginDk: '#C76F30', ginLt: '#F7B27A', wht: '#FFFFFF', whtSh: '#DCE4EA',
    hare: '#A98563', hareDk: '#876648', hareLt: '#C9A886', duck: '#A67C54', duckDk: '#7E5A3A', duckLt: '#CBA57C', spec: '#3F7FC4', bill: '#F09A3C', billDk: '#D47F26', chick: '#FFD75E', chickDk: '#E8B537', cap: '#8E6B3C', nz: '#2B2C36', in: '#F2A596', iris: '#D9A63A', cor: '#F9806A', corDk: '#DB5F4B'};
  return C; }
// a leg in two parts: [joint x, y], upper shape, [lower joint x, y], lower shape(s)
function vetmed_leg(n, at, up, upC, at2, low) { return [{n: n, at: at, k: [[vetmed_b(up), upC]]}, {n: n + 'b', o: n, at: at2, k: low.map(function (q) { return [vetmed_b(q[0]), q[1]]; })}]; }
function vetmed_golden(C) { var b = vetmed_b, e = vetmed_e, o = vetmed_o, F = ['31 -80,58 -80,56 -54,52 -33*,41 -33*,37 -54', '41 -37*,52 -37*,51 -13,60 -6,61 0*,41 0*,41 -14'], R = ['-68 -88,-30 -84,-24 -62,-36 -46,-46 -35*,-59 -37*,-62 -56', '-60 -41*,-46 -38*,-50 -22,-49 -8,-39 -5,-38 0*,-58 0*,-59 -16'];
  var fr = function (n, c) { return vetmed_leg(n, [45, -70], F[0], c, [46, -35], [[F[1], c]]); }, hi = function (n, c) { return vetmed_leg(n, [-46, -76], R[0], c, [-53, -38], [[R[1], c]]); };
  return [].concat(fr('f2', C.goldDk), hi('h2', C.goldDk), [
    {n: 'tail', at: [-60, -96], k: [[b('-52 -103,-76 -108,-98 -124,-116 -150*,-122 -128,-114 -104,-92 -86,-58 -86'), C.gold], [b('-60 -90,-86 -96,-106 -112,-120 -138*,-122 -124,-114 -104,-92 -86,-62 -84'), C.goldDk]]}],
    hi('h1', C.gold), [
    {n: 'body', at: [0, -80], k: [[b('-62 -98,-34 -109,4 -104,38 -110,62 -98,68 -76,56 -56,30 -51,0 -54,-22 -62,-40 -58,-62 -66,-70 -82'), C.gold], [b('68 -78,56 -56,30 -51,0 -54,-22 -62,-36 -60*,-28 -70,4 -66,40 -70'), C.goldDk], [b('-56 -99,-34 -106,4 -101,34 -106*,24 -99,0 -95,-36 -98'), C.goldLt]]},
    {n: 'head', at: [50, -96], k: [[b('30 -106,48 -124,60 -146,78 -155,95 -151,105 -139,123 -133,129 -127,127 -118,113 -112,96 -112,88 -102,82 -86,70 -70,46 -72'), C.gold], [b('88 -102,82 -86,70 -70,56 -70*,64 -88,74 -106,82 -114*,96 -112'), C.goldLt], [b('113 -112,96 -112,84 -115*,100 -119,126 -121*,122 -115'), C.goldDk],
      [b('41 -116*,60 -105,80 -92*,84 -99*,64 -112,46 -124*'), C.cor], [b('41 -116*,60 -105,80 -92*,81 -95*,60 -108,43 -119*'), C.corDk], [b('119 -136,129 -133,131 -127,125 -124,118 -128'), C.nz], [o('124 -119*,112 -116,101 -119*'), C.ear, 2.2], [e(97, -140, 2.8, 3), C.nz], [e(98, -141, 0.9, 0.9), C.wht]]},
    {n: 'ear', o: 'head', at: [72, -148], k: [[b('66 -150,80 -148,86 -134,82 -116,72 -109,62 -118,60 -136'), C.ear]]}], fr('f1', C.gold)); }
function vetmed_lamb(C) { var b = vetmed_b, e = vetmed_e, F = ['20 -62,41 -62,38 -42,36 -26*,26 -26*,24 -42', '26 -29*,36 -29*,35 -9,38 0*,25 0*,27 -10'], R = ['-50 -72,-22 -68,-24 -48,-33 -29*,-43 -29*,-47 -50', '-43 -32*,-33 -31*,-35 -9,-32 0*,-45 0*,-43 -11'];
  var fr = function (n, c, d) { return vetmed_leg(n, [31, -56], F[0], c, [31, -27], [[F[1], d]]); }, hi = function (n, c, d) { return vetmed_leg(n, [-34, -60], R[0], c, [-38, -30], [[R[1], d]]); };
  return [].concat(fr('f2', C.woolDk, C.faceLt), hi('h2', C.woolDk, C.faceLt), [{n: 'tail', at: [-46, -80], k: [[b('-42 -86,-56 -84,-64 -66,-60 -50,-52 -50,-48 -66'), C.woolDk]]}], hi('h1', C.wool, C.face), [
    {n: 'body', at: [0, -70], k: [[b('-52 -70,-50 -86,-36 -89*,-30 -99,-14 -94*,-4 -102,12 -95*,24 -101,38 -91*,50 -88,53 -70,46 -56*,38 -46,20 -49*,8 -41,-8 -47*,-22 -43,-34 -52*,-46 -54'), C.wool], [b('53 -72,46 -56*,38 -46,20 -49*,8 -41,-8 -47*,-22 -43,-34 -52*,-46 -54,-50 -62*,-30 -60,-6 -56,22 -58,42 -64'), C.woolDk]]},
    {n: 'head', at: [36, -84], k: [[b('24 -86,32 -104,44 -112,58 -104,60 -86,46 -68'), C.wool], [b('46 -72,60 -86,59 -96*,52 -86,40 -76'), C.woolDk], [b('46 -120,60 -125,72 -114,86 -101,87 -93,78 -90,62 -93,50 -100,44 -110'), C.face], [b('62 -93,50 -100,46 -107*,62 -101,84 -96*,78 -90'), C.nz], [b('42 -114,44 -126,54 -132,64 -126,62 -118,52 -114'), C.wool], [e(65, -112, 2.4, 2.4), C.iris], [e(65.4, -112, 1.3, 1.6), C.nz]]},
    {n: 'ear', o: 'head', at: [50, -114], k: [[b('52 -118,40 -122,26 -116,24 -110,36 -108,50 -110'), C.face], [b('48 -115,38 -117,29 -113,38 -111'), C.in]]}], fr('f1', C.wool, C.face)); }
function vetmed_piglet(C) { var b = vetmed_b, e = vetmed_e, o = vetmed_o, F = ['14 -40,34 -40,32 -18*,20 -18*', '20 -21*,32 -21*,31 -6*,20 -6*', '20 -7*,31 -7*,32 0*,19 0*'], R = ['-46 -46,-20 -44,-20 -26,-28 -18*,-40 -18*,-44 -30', '-40 -21*,-28 -21*,-30 -6*,-41 -6*', '-41 -7*,-30 -7*,-28 0*,-42 0*'];
  var fr = function (n, c) { return vetmed_leg(n, [24, -36], F[0], c, [26, -19], [[F[1], c], [F[2], C.hoof]]); }, hi = function (n, c) { return vetmed_leg(n, [-32, -40], R[0], c, [-34, -19], [[R[1], c], [R[2], C.hoof]]); };
  return [].concat(fr('f2', C.pigDk), hi('h2', C.pigDk), [{n: 'tail', at: [-46, -52], k: [[o('-46 -52*,-56 -58,-62 -52,-57 -46,-53 -53,-60 -63*'), C.pigDk, 3.6]]}], hi('h1', C.pig), [
    {n: 'body', at: [0, -44], k: [[b('-50 -46,-42 -62,-20 -70,8 -70,30 -64,42 -48,36 -28,16 -18,-10 -15,-34 -20,-48 -32'), C.pig], [b('42 -46,36 -28,16 -18,-10 -15,-34 -20,-48 -32,-49 -40*,-30 -30,0 -27,28 -34'), C.pigDk], [b('-36 -61,-18 -67,8 -67,26 -62*,10 -61,-16 -60'), C.pigLt]]},
    {n: 'head', at: [30, -50], k: [[b('20 -62,36 -70,54 -64,64 -52,76 -49,78 -36,68 -31,54 -26,36 -26,24 -38'), C.pig], [b('68 -31,54 -26,36 -26,26 -36*,46 -33,66 -36*'), C.pigDk], [e(77, -42.5, 4, 7.4, 6), C.pigDk], [e(77.6, -45, 1.1, 1.6) + e(77.4, -40, 1.1, 1.6), C.hoof], [e(57, -52, 2.4, 2.6), C.nz], [e(57.8, -53, 0.8, 0.8), C.wht]]},
    {n: 'ear', o: 'head', at: [40, -66], k: [[b('34 -66,40 -82*,54 -72,58 -60*,48 -57'), C.pigDk], [b('40 -66,43 -76*,52 -69,54 -62*'), C.in]]}], fr('f1', C.pig)); }
function vetmed_ginger(C) { var b = vetmed_b, e = vetmed_e, F = ['24 -50,44 -50,42 -32,40 -19*,31 -19*,29 -34', '31 -22*,40 -22*,39 -9*,30 -9*', '30 -10*,39 -10*,46 -4,46 0*,30 0*'], R = ['-58 -56,-26 -54,-24 -38,-34 -28,-42 -20*,-52 -22*,-54 -36', '-53 -25*,-42 -22*,-45 -9*,-54 -10*', '-54 -11*,-45 -10*,-36 -5,-36 0*,-54 0*'];
  var fr = function (n, c) { return vetmed_leg(n, [35, -44], F[0], c, [35, -20], [[F[1], c], [F[2], C.whtSh]]); }, hi = function (n, c) { return vetmed_leg(n, [-40, -48], R[0], c, [-47, -23], [[R[1], c], [R[2], C.whtSh]]); };
  return [].concat(fr('f2', C.ginDk), hi('h2', C.ginDk), [{n: 'tail', at: [-52, -56], k: [[b('-46 -50*,-64 -56,-76 -76,-76 -104,-66 -124,-56 -122,-64 -104,-64 -82,-56 -68,-46 -62*'), C.gin], [b('-76 -98*,-64 -100*,-64 -92*,-76 -90*') + b('-75 -82*,-64 -84*,-62 -77*,-73 -73*') + b('-74 -112*,-65 -108*,-61 -114*,-66 -124,-70 -119'), C.ginDk]]}], hi('h1', C.gin), [
    {n: 'body', at: [0, -48], k: [[b('-60 -52,-48 -64,-18 -67,12 -62,36 -66,54 -56,52 -38,34 -29,6 -31,-20 -35,-44 -34,-58 -42'), C.gin], [b('53 -44,34 -29,6 -31,-20 -35,-32 -35*,-20 -42,8 -40,34 -40'), C.wht], [b('-36 -66*,-32 -50*,-28 -67*') + b('-20 -67*,-15 -49*,-11 -66.4*') + b('-3 -64*,2 -48*,6 -63*') + b('14 -62*,19 -48*,23 -64*'), C.ginDk]]},
    {n: 'head', at: [46, -58], k: [[b('66 -88*,72 -103*,79 -86*'), C.ginDk], [b('34 -62,44 -78,54 -89,70 -91,82 -82,87 -72,85 -62,74 -55,58 -52,42 -48'), C.gin], [b('78 -73,87 -72,87 -64,78 -57,64 -55,56 -52*,60 -60,70 -64'), C.wht], [b('52 -88*,54 -105*,68 -91*'), C.gin], [b('56 -90*,57 -99*,64 -91*'), C.in], [b('62 -91.4*,65 -91.4*,64 -82*') + b('68 -91*,71 -90.4*,69 -82*') + b('46 -76*,56 -73*,46 -71*'), C.ginDk], [e(74.5, -76, 2.9, 3.1), C.iris], [e(75.2, -76, 1.2, 2.8), C.nz], [b('84 -72*,88.4 -71*,86 -67.6*'), C.corDk]]}], fr('f1', C.gin)); }
function vetmed_rabbit(C) { var b = vetmed_b, e = vetmed_e, A = C.hare, B = C.hareDk, L = C.hareLt; return [
    {n: 'f2', at: [18, -22], k: [[b('12 -26,24 -26,25 -8,33 -4,33 0*,18 0*,16 -10'), B]]}, {n: 'h2', at: [-18, -20], k: [[b('-34 -22,-14 -22,-8 -8,6 -5,6 0*,-26 0*,-36 -8'), B]]}, {n: 'tail', at: [-36, -26], k: [[e(-41, -28, 8.4, 8), C.wht]]},
    {n: 'body', at: [0, -28], k: [[b('-40 -20,-38 -38,-22 -53,2 -55,24 -45,34 -30,28 -14,8 -8,-18 -7'), A], [b('34 -30,28 -14,8 -8,-18 -7,-34 -12*,-10 -16,12 -20'), L], [b('-30 -44,-18 -51,2 -52,18 -46*,2 -46,-16 -44'), L]]},
    {n: 'h1', at: [-18, -22], k: [[b('-38 -18,-32 -36,-14 -40,0 -28,-2 -14,-12 -8*,4 -7,10 0*,-24 0*,-36 -6'), A], [b('-12 -8*,-2 -14,0 -28,-6 -33*,-8 -20,-20 -9,-30 -4*,-24 0*,10 0*,4 -7'), B]]},
    {n: 'head', at: [22, -40], k: [[b('14 -40,22 -56,36 -63,50 -57,59 -46,58 -38,48 -32,32 -29,18 -30'), A], [b('58 -40,48 -32,32 -29,20 -30*,34 -35,48 -39'), L], [e(43, -49, 3.2, 3.4), C.nz], [e(44.2, -50.4, 1, 1), C.wht], [b('56 -47*,60.6 -45*,58 -42*'), C.in]]},
    {n: 'ear2', o: 'head', at: [32, -58], k: [[b('32 -58,24 -76,22 -94,29 -100,37 -84,40 -60'), B]]}, {n: 'ear', o: 'head', at: [28, -56], k: [[b('24 -54,12 -72,6 -92,12 -98,24 -84,36 -58'), A], [b('25 -60,16 -74,11 -90,20 -80,30 -62'), C.in]]},
    {n: 'f1', at: [20, -22], k: [[b('12 -28,27 -28,28 -8,37 -4,37 0*,20 0*,18 -10'), A]]}]; }
function vetmed_mallard(C) { var b = vetmed_b, e = vetmed_e, o = vetmed_o, lg = function (n, x, c) { return {n: n, at: [x, -16], k: [[b([[x - 2.4, -18, 1], [x + 2.4, -18, 1], [x + 2, -5], [x + 13, -1, 1], [x + 12, 1, 1], [x - 5, 1, 1], [x - 2, -5]]), c]]}; }; return [lg('f2', 6, C.billDk),
    {n: 'tail', at: [-44, -42], k: [[b('-34 -48,-50 -56,-66 -58*,-60 -50,-64 -46*,-50 -36,-36 -30'), C.duckDk], [b('-44 -50*,-64 -57*,-58 -51*'), C.duckLt]]},
    {n: 'body', at: [0, -34], k: [[b('-50 -46,-30 -52,-6 -57,18 -52,34 -40,34 -24,18 -12,-8 -9,-32 -18,-46 -34'), C.duck], [b('34 -30,18 -12,-8 -9,-32 -18,-40 -26*,-16 -19,12 -22'), C.duckLt], [b('-46 -48*,-22 -52,8 -48,16 -36,0 -25,-22 -28,-38 -38'), C.duckDk], [o('-32 -44,-14 -46,4 -42*') + o('-24 -38,-8 -40,8 -36*'), C.duck, 2.6], [b('-30 -36.6*,-12 -29*,-6 -34*,-25 -41.4*'), C.wht], [b('-27 -37*,-11.6 -30.6*,-8 -33.6*,-24 -40*'), C.spec]]},
    {n: 'head', at: [22, -46], k: [[b('8 -48,18 -62,19 -80,27 -93,41 -95,49 -86,48 -76,40 -69,38 -54,34 -36,18 -30'), C.duck], [b('20 -86,27 -93,41 -95,48 -88*,34 -88'), C.duckDk], [b('28 -85*,49 -84*,49 -81*,28 -81*'), C.duckDk], [b('40 -69,38 -54,34 -36,28 -34*,32 -54,34 -72,47 -76*'), C.duckLt], [b('47 -86*,60 -81,66 -77*,58 -73,46 -75*'), C.bill], [b('47 -79*,65 -76.6*,58 -73,46 -75*'), C.billDk], [e(40, -86, 2.5, 2.5), C.nz], [e(40.8, -86.8, 0.8, 0.8), C.wht]]}, lg('f1', -4, C.bill)]; }
function vetmed_duckling(C) { var b = vetmed_b, e = vetmed_e, lg = function (n, x, c) { return {n: n, at: [x, -8], k: [[b([[x - 1.6, -9, 1], [x + 1.6, -9, 1], [x + 1.4, -3], [x + 7, 0, 1], [x - 3, 0, 1], [x - 1.4, -3]]), c]]}; }; return [lg('f2', 3, C.billDk),
    {n: 'body', at: [0, -16], k: [[b('-22 -22*,-12 -24,4 -26,14 -20,14 -11,4 -5,-10 -6,-18 -13'), C.chick], [b('-22 -22*,-12 -24,4 -26,9 -24*,0 -20,-10 -18,-17 -16'), C.cap], [b('-9 -17*,2 -19,6 -13,-2 -9'), C.chickDk]]},
    {n: 'head', at: [8, -22], k: [[b('2 -22,4 -33,12 -40,21 -37,23 -29,17 -22,12 -16'), C.chick], [b('4 -33,12 -40,20 -38*,14 -34,7 -28*'), C.cap], [b('22 -34*,31 -30*,22 -28*'), C.bill], [e(17, -33, 1.7, 1.8), C.nz]]}, lg('f1', -2, C.bill)]; }
// ---------- drawing a figure made of parts on canvas. A pose is {part: [degrees, dx, dy, sx, sy]}, each turned about its own joint and carrying whatever hangs on it
function vetmed_rig(list) { var by = {}, R = list.map(function (p) { var q = {n: p.n, at: p.at, o: p.o || null, f: p.k.map(function (k) { return {d: new Path2D(k[0]), c: k[1], w: k[2] || 0, a: k[3] || 1}; })}; by[p.n] = q; return q; }); R.by = by; return R; }
function vetmed_joint(c, R, p, pose) { if (p.o) vetmed_joint(c, R, R.by[p.o], pose); var q = pose[p.n]; if (!q) return; c.translate(p.at[0] + (q[1] || 0), p.at[1] + (q[2] || 0)); if (q[0]) c.rotate(q[0] * Math.PI / 180); if (q[3] !== undefined) c.scale(q[3], q[4]); c.translate(-p.at[0], -p.at[1]); }
function vetmed_ink(c, f, tab) { var i, k, col; for (i = 0; i < f.length; i++) { k = f[i]; col = tab ? tab[k.c] : k.c; if (k.a < 1) c.globalAlpha = k.a; if (k.w) { c.strokeStyle = col; c.lineWidth = k.w; c.stroke(k.d); } else { c.fillStyle = col; c.fill(k.d); } if (k.a < 1) c.globalAlpha = 1; } }
function vetmed_put(c, R, x, y, s, rot, pose, tab) { c.save(); c.translate(x, y); if (rot) c.rotate(rot * Math.PI / 180); c.scale(s, s); c.lineCap = c.lineJoin = 'round'; R.forEach(function (p) { c.save(); vetmed_joint(c, R, p, pose); vetmed_ink(c, p.f, tab); c.restore(); }); c.restore(); }
// 0 to 1, slow at both ends; and a swell that comes up between a and b and goes down between c and d
function vetmed_ease(q) { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); }
function vetmed_env(T, a, b, c, d) { return vetmed_ease((T - a) / (b - a)) * (1 - vetmed_ease((T - c) / (d - c))); }
// something that happens every so often: 0, then up to 1 and back within len seconds
function vetmed_now(t, every, off, len) { var q = ((t + off) % every) / len; return q < 1 ? Math.sin(q * Math.PI) : 0; }
// how a bird looks about: it holds still, then its head is somewhere else
function vetmed_peer(t, step, seed) { var i = Math.floor(t / step), q = vetmed_ease((t / step - i) * step / 0.16); return (hash(i - 1 + seed) * (1 - q) + hash(i + seed) * q) * 2 - 1; }
// one leg at a trot: on the ground it swings back evenly, in the air it folds and comes forward. Returns [upper, lower] in degrees
function vetmed_step1(ph, A, fold) { ph = ph - Math.floor(ph); if (ph < 0.5) return [A * (4 * ph - 1), 0]; var q = (ph - 0.5) * 2; return [A * (1 - 2 * vetmed_ease(q)), fold * Math.sin(Math.min(1, q * 1.25) * Math.PI)]; }

ENGINES.vetmed = function (A, v, dk) {
  var W = v.W, H = v.H, G = A.G, P = A.at, u = G.u, ph = G.ph, C = vetmed_INK[dk ? 'D' : 'L'], T0 = -1e9, LEN = 5.9, w = G.win;
  var dog = vetmed_rig(vetmed_dog(C)), hen = vetmed_rig(vetmed_hen(C)); hen.by.tail.o = hen.by.head.o = 'body'; hen.by.body.at = [2, -18];
  var F = function (L) { return L.filter(function (f) { return f[0]; }).map(function (f) { return {d: new Path2D(f[0]), c: f[1], w: 0, a: 1}; }); };
  var cloud = F(vetmed_cloud(w[2], w[3], C)), yard = F(vetmed_yard(w[2], w[3], C)), ptail = yard.shift(), pk = w[2] / 335 * 1.62, pj = [w[2] * 0.25 + 25 * pk, w[3] * 0.985 - 33 * pk];
  var lid = new Path2D(vetmed_e(-10.5, -56.5, 5.7, 5.3) + vetmed_e(10.5, -56.5, 5.7, 5.3)), lash = new Path2D(vetmed_o('-15 -55,-10.5 -52.6,-6 -55') + vetmed_o('6 -55,10.5 -52.6,15 -55'));
  var moth = [new Path2D(vetmed_b('0 -1*,-5 -8,-12 -8,-10 0,-5 5,0 2*')), new Path2D(vetmed_b('0 -1*,5 -8,12 -8,10 0,5 5,0 2*'))], bulb = G.lamp ? [G.lamp[0], G.lamp[1] + 34 * u, 54 * u, 1] : [G.shelf[0] + G.shelf[2] * 0.5, G.shelf[1] + G.shelf[3] + 16 * u, 40 * u, 0.7];
  // ---- the day's patients: where each one is when they are all in the room together (across, how near), its size, how it moves
  var keys = new Proxy({}, {get: function (o, k) { return k; }}), m = ph ? 0.47 : 1;
  // (for each: how far across, and how far down its feet are, as parts of the picture)
  var X = ph ? {rab: [0.06, 0.876], gold: [0.17, 0.862], d: [0.045, 0.108, 0.171], dy: 0.904, duck: 0.285, lamb: [0.47, 0.889], pig: [0.525, 0.907], cat: [0.875, 0.898]} : {rab: [0.085, 0.99], gold: [0.245, 0.966], d: [0.385, 0.42, 0.455], dy: 0.99, duck: 0.525, lamb: [0.6, 0.966], pig: [0.74, 0.99], cat: [0.9, 0.966]};
  var who = [[vetmed_golden, X.gold, ph ? 1.36 : 1.6, 'trot', 78, 24, 50], [vetmed_lamb, X.lamb, 1.42, 'trot', 60, 25, 56], [vetmed_ginger, X.cat, 1.3, 'trot', 48, 27, 50], [vetmed_rabbit, X.rab, 1.2, 'hop'], [vetmed_piglet, X.pig, 1.32, 'trot', 39, 25, 40],
    [vetmed_duckling, [X.d[0], X.dy], 1.25, 'waddle', 15, 0.3], [vetmed_duckling, [X.d[1], X.dy], 1.25, 'waddle', 15, 0.62], [vetmed_duckling, [X.d[2], X.dy], 1.25, 'waddle', 15, 0.05], [vetmed_mallard, [X.duck, X.dy], 1.3, 'waddle', 34, 0]];
  var PEAK = 2.9, rigs = {}, fam = 0, herd = who.map(function (q) { var s = q[2] * m * u, x = q[1][0] * W, L = 140 * s, V; if (!rigs[q[0].name]) rigs[q[0].name] = vetmed_rig(q[0](keys)); V = Math.max((x + L) / PEAK, (W + L - x) / (LEN - PEAK)); if (q[3] === 'waddle') fam = Math.max(fam, V); return {R: rigs[q[0].name], x: x, y: q[1][1] * H, s: s, v: V, how: q[3], leg: q[4], A: q[5], fold: q[6]}; });
  herd.forEach(function (h) { if (h.how === 'waddle') h.v = fam; }); herd.sort(function (a, b) { return a.y - b.y; });
  // on a phone they pass behind the exam table, so it is drawn again in front of them
  var ts = G.table[2] * u, desk = ph ? vetmed_rig([{n: 't', at: [0, 0], k: vetmed_tableK((G.foot - G.table[1]) / ts, dk ? vetmed_LIT : C, G.table[3]).concat([[vetmed_e((P.dog[0] - G.table[0] + 22 * P.dog[2]) / ts, 2, 196 * P.dog[2] / ts, 5 * P.dog[2] / ts), C.matDk, 0, 0.75]], vetmed_clothK(C))}]) : null;
  var home = function (c, T) { for (var i = 0; i < herd.length; i++) walk(c, herd[i], T); };
  // by day one set of colors; at night darker away from the table and warmer under its lamp
  var tabs = [], n = dk ? 14 : 1, i; for (i = 0; i < n; i++) { var S = vetmed_furs(0), t0 = {}, k; for (k in S) t0[k] = dk && k !== 'nz' ? mix(S[k], '#1A2A55', 0.27 - 0.22 * i / (n - 1)) : S[k]; tabs.push(t0); }
  var lit = function (x) { if (!dk) return tabs[0]; var d = Math.abs(x - P.table[0]) / P.table[2]; return tabs[Math.round((n - 1) * (1 - vetmed_ease((d - 0.35) / 0.8)))]; };
  var walk = function (c, h, T) { var x = h.x + h.v * (T - PEAK), y = h.y, s = h.s, p = {}, rot = 0, up = 0, f, q, a, b, d = h.v * T / s; if (x < -150 * s || x > W + 150 * s) return;
    if (h.how === 'trot') { f = d / (4 * h.leg * Math.sin(h.A * Math.PI / 180)); a = vetmed_step1(f, h.A, h.fold); b = vetmed_step1(f + 0.5, h.A, h.fold); p.f1 = [a[0]]; p.f1b = [a[1]]; p.h2 = [a[0]]; p.h2b = [a[1] * 0.7]; p.f2 = [b[0]]; p.f2b = [b[1]]; p.h1 = [b[0]]; p.h1b = [b[1] * 0.7];
      q = (f % 0.5) * 4 - 1; up = -h.leg * (1 - Math.cos(h.A * Math.PI / 180 * q)); p.head = [Math.sin(f * 12.566) * 1.4]; p.ear = [Math.sin(f * 12.566 + 1) * 5]; p.tail = [Math.sin(f * 6.283) * 5]; }
    else if (h.how === 'hop') { f = d / 128; q = f - Math.floor(f); a = Math.max(0, Math.min(1, (q - 0.3) / 0.62)); x += (vetmed_ease((q - 0.12) / 0.86) - q) * 128 * s; up = Math.sin(a * Math.PI) * 24; b = a > 0 && a < 1 ? Math.cos(a * Math.PI) : 0; rot = -b * 11; q = Math.sin(a * Math.PI); p.h1 = [b > 0 ? 34 * b * q * 2 : 30 * b * q]; p.h2 = p.h1; p.f1 = [-26 * q + (b < 0 ? -14 * q : 10 * q)]; p.f2 = p.f1; p.ear = [-26 * q]; p.ear2 = [-22 * q]; p.head = [b * 7]; }
    else { f = Math.min(d / (h.leg * 1.15), T * 5.2) + h.A; q = Math.sin(f * 6.283); p.f1 = [q * 30, 0, -Math.max(0, Math.cos(f * 6.283)) * 3]; p.f2 = [-q * 30, 0, -Math.max(0, -Math.cos(f * 6.283)) * 3]; rot = Math.sin(f * 6.283) * 2.2; up = Math.abs(Math.cos(f * 6.283)) * 1.5; p.head = [-rot, Math.cos(f * 12.566) * 1.6]; p.tail = [q * 4]; }
    c.globalAlpha = (dk ? 0.42 : C.shadeO) * (1 - Math.min(0.5, Math.max(0, up) / 50)); c.fillStyle = C.shade; c.beginPath(); c.ellipse(x + (dk ? 0 : 9) * s, y, (h.how === 'trot' ? h.leg * 1.05 : h.leg ? h.leg * 0.9 : 36) * s, 5.2 * s, 0, 0, 7); c.fill(); c.globalAlpha = 1;
    vetmed_put(c, h.R, x, y - up * s, s, rot, p, lit(x)); };
  return {
    step: function () {},
    draw: function (ca, cb, t) {
      var T = t - T0, on = T >= 0 && T < LEN, q, p, k, i, x, y;
      // ---- outside: a cloud crosses, the pony swishes its tail
      ca.save(); ca.beginPath(); ca.rect(w[0], w[1], w[2], w[3]); ca.clip(); ca.translate(w[0], w[1]);
      k = w[2] / 335; q = w[2] + 100 * k; x = (w[2] * 0.2 + 50 * k + t * 1.9 * k) % q - 50 * k; ca.save(); ca.translate(x - w[2] * 0.2, 0); vetmed_ink(ca, cloud); ca.restore();
      q = Math.sin(t * 0.7) * 3 - (vetmed_now(t, 9.5, 4, 1.5) * 26 - vetmed_now(t, 9.5, 2.9, 1.1) * 9); ca.save(); ca.translate(pj[0], pj[1]); ca.rotate(q * Math.PI / 180); ca.translate(-pj[0], -pj[1]); ca.fillStyle = ptail.c; ca.fill(ptail.d); ca.restore(); vetmed_ink(ca, yard); ca.restore();
      // ---- the hen on the sill: looks about, now and then bends to pick at the wood
      q = t % 17; k = vetmed_env(q, 11, 11.5, 13, 13.6); i = k * (q > 11.5 && q < 13 ? Math.max(0, Math.sin((q - 11.5) * 12.566 + 0.6)) : 0); x = vetmed_peer(t, 1.35, 11) * (1 - k);
      vetmed_put(cb, hen, P.hen[0], P.hen[1], P.hen[2], 0, {body: [-20 * k - 3 * i], head: [x * 5 - 40 * k - 13 * i, x * 1.6, 0, 1, 1 + 0.1 * k], tail: [-6 * k + Math.sin(t * 0.9)]});
      // ---- the cat blinks, slowly
      if (P.cat) { q = Math.min(1, 1.5 * vetmed_now(t, 7.3, 3, 1.1)); if (q > 0.02) { cb.save(); cb.translate(P.cat[0], P.cat[1]); cb.scale(P.cat[2], P.cat[2]); cb.save(); cb.translate(0, -61.8); cb.scale(1, q); cb.translate(0, 61.8); cb.fillStyle = C.cat; cb.fill(lid); cb.restore(); if (q > 0.9) { cb.strokeStyle = C.catDk; cb.lineWidth = 1.6; cb.lineCap = 'round'; cb.stroke(lash); } cb.restore(); } }
      // ---- the patient: breathes, blinks, sweeps its tail, turns its head a little; when the others go by it watches them
      var br = Math.sin(t * 1.5) * 0.5 + 0.5, go = on ? vetmed_env(T, 0.4, 1.3, 4.8, 5.8) : 0, see = on ? -3.4 + 7 * vetmed_ease((T - 1) / 3.6) : 0, turn = (Math.sin(t * 0.31) * 1.5 + Math.sin(t * 0.17 + 1) * 1.1) * (1 - go) + see * go, wag = Math.max(vetmed_env(t % 12, 4, 4.6, 6.4, 7.2), go), blink = Math.max(vetmed_now(t, 4.7, 1.2, 0.24), vetmed_now(t, 11.3, 6, 0.24));
      if (on && ph) { home(cb, T); vetmed_put(cb, desk, G.table[0], G.table[1], ts, 0, {}); }
      vetmed_put(cb, dog, P.dog[0], P.dog[1], P.dog[2], 0, {body: [0, 0, 0, 1, 1 + br * 0.007], legL: [0, 0, -br * 0.8], legR: [0, 0, -br * 0.8], cone: [turn, 0, -br * 2.1], ear: [Math.sin(t * 0.6) * 0.8 - 7 * vetmed_now(t, 8.1, 5, 0.5)], eyes: [0, 0, 1.5 * blink, 1, 1 - 0.9 * blink], lids: [0, 0, blink * 2], tail: [wag * (6 + 6 * Math.sin(t * 7.2))]});
      // ---- the patients on their way home, the far ones first
      if (on && !ph) home(cb, T);
      // ---- at night a moth keeps coming back to the light
      if (dk) { q = t * 0.9 + Math.sin(t * 0.37) * 2; x = bulb[0] + Math.cos(q) * bulb[2] * (1 + 0.25 * Math.sin(t * 0.53)); y = bulb[1] + Math.sin(q * 1.7) * bulb[2] * 0.28 + Math.sin(t * 3.1) * 3 * u; k = 0.3 + 0.7 * Math.abs(Math.sin(t * 15)); cb.save(); cb.translate(x, y); cb.rotate(Math.cos(q) * 0.4); cb.scale(0.62 * u * bulb[3], 0.62 * u * bulb[3]); cb.fillStyle = '#F3E6C4'; for (i = 0; i < 2; i++) { cb.save(); cb.scale(k, 1); cb.fill(moth[i]); cb.restore(); } cb.fillStyle = '#B79A6A'; cb.fillRect(-1.1, -5, 2.2, 9); cb.restore(); }
    },
    // another task done while they are still crossing: let them finish
    finish: function (t) { if (!(t - T0 >= 0 && t - T0 < LEN)) T0 = t; }
  };
};
UIC.vetmed = {L: ['#5FA646', '#3F7F33', 'rgba(255,255,255,0.86)', '#1F2F1C', '#566B50', '#3F8A34', '#3F8A34', '#62A845', '#FFFFFF'], D: ['#22365A', '#131F3A', 'rgba(20,32,56,0.84)', '#EEF4FB', '#A9BAD2', '#8ED06E', '#8ED06E', '#5FA856', '#0F1C10']};
