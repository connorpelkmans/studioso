// -- batch railway engines
function railway_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
// how far something has gone t seconds after setting off, speeding up by a until it does v
function railway_ramp(t, v, a) { if (t <= 0) return 0; var q = v / a; return t < q ? a * t * t / 2 : v * q / 2 + v * (t - q); }
function railway_rampT(d, v, a) { var h = v * v / a / 2; return d < h ? Math.sqrt(2 * d / a) : v / a + (d - h) / v; }
// a list of parts (scenes.js) painted on a canvas
function railway_fill(c, f) { if (typeof f === 'string') return f; var a = f.v || f.h || f.r, g = f.r ? c.createRadialGradient(a[0], a[1], 0, a[0], a[1], a[2]) : f.v ? c.createLinearGradient(0, a[0], 0, a[1]) : c.createLinearGradient(a[0], 0, a[1], 0); a[a.length - 1].forEach(function (s) { g.addColorStop(s[0], s[2] == null ? s[1] : rgba(s[1], s[2])); }); return g; }
function railway_cv(c, L) { L.forEach(function (p) { var f = railway_fill(c, p.s || p.f); c.globalAlpha = p.o == null ? 1 : p.o; if (p.s) { c.strokeStyle = f; c.lineWidth = p.w; c.stroke(new Path2D(p.d)); } else { c.fillStyle = f; c.fill(new Path2D(p.d)); } }); c.globalAlpha = 1; }
// parts painted once into a canvas of their own: b = its box in the parts' units [x, y, w, h], k = pixels per unit
function railway_spr(b, k, L) { var cv = document.createElement('canvas'), c; cv.width = Math.max(1, Math.ceil(b[2] * k)); cv.height = Math.max(1, Math.ceil(b[3] * k)); c = cv.getContext('2d'); c.scale(k, k); c.translate(-b[0], -b[1]); c.lineCap = c.lineJoin = 'round'; railway_cv(c, L); return {cv: cv, b: [b[0], b[1], cv.width / k, cv.height / k]}; }
function railway_put(c, s) { c.drawImage(s.cv, s.b[0], s.b[1], s.b[2], s.b[3]); }
// a soft round glow, 1 in radius
function railway_glow(col) { var cv = document.createElement('canvas'), o, g; cv.width = cv.height = 96; o = cv.getContext('2d'); g = o.createRadialGradient(48, 48, 0, 48, 48, 48); g.addColorStop(0, rgba(col, 1)); g.addColorStop(0.35, rgba(col, 0.42)); g.addColorStop(1, rgba(col, 0)); o.fillStyle = g; o.fillRect(0, 0, 96, 96); return cv; }
function railway_dot(c, g, x, y, r, a) { if (a > 0.004) { c.globalAlpha = Math.min(1, a); c.drawImage(g, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; } }

// ---------- the long train of the finish: eleven freight cars, no two alike, and a caboose, each 236 long ----------
var railway_WL = 236;
function railway_wagon(kind, dk) {
  var L = [], N = function (c, u) { return dk ? mix(c, '#101C44', u == null ? 0.4 : u) : c; }, F = function (d, f, o) { L.push({d: d, f: f, o: o}); }, S = function (d, s, w, o) { L.push({d: d, s: s, w: w, o: o}); };
  var k = dk ? '#1E2947' : '#334059', kh = dk ? '#4A5A88' : '#74819E', wh = N('#FFFFFF', 0.28), sh = function (c, u) { return N(mix(c, '#23356A', u)); }, lt = function (c, u) { return N(mix(c, '#FFFFFF', u)); }, win = dk ? '#FFD67C' : '#78B4DC';
  var body = function (c, y0, y1) { return {v: [y0, y1, [[0, N(c)], [0.12, lt(c, 0.3)], [0.3, N(c)], [0.75, sh(c, 0.12)], [1, sh(c, 0.3)]]]}; }, deck = function (c) { F(railway_r(2, -68, 232, 10), N(c)); F(railway_r(2, -60, 232, 4), sh(c, 0.4)); };
  F(railway_r(-14, -56, 264, 7), k); F(railway_r(6, -62, 224, 14), k);
  if (kind === 'box' || kind === 'green' || kind === 'cold') { var c = kind === 'box' ? '#FFC93F' : kind === 'green' ? '#2FA977' : '#F4F8FD';
    F(railway_rr(2, -154, 232, 96, 4), body(c, -154, -58)); S([22, 44, 66, 170, 192, 214].map(function (x) { return 'M' + x + ' -150V-62'; }).join(''), sh(c, 0.3), 2.6); F(railway_rr(84, -148, 68, 88, 3), lt(c, 0.28)); S('M84 -146V-60M152 -146V-60M118 -146V-60M84 -104H152', sh(c, 0.34), 2.6);
    if (kind === 'cold') F(railway_r(2, -112, 82, 12) + railway_r(152, -112, 82, 12), N('#3676C4')); else F(railway_r(2, -72, 232, 5), wh);
    F('M-3 -152Q0 -166 24 -167H212Q236 -166 239 -152Z', {v: [-168, -152, [[0, N('#9DB0CC')], [1, N('#5A6A8A')]]]}); }
  else if (kind === 'logs') { deck('#8A6A62'); [[8, -86, 220], [20, -106, 200], [36, -126, 170]].forEach(function (q, j) { var c = j % 2 ? '#C98A58' : '#B4774A'; F(railway_rr(q[0], q[1], q[2], 20, 10), {v: [q[1], q[1] + 20, [[0, lt(c, 0.25)], [0.4, N(c)], [1, sh(c, 0.3)]]]}); F(railway_c(q[0] + q[2] - 9, q[1] + 10, 9), N('#F2D2A0')); S(railway_c(q[0] + q[2] - 9, q[1] + 10, 4.6), N('#C98A58'), 2.6); }); S('M30 -60V-134M118 -60V-134M190 -60V-134', kh, 6); }
  else if (kind === 'tank' || kind === 'milk') { var t = kind === 'tank' ? '#E5473D' : '#EAF1F8'; F(railway_rr(96, -162, 44, 22, 7), sh(t, 0.2)); F(railway_rr(6, -148, 224, 84, 38), {v: [-148, -64, [[0, N(t)], [0.16, lt(t, 0.45)], [0.34, N(t)], [0.7, sh(t, 0.16)], [1, sh(t, 0.42)]]]}); F(railway_r(62, -147, 10, 82) + railway_r(164, -147, 10, 82), kind === 'tank' ? wh : N('#2FA977')); S('M118 -146V-62M130 -146V-62M118 -132H130M118 -116H130M118 -100H130M118 -84H130', kh, 3); F(railway_pg([[30, -70], [66, -70], [58, -54], [38, -54]]) + railway_pg([[170, -70], [206, -70], [198, -54], [178, -54]]), k); }
  else if (kind === 'coal' || kind === 'gravel') { var h = kind === 'coal' ? '#2F8C9E' : '#7467B4', g = kind === 'coal' ? '#2C374B' : '#D8C9A4';
    F('M10 -136Q30 -158 62 -156Q84 -174 122 -166Q158 -174 178 -156Q210 -156 226 -136Z', dk ? mix(g, '#0B1430', 0.4) : g); F('M62 -156L78 -166L90 -154ZM122 -164L140 -168L150 -156ZM178 -154L192 -154L198 -144Z', N(mix(g, '#FFFFFF', 0.3)));
    F(railway_pg([[2, -140], [234, -140], [234, -98], [212, -58], [24, -58], [2, -98]]), body(h, -140, -58)); S('M40 -136V-62M80 -136V-60M118 -136V-60M156 -136V-60M196 -136V-62', sh(h, 0.36), 3.4); F(railway_r(-1, -143, 238, 7), lt(h, 0.35)); F(railway_pg([[56, -58], [108, -58], [92, -36], [72, -36]]) + railway_pg([[128, -58], [180, -58], [164, -36], [144, -36]]), k); }
  else if (kind === 'boat') { deck('#5C93CE'); F(railway_pg([[52, -68], [66, -68], [76, -88], [62, -88]]) + railway_pg([[170, -68], [184, -68], [174, -88], [160, -88]]), N('#C98A58')); F('M10 -122H214L230 -132Q222 -84 186 -78H52Q20 -82 10 -122Z', wh); F('M17 -100H219Q208 -80 186 -78H52Q26 -80 17 -100Z', N('#E5473D')); F(railway_r(12, -124, 204, 5), N('#C98A58')); F('M70 -124L82 -148H138L150 -124Z', wh); F(railway_rr(88, -142, 18, 12, 3) + railway_rr(114, -142, 18, 12, 3), win); S('M44 -156V-124M190 -156V-124', kh, 3); S('M20 -156H214', N('#C98A58'), 5); F('M30 -158Q110 -176 180 -158Q110 -150 30 -158Z', N('#5FB8EE')); }
  else if (kind === 'pumpkins') { [[34, -122], [74, -122], [114, -122], [154, -122], [196, -122], [54, -110], [94, -112], [134, -110], [176, -111], [16, -106], [216, -106], [94, -138], [134, -138]].sort(function (a, b) { return a[1] - b[1]; }).forEach(function (q, j) { var c = j % 3 ? '#F58A2E' : '#FFA63F'; F(railway_e(q[0], q[1], 19, 15), N(c)); S('M' + q[0] + ' ' + (q[1] - 14) + 'V' + (q[1] + 14) + 'M' + (q[0] - 9) + ' ' + (q[1] - 12) + 'Q' + (q[0] - 14) + ' ' + q[1] + ' ' + (q[0] - 9) + ' ' + (q[1] + 12) + 'M' + (q[0] + 9) + ' ' + (q[1] - 12) + 'Q' + (q[0] + 14) + ' ' + q[1] + ' ' + (q[0] + 9) + ' ' + (q[1] + 12), sh(c, 0.25), 2.6); F(railway_r(q[0] - 2.5, q[1] - 20, 5, 7), N('#2E7D4C')); });
    F(railway_rr(2, -106, 232, 48, 3), body('#3676C4', -106, -58)); S('M34 -104V-60M76 -104V-60M118 -104V-60M160 -104V-60M202 -104V-60', sh('#3676C4', 0.36), 3); F(railway_r(-1, -109, 238, 6), lt('#3676C4', 0.4)); }
  else if (kind === 'house') { deck('#B4774A'); F(railway_r(148, -188, 14, 30), N('#C8604C')); F(railway_r(56, -132, 124, 64), body('#FFE59A', -132, -68)); F(railway_pg([[42, -130], [66, -178], [170, -178], [194, -130]]), {v: [-178, -130, [[0, lt('#DB5A4A', 0.2)], [1, sh('#DB5A4A', 0.14)]]]}); S('M56 -146H180M62 -162H174', sh('#DB5A4A', 0.34), 2.6); F(railway_r(40, -133, 156, 6), wh); F(railway_r(105, -112, 26, 44), N('#3E78BC')); F(railway_r(66, -118, 28, 26) + railway_r(142, -118, 28, 26), wh); F(railway_r(69, -115, 22, 20) + railway_r(145, -115, 22, 20), win); S('M80 -115V-95M156 -115V-95', wh, 2.6); S('M8 -68L42 -112M228 -68L194 -112', kh, 3); }
  else { S('M2 -60V-96M2 -96H22M2 -78H22M234 -60V-96M234 -96H214M234 -78H214', kh, 4); F(railway_r(-2, -64, 240, 7), kh); F(railway_r(178, -190, 9, 26), k); F(railway_rr(94, -190, 58, 44, 3), body('#E0443A', -190, -146)); F(railway_rr(102, -182, 18, 18, 3) + railway_rr(126, -182, 18, 18, 3), win); F(railway_rr(84, -197, 78, 10, 5), N('#52617D'));
    F(railway_rr(22, -150, 192, 90, 3), body('#E0443A', -150, -60)); F(railway_r(22, -72, 192, 5), N('#FFD65A', 0.2)); [38, 164].forEach(function (x) { F(railway_rr(x, -134, 34, 32, 4), wh); F(railway_rr(x + 3.5, -130.5, 27, 25, 3), win); }); F(railway_rr(98, -136, 42, 74, 3), sh('#E0443A', 0.3)); F(railway_rr(105, -129, 28, 26, 3), win); F('M8 -148Q12 -162 32 -162H204Q224 -162 228 -148Z', {v: [-162, -148, [[0, N('#8C9BB8')], [1, N('#52617D')]]]}); F(railway_c(4, -106, 8), k); F(railway_c(3, -106, 5.6), '#FF5A4C'); }
  // the trucks
  [46, 190].forEach(function (x) { [-24, 24].forEach(function (d) { L.push({d: railway_c(x + d, -17, 17), f: '#5A6480'}, {d: railway_c(x + d, -17, 11), f: k}, {d: railway_c(x + d, -17, 4), f: '#98A4B8'}); }); F(railway_pg([[x - 32, -42], [x + 32, -42], [x + 22, -28], [x - 22, -28]]), k); });
  return L;
}

ENGINES.railway = function (A, v, dk) {
  var W = v.bw, G = A.G, S = A.S, ph = A.ph, K = railway_LK, C = railway_C[dk ? 'D' : 'L'], ls = A.ls, i, FS = G.fs, TS = G.ts, dkY = G.deck, q0 = ph ? 0.66 : 1, TE = 7.2, N0 = G.nose, R0 = G.nose2, U = railway_tun(G), mx = U.P(-1, 0)[0], fy = dkY - 2 * S;
  var PA = C.lco, PB = railway_mx(C.lco, C.lco2), QA = C.coach, QB = railway_mx(C.coach, C.coach2), PC = railway_mx(C.lco, {no: '4', g: dk ? ['#A9CBF4', '#3F74B8', '#2A5594', '#1D3E74', '#142B56'] : ['#C4E1FF', '#4F92DA', '#2C6ABA', '#215093', '#193C72']});
  if (!dk) PC.k = PB.k, PC.coal = PB.coal, PC.coalHi = PB.coalHi;
  var LOAD = ['box', 'logs', 'tank', 'coal', 'boat', 'green', 'pumpkins', 'house', 'milk', 'gravel', 'cold', 'caboose'], GAP = 14;
  var lenOf = function (n, s) { return (K.len + K.tl + n * (K.cl + 14)) * s; }, LA = lenOf(2, FS), LS = lenOf(2, TS), LF = (K.len + K.tl + LOAD.length * (railway_WL + GAP)) * TS;
  // the small trains' vehicles behind a nose at 0: [kind, where the rear is, length], in the vehicles' own units
  var RED = railway_consist(2, 0, 1), LONG = railway_consist(0, 0, 1); LOAD.forEach(function (k, j) { LONG.push([j, LONG[1][1] - (j + 1) * (railway_WL + GAP), railway_WL]); });
  var lt = 0, T0 = -99, fin = false, F = null, tt = 0, puffs = [], spr = null, arm = [0, 0, 0], needle = 0, lever = 0, beat = {}, sway = 0;

  var gls = []; for (i = 0; i < (ph ? 7 : 14); i++) { var ga = hash(i + 11) * 6.28, gr = Math.sqrt(0.08 + hash(i + 19) * 0.7); gls.push([A.lake[0] + Math.cos(ga) * A.lake[2] * gr, A.lake[1] + 6 * S + Math.sin(ga) * A.lake[3] * gr * 0.8, 12 + hash(i) * 18, hash(i + 2) * 6.28]); }

  // ---- the loop. The green train waits, leaves to the right, comes home from the left; the red one stops at the station, leaves, comes back through it into the tunnel and out again
  var LP = 56, t1 = 3, d1 = ph ? 5 : 7.5, t2 = t1 + d1 + 4, tg = 17, tr = 24, tb = 48, tc = 52, sX = G.sta[0] + 200 * G.sta[1] + (ph ? 4 : 60) * S, vL = 88 * S * q0, vG = 215 * S * q0, aG = 46 * S * q0, vO = 70 * S * q0, aO = 14 * S * q0;
  function green(l) { if (l < tg) return N0; if (l < 34) return N0 + railway_ramp(l - tg, vG, aG); return N0 - railway_ramp(tb - l, vG * 1.07, aG * 1.3); }
  // the red train: [its nose, which way it runs]
  function red(l) { if (l < t1) return [R0, 1]; if (l < t2) return [R0 + (sX - R0) * railway_ease((l - t1) / d1), 1]; if (l < tr) return [sX + railway_ramp(l - t2, 95 * S * q0, 24 * S * q0), 1]; if (l < 40) return [W + 12 * S - vL * (l - tr), -1]; return [R0 - railway_ramp(tc - l, vO, aO), 1]; }
  var tO = tc - railway_rampT(R0 - mx, vO, aO), sg1 = v0x(1), sg2 = v0x(2), tL1 = tr + (W + 12 * S - sg1) / vL, tL2 = tr + (W + 12 * S - sg2) / vL, tS = tg + railway_rampT((G.sig ? G.sig[0] : W) - N0 + 40 * S, vG, aG);
  function v0x(j) { return A.sgs[j - (A.sgs.length < 3 ? 1 : 0)][0]; }
  // where everything is now: g the green nose, r the red one, f the long train's
  function pos(l, T) { var o = {g: null, r: null, d: 1, f: null}, x;
    if (!fin) { o.g = green(l); x = red(l); o.r = x[0]; o.d = x[1]; return o; }
    o.g = F.m === 'rest' ? N0 : F.m === 'in' ? (T < F.D ? F.g0 + (N0 - F.g0) * (1 - Math.pow(1 - T / F.D, F.p)) : N0) : F.m === 'out' && T < 3.7 ? F.g0 + F.gv * T + F.ga * T * T / 2 : N0 - railway_ramp(TE - 0.3 - T, 620 * S * q0, 330 * S * q0);
    if (T >= F.tr) { x = Math.min(1, (T - F.tr) / (TE - 0.15 - F.tr)); o.r = R0 - (R0 - mx + 10 * S) * (1 - x) * (1 - x); o.d = 1; }
    else if (F.r0 != null) { o.r = F.r0 + F.d * (F.rv * T + F.ra * T * T / 2); o.d = F.d; if (o.r > W + LS + 80 * S || (F.d < 0 && o.r + LS < mx - 4 * S)) o.r = null; }
    if (T >= F.tf && T < 6.3) o.f = mx + F.fv * (T - F.tf);
    return o; }

  function build(m) { var kf = Math.min(3, FS * m), kt = Math.min(2, TS * m * 1.5), far = null, st0 = ['#FFFFFF', dk ? '#98A4C8' : '#CBD5DF', dk ? '#5C668E' : '#8995A5'], tyre = ['#8D98AC', '#5A6480', '#343A4C'], web = dk ? '#451D34' : '#782A36', w = function (r, n, cr, P, k) { return railway_spr([-r - 1, -r - 1, r * 2 + 2, r * 2 + 2], k, railway_wheel(r, n, cr, P.st || st0, P.r || tyre, n ? web : P.k)); };
    // k: pixels a unit; f: the small trains' plainer parts
    var set = function (P, Q, k, f) { var z = f ? railway_lite : function (L) { return L; }, lo = z(railway_loco(P, dk, f)), o = {k: k, l: railway_spr([-20, -218, 446, 220], k, lo), t: railway_spr([-20, -182, 200, 182], k, z(railway_tender(P, dk))), tf: railway_spr([-6, -72, 170, 60], k, z(railway_tenderFront(P))), w0: w(K.dr, 14, K.cr, P, k), w1: w(K.br, 8, 0, P, k), w2: w(22, 9, 0, P, k)};
      // running to the left, the train is a mirror image, all but the number on its cab
      if (f) o.lb = railway_spr([-20, -218, 446, 220], k, lo.map(function (p) { return p.s === P.b[0] && p.w === 4.2 ? {d: p.d.replace(/(-?[\d.]+)\s+(-?[\d.]+)/g, function (a, x, y) { return n1(96 - x) + ' ' + y; }), s: p.s, w: p.w} : p; }));
      if (Q) { o.c = railway_spr([-18, -180, 356, 182], k, z(railway_coach(Q, dk, 0))); o.c2 = railway_spr([-18, -180, 356, 182], k, z(railway_coach(Q, dk, 1))); o.cf = railway_spr([-6, -60, 340, 50], k, z(railway_coachFront(Q))); o.w3 = w(18, 0, 0, Q, k); } return o; };
    spr = {m: m, A: set(PA, QA, kf), b: set(PB, QB, kt, true), d: set(PC, null, kt, true), wag: LOAD.map(function (q) { return railway_spr([-18, -200, 274, 202], kt, railway_wagon(q, dk)); }), lamp: railway_glow('#FFD27A'), red: railway_glow('#FF5A4C'), grn: railway_glow('#45F090'),
      post: railway_spr([-12, -110, 26, 116], m * 1.05 * A.sgs[A.sgs.length - 1][2], railway_sigPost(C)), arm: railway_spr([-18, -9, 62, 18], m * 1.05 * A.sgs[0][2], railway_sigArm(C)), lev: railway_spr([-12, -52, 24, 58], m * A.box[2], railway_lever(C)), boat: railway_spr([-26, -45, 52, 56], m * A.boat[2], railway_boat(C)),
      way: new Path2D(U.arch(0, 1)), bore: new Path2D(U.arch(0)), lit: A.lit.map(function (q) { return new Path2D(railway_pg(q[0])); })}; }

  // one vehicle, its rear at 0: st its sprites, a the turn of the driving wheels
  function rods(c, P, a) { var s = P.st, dx = Math.cos(a) * K.cr, dy = Math.sin(a) * K.cr, px = K.drv[1] + dx, py = -K.dr + dy, cx = px + Math.sqrt(K.rod * K.rod - (py - K.cyl) * (py - K.cyl)), ln = function (x1, y1, x2, y2, col, w) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
    ln(cx, K.cyl, 308, K.cyl, s[1], 3.4); c.fillStyle = s[2]; c.fillRect(cx - 8, K.cyl - 9, 18, 18); ln(K.drv[0] + dx, py, K.drv[2] + dx, py, s[2], 9); ln(K.drv[0] + dx, py - 0.8, K.drv[2] + dx, py - 0.8, s[1], 5.4); ln(px, py, cx, K.cyl, s[2], 7.6); ln(px, py - 0.6, cx, K.cyl - 0.6, s[0], 4);
    [6.4, 2.8].forEach(function (r, j) { c.fillStyle = s[j + 1]; c.beginPath(); K.drv.forEach(function (x) { c.moveTo(x + dx + r, py); c.arc(x + dx, py, r, 0, 7); }); if (!j) { c.moveTo(cx + 4.6, K.cyl); c.arc(cx, K.cyl, 4.6, 0, 7); } c.fill(); }); }
  function wh(c, s, x, r, a) { c.save(); c.translate(x, -r); c.rotate(a); railway_put(c, s); c.restore(); }
  function car(c, st, P, kind, a, back, n) { if (kind === 'l') { railway_put(c, back ? st.lb : st.l); K.bog.forEach(function (x) { wh(c, st.w1, x, K.br, a * K.dr / K.br); }); K.drv.forEach(function (x) { wh(c, st.w0, x, K.dr, a); }); rods(c, P, a); }
    else if (kind === 't') { railway_put(c, st.t); [30, 80, 130].forEach(function (x) { wh(c, st.w2, x, 22, a * K.dr / 22); }); railway_put(c, st.tf); }
    else if (kind === 'c') { railway_put(c, n % 2 ? st.c2 : st.c); [31, 85, K.cl - 85, K.cl - 31].forEach(function (x) { wh(c, st.w3, x, 18, a * K.dr / 18); }); railway_put(c, st.cf); }
    else railway_put(c, spr.wag[kind]); }
  function near(c, x) { var a = -0.5 + (x - N0) / (K.dr * FS), L = railway_consist(2, x, FS), r = Math.max(-40, L[L.length - 1][1] + 14 * FS), e = Math.min(W + 60, x - 16 * S), j, y, n = 8;
    // its shadow on the ballast
    if (e > r) { c.globalAlpha = dk ? 0.5 : 0.3; c.fillStyle = C.cast; c.beginPath(); for (j = 0; j <= n; j++) { y = r + (e - 20 * S - r) * j / n; if (j) c.lineTo(y, railway_ty(G, W, y) - 12 * S); else c.moveTo(y, railway_ty(G, W, y) - 12 * S); } y = railway_ty(G, W, e); c.quadraticCurveTo(e + 22 * S, y, e - 34 * S, y + 9 * S); for (j = n; j >= 0; j--) { y = r + (e - 34 * S - r) * j / n; c.lineTo(y, railway_ty(G, W, y) + 9 * S); } c.closePath(); c.fill(); c.globalAlpha = 1; }
    L.forEach(function (q, n) { if (q[1] > W + 60 || q[1] + q[2] * FS < -60) return; var m = railway_tf(G, W, q[1], q[2]); c.save(); c.transform(m[0], m[1], m[2], m[3], m[4], m[5]); car(c, spr.A, PA, q[0], a, false, n); c.restore(); }); }
  // a small train on the far line, its nose at x, running to the right (d = 1) or the left
  function far(c, st, P, list, x, d, a) { c.save(); c.translate(x, fy); c.scale(d * TS, TS); list.forEach(function (q, n) { var x0 = x + d * q[1] * TS, x1 = x0 + d * q[2] * TS; if (Math.max(x0, x1) < mx - 12 * S || Math.min(x0, x1) > W + 12 * S) return; c.save(); c.translate(q[1], 0); car(c, st, P, q[0], a, d < 0, n); c.restore(); }); c.restore(); }
  function beam(c, x, y, s, d) { if (!dk) return; c.save(); c.translate(x, y); c.scale(s * d, s); if (!spr.bg) spr.bg = railway_fill(c, {h: [0, 330, [[0, '#FFE9A8', 0.5], [0.5, '#FFE9A8', 0.14], [1, '#FFE9A8', 0]]]}); c.fillStyle = spr.bg; c.beginPath(); c.moveTo(0, -5); c.lineTo(330, -62); c.lineTo(330, 84); c.lineTo(0, 5); c.closePath(); c.fill(); c.restore(); }

  // ---- steam: each puff swells, then thins away to nothing; all of them are filled as one shape, with a lighter shape inside
  function puff(near, x, y, r, vx, vy, life) { if (puffs.length < 140) puffs.push({n: near, x: x, y: y, r: r, vx: vx, vy: vy, age: 0, life: life, a: Math.random() * 6.28, e: 0.86 + Math.random() * 0.28}); }
  var HX = [], HY = []; for (i = 0; i < 10; i++) { HX.push(Math.cos(i * 0.6283)); HY.push(Math.sin(i * 0.6283)); }
  function blob(c, x, y, r, a, e) { var j, px = [], py = [], k; for (j = 0; j < 10; j++) { k = r * (1 + 0.1 * Math.sin(j * 1.2566 + a) + 0.06 * Math.sin(j * 1.885 + a * 2)); px.push(x + HX[j] * k * e); py.push(y + HY[j] * k / e * 0.88); } c.moveTo((px[9] + px[0]) / 2, (py[9] + py[0]) / 2); for (j = 0; j < 10; j++) c.quadraticCurveTo(px[j], py[j], (px[j] + px[(j + 1) % 10]) / 2, (py[j] + py[(j + 1) % 10]) / 2); c.closePath(); }
  function smoke(c, near) { [[1, 0, 0, dk ? '#7888BC' : '#D5E3F0'], [0.8, -0.1, -0.15, dk ? '#A3B2DC' : '#FFFFFF']].forEach(function (s) { c.beginPath(); puffs.forEach(function (p) { if (p.n !== near) return; var u = p.age / p.life, r = p.r * (0.55 + 1.75 * Math.sqrt(u)) * (u > 0.5 ? 1 - railway_ease((u - 0.5) * 2) : 1) * Math.min(1, 0.4 + p.age * 5); if (r > 0.4) blob(c, p.x + s[1] * r, p.y + s[2] * r, r * s[0], p.a, p.e); }); c.globalAlpha = near ? 0.95 : 0.92; c.fillStyle = s[3]; c.fill(); }); c.globalAlpha = 1; }

  return {
    minDpr: 2,
    step: function (dt, t, f) {
      var T = t - T0; dt = Math.min(dt, 0.1); tt += dt * f.s;
      if (fin && T >= TE) { fin = false; T0 = -99; lt = 0; F = null; } else if (!fin) { lt += dt * f.s; if (lt >= LP) lt -= LP; }
      var o = pos(lt, T), k, x, ty = railway_ty, r2 = Math.random;
      // the engines' steam keeps time with their wheels: four beats to a turn
      var chuff = function (id, x, s, d, y, r, near) { var q = x == null ? null : Math.floor(x / (Math.PI * 2 * K.dr * s) * 4), w = beat[id]; beat[id] = q; if (q == null || w == null || q === w || Math.abs(q - w) > 3) return; x -= d * 66 * s; if (x > W + 30 * S || (near ? x < -30 * S : x < mx + 44 * S)) return; for (var j = 0; j < (near ? 3 : 2); j++) puff(near, x - d * (j * 0.9 + r2() * 0.5) * r, y - r2() * r * 0.4, r * (0.95 - j * 0.16 + r2() * 0.3), -d * (near ? 16 : 7) * S * (1 + j * 0.5), -(near ? 48 + r2() * 26 - j * 9 : 20 + r2() * 14 - j * 4) * S * (ph ? 0.8 : 1), (near ? 2.1 : 1.6) + r2() * 0.5); };
      chuff('g', o.g, FS, 1, ty(G, W, o.g) - 214 * FS, 13 * FS, true); chuff('r', o.r, TS, o.d, fy - 214 * TS, 15 * TS, false); chuff('f', o.f, TS, 1, fy - 214 * TS, 17 * TS, false);
      if (o.g === N0) {
        // waiting: a little steam at the chimney, then two calls on the whistle before it leaves and in the finish
        if (r2() < dt * 5) puff(true, N0 - 66 * FS + (r2() - 0.5) * 9 * FS, ty(G, W, N0) - 212 * FS, (4.4 + r2() * 2.4) * FS, (3 + 5 * Math.sin(tt * 0.8)) * S, -(36 + r2() * 12) * S * (ph ? 0.8 : 1), 1.7 + r2() * 0.8);
        x = fin ? T : lt - tg + 1.6; k = (x > 0.15 && x < 0.4) || (x > 0.65 && x < 1.35) || (fin && x > F.tw && x < F.tw + 0.5); if (k && r2() < dt * 46) puff(true, N0 - (K.len - 114) * FS + (r2() - 0.5) * 2 * S, ty(G, W, N0) - 186 * FS, 4.6 * FS, (r2() - 0.5) * 16 * S - 5 * S, -(118 + r2() * 40) * S * (ph ? 0.75 : 1), 0.95);
      }
      // steam from the cylinder as it sets off
      if (!fin && lt > tg && lt < tg + 3.4 && r2() < dt * 9) puff(true, o.g - 70 * FS, ty(G, W, o.g) - 22 * FS, 7 * FS, (34 + r2() * 30) * S, -(3 + r2() * 9) * S, 1.3);
      puffs.forEach(function (p) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; k = Math.pow(0.42, dt); p.vy *= k; p.vx *= k; }); puffs = puffs.filter(function (p) { return p.age < p.life; });
      // the signals: the arm lifts before a train may pass, and falls behind it
      var go = fin ? [F.m === 'out' && T < 2.2, T < F.tr + 0.8, T < F.t2] : [lt > tg - 1.7 && lt < tS, (lt > tL1 - 5 && lt < tL1 + 1) || (lt > tO - 2.6 && lt < tO + (sg1 - mx) / vO + 1.6), (lt > t1 - 1.6 && lt < t1 + 3.2) || (lt > tr - 1 && lt < tL2 + 1)];
      go.forEach(function (g, j) { arm[j] += Math.max(-dt * 1.7, Math.min(dt * 1.7, (g ? 1 : 0) - arm[j])); });
      // the control box drives the green train: the needle shows its speed
      k = fin ? 0 : lt < 34 ? railway_ease((lt - tg) / 4.7) * (1 - railway_ease((lt - 30) / 3)) : railway_ease((lt - 38) / 3) * (1 - railway_ease((lt - tb + 4) / 4)); if (fin) k = F.m === 'rest' ? 0 : T < TE - 1.6 ? 1 : 0;
      needle += (k - needle) * Math.min(1, dt * 2.6); lever += (k - lever) * Math.min(1, dt * 3.4); sway = Math.sin(tt * 0.9) * 0.4 + 0.22 * Math.sin(tt * 2.3) * railway_ease(Math.sin(tt * 0.44));
    },
    draw: function (ca, cb, t, f) {
      var m = ca.getTransform().a || 1; if (!spr || Math.abs(spr.m - m) > 0.01) build(m);
      var T = t - T0, o = pos(lt, T), k, j, x, y, a, c = ca, sq = G.sig ? 1 : 0; c.lineCap = c.lineJoin = 'round'; cb.lineCap = cb.lineJoin = 'round';
      // ---- the lake: glints come and go, the boat rocks
      c.fillStyle = C.lakeHi; gls.forEach(function (g) { a = Math.sin(tt * 1.1 + g[3]); if (a <= 0) return; c.globalAlpha = a * 0.85; c.fillRect(g[0] - g[2] * a * S / 2, g[1], g[2] * a * S, 1.8 * S); }); c.globalAlpha = 1;
      c.save(); c.translate(A.boat[0] + Math.sin(tt * 0.23) * 5 * S, A.boat[1] + Math.sin(tt * 1.3) * 0.7 * S); c.rotate(Math.sin(tt * 1.05) * 0.035); c.scale(A.boat[2], A.boat[2]); railway_put(c, spr.boat); c.restore();
      // ---- a thread of smoke from two of the village's chimneys
      c.fillStyle = dk ? '#8C9BCB' : '#FFFFFF'; c.globalAlpha = 0.85; A.chim.forEach(function (h, j) { c.beginPath(); for (k = 0; k <= 9; k++) { var u = k / 9; x = h[0] + (Math.sin(u * 5 - tt * 1.3 + j * 2) * 3.4 * u + u * 5) * S; y = h[1] - u * 34 * S; a = (0.9 + 5 * u * (1 - u) * (1.1 + 0.3 * Math.sin(u * 7 - tt * 1.8))) * S * (1 - u * u * 0.9); if (k) c.lineTo(x - a, y); else c.moveTo(x - a, y); } for (k = 9; k >= 0; k--) { u = k / 9; x = h[0] + (Math.sin(u * 5 - tt * 1.3 + j * 2) * 3.4 * u + u * 5) * S; y = h[1] - u * 34 * S; a = (0.9 + 5 * u * (1 - u) * (1.1 + 0.3 * Math.sin(u * 7 - tt * 1.8))) * S * (1 - u * u * 0.9); c.lineTo(x + a, y); } c.closePath(); c.fill(); }); c.globalAlpha = 1;
      // ---- the far line. A train shows only from the arch's near edge outward, and the arch's own dark falls on it
      c.save(); c.clip(spr.way);
      if (o.r != null) { x = o.d > 0 ? o.r - LS : o.r; if (x < W + 10 && x + LS > mx - 40 * S) { beam(c, o.r - o.d * 20 * TS, fy - 91 * TS, TS, o.d); far(c, spr.b, PB, RED, o.r, o.d, -0.5 + o.d * (o.r - R0) / (K.dr * TS)); } }
      if (o.f != null) { beam(c, o.f - 20 * TS, fy - 91 * TS, TS, 1); far(c, spr.d, PC, LONG, o.f, 1, (o.f - mx) / (K.dr * TS)); if (dk) { x = o.f + LONG[LONG.length - 1][1] * TS; railway_dot(c, spr.red, x, fy - 106 * TS, 9 * S, 0.8); } }
      c.restore(); smoke(c, false);
      // the light from the window and the lamp falls on it, then the dark inside the arch
      c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.5; A.lit.forEach(function (q, j) { if (!spr['l' + j]) spr['l' + j] = railway_fill(c, {v: q.slice(1)}); c.fillStyle = spr['l' + j]; c.fill(spr.lit[j]); }); c.globalAlpha = 1;
      if (!spr.gloom) spr.gloom = railway_fill(c, {h: [mx, mx + 34 * U.t, [[0, C.dark, 0.97], [0.3, C.dark, 0.84], [0.65, C.dark, 0.45], [1, C.dark, 0]]]}); c.fillStyle = spr.gloom; c.fill(spr.bore); c.restore();
      // the two far signals stand before the line
      var sig = function (j) { var q = A.sgs[j], g = arm[j + 1 - sq]; c.save(); c.translate(q[0], q[1]); c.scale(q[2], q[2]); if (j >= sq) railway_put(c, spr.post); c.translate(0, -84); c.rotate(-g * Math.PI / 4); railway_put(c, spr.arm); c.fillStyle = g > 0.5 ? C.grn : '#FF5A4C'; c.beginPath(); c.arc(-9, 0, 5, 0, 7); c.fill(); if (dk) railway_dot(c, g > 0.5 ? spr.grn : spr.red, -9, 0, 22, 0.8); c.restore(); };
      for (j = sq; j < A.sgs.length; j++) sig(j);
      // ---- the cat's tail, and the station clock at the real time
      var w = A.win; c.save(); c.translate(w[0] - 52 * w[3], w[1] + 88 * w[3]); c.scale(w[3], w[3]); a = sway; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(6, 14, 4 + a * 5, 26, 2 + a * 14, 40); c.bezierCurveTo(a * 23, 54, 6 + a * 24, 58, 14 + a * 26, 56); c.strokeStyle = C.catDk; c.lineWidth = 9; c.stroke(); c.strokeStyle = C.cat; c.lineWidth = 6.4; c.stroke();
      c.restore();
      var st = A.sta, now = new Date(), hr = (now.getHours() % 12 + now.getMinutes() / 60) / 6 * Math.PI, mn = now.getMinutes() / 30 * Math.PI; c.save(); c.translate(st[0] + 145 * st[2], st[1] - 148 * st[2]); c.scale(st[2], st[2]); c.strokeStyle = '#26324C'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(hr) * 7, -Math.cos(hr) * 7); c.moveTo(0, 0); c.lineTo(Math.sin(mn) * 10.4, -Math.cos(mn) * 10.4); c.stroke(); c.restore();
      // ---- the near line
      if (sq) sig(0);
      if (o.g != null && o.g > -30 * S && o.g - LA < W + 60) { beam(c, o.g - 20 * FS, railway_ty(G, W, o.g) - 91 * FS, FS * (ph ? 0.5 : 0.9), 1); near(c, o.g); } smoke(c, true);
      // ---- the control box
      var B = A.box, gn = G.sig ? arm[0] > 0.5 : needle > 0.15; c = cb; c.save(); c.translate(B[0], B[1]); c.scale(B[2], B[2]); c.save(); c.translate(40, 52); c.rotate(-0.838 + needle * 2.1 + Math.sin(tt * 8) * 0.03 * needle); c.strokeStyle = '#26324C'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -13.4); c.stroke(); c.restore();
      y = gn ? 60 : 36; c.fillStyle = gn ? '#45E08A' : '#FF6A58'; c.beginPath(); c.arc(134, y, 7, 0, 7); c.fill(); if (dk) railway_dot(c, gn ? spr.grn : spr.red, 134, y, 20, 0.6); c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(131.6, y - 2.6, 1.8, 0, 7); c.fill();
      c.translate(97, 56); c.rotate((-24 + lever * 48) * Math.PI / 180); railway_put(c, spr.lev); c.restore();
    },
    // the finish: every signal lifts, the red train clears the line, and the longest train on the layout comes out of the tunnel, eleven freight cars and a red caboose; then the red train rolls home
    finish: function (t) { if (fin) return; var o = pos(lt, 0), b = red(Math.max(0, lt - 0.05)), vg = (o.g - green(Math.max(0, lt - 0.05))) / 0.05, vr = b[1] === o.d ? Math.abs(o.r - b[0]) / 0.05 : 0, q = {m: 'away', g0: o.g, r0: o.r, d: o.d, rv: vr, ra: 560 * S * q0, tf: 0.8}, x;
      if (Math.abs(o.g - N0) < 0.5) q.m = 'rest'; else if (o.g > N0 && o.g - LA < W + 20 * S) { q.m = 'out'; q.gv = vg; q.ga = Math.max(0, 2 * (W + LA + 30 * S - o.g - vg * 3.6) / 12.96); } else if (o.g < N0 && o.g > -20 * S) { q.m = 'in'; q.D = Math.max(0.5, Math.min(3.6, 2 * (N0 - o.g) / Math.max(vg, 1))); q.p = Math.max(1, vg * q.D / (N0 - o.g)); }
      if (o.d > 0 ? o.r < mx - 6 * S || o.r - LS > W : o.r > W + 6 * S || o.r + LS < mx) q.r0 = null;
      else if (o.d > 0) { x = mx + 10 * S - (o.r - LS); if (x > 0) q.tf = Math.max(0.8, (-vr + Math.sqrt(vr * vr + 2 * q.ra * x)) / q.ra + 0.1); }
      else { x = o.r + LS - mx + 6 * S; q.tf = Math.max(0.7, Math.min(1.6, x / (760 * S * q0))); q.ra = Math.max(0, 2 * (x - vr * q.tf) / (q.tf * q.tf)); q.tf += 0.12; }
      q.fv = (W + LF + 20 * S - mx) / (6 - q.tf); q.tr = q.tf + (LF + 36 * S) / q.fv; q.t2 = q.tf + (sg2 - mx + LF) / q.fv + 0.1; q.tw = q.tf + 2.6; F = q; T0 = t; fin = true; }
  };
};
UIC.railway = {L: ['#1C8A60', '#0F5F45', 'rgba(255,255,255,0.88)', '#1E2C44', '#51607A', '#14764F', '#14764F', '#2A9D70', '#FFFFFF'], D: ['#1C2E62', '#0D1734', 'rgba(20,32,70,0.84)', '#EEF3FF', '#A9B8DC', '#6FDDAA', '#6FDDAA', '#35A982', '#0B1A2C']};
