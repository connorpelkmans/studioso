// -- batch theatre engines
function theatre_env(T, a, b, c, d) { if (T < a || T > d) return 0; if (T < b) return theatre_ez((T - a) / (b - a)); if (T <= c) return 1; return 1 - theatre_ez((T - c) / (d - c)); }
var theatre_gc = null;
function theatre_ctx() { return theatre_gc || (theatre_gc = document.createElement('canvas').getContext('2d')); }
// a radial glow round 0,0 with radius 1, fading out
function theatre_rg(rgb, a) { var g = theatre_ctx().createRadialGradient(0, 0, 0, 0, 0, 1); [[0, 1], [0.25, 0.62], [0.55, 0.22], [1, 0]].forEach(function (s) { g.addColorStop(s[0], 'rgba(' + rgb + ',' + (a * s[1]) + ')'); }); return g; }
function theatre_glow(c, g, x, y, r, a) { if (a <= 0.004 || r <= 0) return; c.save(); c.globalAlpha *= Math.min(1, a); c.translate(x, y); c.scale(r, r); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }
// a list of [path, colour, stroke] made ready for canvas, and drawn
function theatre_comp(list) { return list.filter(function (q) { return q[0]; }).map(function (q) { var o = q[2] && typeof q[2] === 'object' ? q[2] : {w: q[2] || 0}; return {p: new Path2D(q[0]), c: q[1], w: o.w || 0, eo: o.eo, butt: o.butt, da: o.da ? o.da.split(' ').map(Number) : null, off: o.off || 0}; }); }
function theatre_put(c, L) { for (var i = 0; i < L.length; i++) { var q = L[i]; if (q.w) { c.strokeStyle = q.c; c.lineWidth = q.w; c.lineCap = q.butt ? 'butt' : 'round'; c.lineJoin = 'round'; if (q.da) { c.setLineDash(q.da); c.lineDashOffset = q.off; } c.stroke(q.p); if (q.da) c.setLineDash([]); } else { c.fillStyle = q.c; c.fill(q.p, q.eo ? 'evenodd' : 'nonzero'); } } }
function theatre_vg(y0, y1, st) { var g = theatre_ctx().createLinearGradient(0, y0, 0, y1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }

// the stagehand: a mouse in black with a headset, on tiptoe under a ladder. Facing right, standing on (0, 0)
function theatre_crew(C, dk) {
  var fur = dk ? '#9A8168' : '#A98F76', furD = dk ? '#6F5A47' : '#836B55', pink = dk ? '#C98573' : '#DE9C88', blk = dk ? '#1C3A3E' : '#26474C', blkHi = dk ? '#3A6366' : '#4A7274', cup = dk ? '#0F0B0A' : '#26201E', L = {};
  L.back = theatre_comp([[theatre_sm([[-11, -26], [-26, -16], [-36, -30], [-50, -28], [-56, -38]]), pink, 3.6]]);
  var ra = theatre_ln([[-74, -61], [78, -55]]) + theatre_ln([[-74, -47], [78, -41]]), ru = '', k; for (k = 0; k < 9; k++) ru += theatre_ln([[-66 + k * 17, -60.6 + k * 0.67], [-66 + k * 17, -46.8 + k * 0.67]]);
  L.ladder = theatre_comp([[ru, C.woodD, 3.4], [ra, C.woodD, 5], [ra, C.woodHi, 2.6]]);
  var bd = 'M-14 -22Q-17 -44 -7 -54L10 -54Q16 -42 13 -21Q0 -15 -14 -22Z', hd = 'M-8 -69Q-7 -87 9 -88Q21 -88 26 -76Q37 -70 38 -65Q36 -58 24 -56Q8 -50 -2 -56Q-8 -61 -8 -69Z';
  L.body = theatre_comp([[theatre_c(16, -93, 11.5), furD], [theatre_c(16, -92.6, 7.4), dk ? '#A9695B' : '#C98071'], [bd, blk], ['M4 -54L10 -54Q16 -42 13 -21Q8 -18.6 3 -18Q8 -38 4 -54Z', 'rgba(14,20,20,0.3)'], [theatre_ln([[-9, -47], [-10, -28]]), blkHi, 2.6],
    [hd, fur], ['M-6 -61Q8 -55 24 -60Q34 -62 38 -65Q36 -58 24 -56Q8 -50 -2 -56Q-5 -58 -6 -61Z', furD], [theatre_c(-5, -90, 12.5), fur], [theatre_c(-5, -89.6, 8.2), pink], [theatre_c(38, -66, 3.6), pink], [theatre_rr(-6, -57, 18, 6, 3), blkHi], [theatre_e(16, -73, 3.6, 5), C.ink], [theatre_c(17.4, -75, 1.5), '#FFFFFF'], [theatre_e(28, -73, 2.6, 4), C.ink], [theatre_c(29, -74.6, 1.1), '#FFFFFF'], [theatre_c(13, -64, 3.4), 'rgba(200,80,62,0.35)'], [theatre_sm([[24, -62], [28, -59.6], [32, -61.6]]), C.ink, 1.6], [theatre_sm([[12, -80], [16, -82.4], [20, -81]]), C.ink, 1.6],
    [theatre_sm([[0, -72], [-1, -90], [11, -92], [18, -86]]), cup, 3.4], [theatre_e(0, -71, 6, 8), cup], [theatre_e(-0.6, -71, 3.4, 5), C.w[1][1]], [theatre_sm([[1, -65], [6, -57], [17, -56]]), cup, 2.4], [theatre_c(18.4, -56.4, 2.8), cup]]);
  L.arm = theatre_comp([[theatre_sm([[-1, -46], [6, -34], [17, -45]]), blkHi, 8.6], [theatre_sm([[-1, -46], [6, -34], [17, -45]]), blk, 6.4], [theatre_c(18, -47, 4.8), fur]]);
  L.leg = blk; L.legB = dk ? '#132A2D' : '#1A3338'; L.shoe = dk ? '#C08A30' : '#DDA23A'; return L; }
function theatre_leg(c, hx, hy, ph, col, shoe) { var s = Math.sin(ph), l = Math.max(0, Math.cos(ph)), fx = hx + s * 13, fy = -4 - l * 13, kx = (hx + fx) / 2 + 6 + l * 5, ky = (hy + fy) / 2 - l * 5; c.strokeStyle = col; c.lineWidth = 7.4; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo(kx, ky, fx, fy); c.stroke();
  c.save(); c.translate(fx, fy); c.rotate(0.5 - l * 0.2); c.fillStyle = shoe; c.beginPath(); c.ellipse(4, 1, 8, 4, 0, 0, 7); c.fill(); c.restore(); }
// a rose with its stem, for throwing
function theatre_thrown(C, n) { var c = [[C.cBase, C.cDeep, C.cHi], [C.cHi, C.cShade, C.sail], [C.sail, C.sailSh, C.cloud]][n]; return theatre_comp(theatre_hand([[theatre_sm([[0, 6], [3, 20], [-1, 36]]), C.leaf, 3.2], [theatre_pg([[1, 21], [9, 11], [17, 13], [10, 23]]) + theatre_pg([[1, 28], [-9, 21], [-14, 25], [-5, 32]]), C.leaf], ['M-10 6L-12 -5L-5 -9L-1 -13L6 -10L12 -5L10 5L3 11L-5 11Z', c[0]], ['M12 -5L10 5L3 11L-5 11L-10 6Q3 7 12 -5Z', c[1]], [theatre_sm([[-6, -4], [0, 2], [6, -5]]) + theatre_sm([[-2, -8], [2, -4], [4, -8]]), c[1], 2], [theatre_sm([[-9, -3], [-6, 4], [-1, 6]]), c[2], 1.8]], 0.7, n + 1)); }

ENGINES.theatre = function (A, v, dk) {
  var W = v.bw, H = v.bh, G = A.G, ph = G.ph, u = G.u, cx = G.cx, hw = G.hw, C = Object.assign({mg: '#CCC'}, theatre_C[dk ? 'D' : 'L']), TAU = Math.PI * 2, T0 = -99, END = 6.4, OFF = -99, i, k;
  // ---- made once: the painted pieces
  var va = theatre_valance(G, C), VAL = theatre_comp(va), JAB = theatre_comp(theatre_jabot(C)), JAT = va.at, SHIP = theatre_comp(theatre_ship(C)), BAG = theatre_comp(theatre_bag(C)), FISH = theatre_comp(theatre_fish(C)), HAND = theatre_crew(C, dk), ROSE = [0, 1, 2].map(function (n) { return theatre_thrown(C, n); });
  var WAVE = G.waves.map(function (w) { return theatre_comp(theatre_wave(C, w)); });
  var SKY = theatre_sky(G).map(function (q) { q.L = theatre_comp(theatre_piece(C, q)); return q; });
  var LAMP = A.lm.map(function (l) { return theatre_comp(theatre_lamp(C, C.gels[l[3]], l[4])); }), LL = H * 0.78, ls = A.ls;
  var LY = A.lm.map(function (l) { return (l[4] ? 90 : 58) * ls; }), WEDGE = new Path2D(theatre_pg([[-12 * ls, 0], [12 * ls, 0], [LL * 0.14, LL], [-LL * 0.14, LL]])), BEAM = theatre_vg(0, LL, [[0, 'rgba(255,240,205,' + 0.56 + ')'], [0.6, 'rgba(255,240,205,' + (dk ? 0.26 : 0.19) + ')'], [1, 'rgba(255,240,205,0)']]);
  var gBulb = theatre_rg('244,176,72', 1);
  var HOLE = new Path2D(theatre_e(0, 0, 1, 1.04));
  var bulbs = theatre_BULBS.map(function (b) { return [A.T[0][0] + b[0] * A.T[0][2], A.T[0][1] + b[1] * A.T[0][2]]; });
  var dust = []; for (i = 0; i < (ph ? 14 : 30); i++) dust.push([hash(i * 3 + 1), hash(i * 5 + 2), 0.6 + hash(i * 7 + 3), Math.floor(hash(i * 11) * A.lm.length)]);
  // the audience on its feet: where each one stands, how big, which colour
  var CROWD = [], cc = dk ? ['#C27A3C', '#A33A34', '#3E7F7E', '#D0A050', '#7A5638'] : ['#C8503E', '#2B7A7E', '#8C5D35', '#D99A32', '#7F3631'], sk = ['#E2B48C', '#B47C55', '#7A4F37', '#EBCBA8'];
  G.tiers.forEach(function (q, j) { for (k = 0; k < (ph ? 13 : 23); k++) { var s = (ph ? 0.6 : 0.92) * (2 * (k + 0.5) / (ph ? 13 : 23) - 1), z = theatre_hs(s, 1.03), p = theatre_pr(G, z[0], z[1], q[1] + 0.055); if (Math.abs(p[0] - cx) < hw) CROWD.push([p[0], p[1], G.f / z[1] * 0.024, (k * 7 + j * 3) % 5, (k * 5 + j) % 4, hash(k * 3 + j * 31) * 6]); } });
  [2, 1.62, 1.34].forEach(function (Z, j) { var n = ph ? 7 : 12, xm = Math.min(0.88 * Math.sqrt(1 - Math.pow((Z - 1.05) / 1.44, 2)), hw * 0.94 * Z / G.f); for (k = 0; k < n; k++) { var x = xm * (2 * (k + 0.5) / n - 1), p = theatre_pr(G, x, Math.sqrt(Z * Z - x * x * 0.3), -0.27 - j * 0.025); CROWD.push([p[0], p[1], G.f / Z * 0.03, (k * 3 + j) % 5, (k * 7 + j * 2) % 4, hash(k * 5 + j * 17) * 6]); } });
  // roses and confetti: each with its own path
  var ROS = []; for (i = 0; i < (ph ? 11 : 18); i++) { var c0 = CROWD[Math.floor(hash(i * 9 + 4) * CROWD.length)]; ROS.push({x: c0[0], y: c0[1], d: 2.95 + hash(i + 70) * 1.35, l: 1.15 + hash(i * 3 + 9) * 0.45, tx: W * (0.13 + 0.7 * ((i * 0.618 + 0.21) % 1)), ty: H * lerp(ph ? 0.8 : 0.912, 0.985, hash(i * 7 + 5)), r: (hash(i * 13) - 0.5) * 9, a: 1.2 + hash(i * 5) * 0.7 * (hash(i) < 0.5 ? -1 : 1), n: i % 3, s: lerp(0.85, 1.25, hash(i * 7 + 5)) * u * 1.1}); }
  ROS.sort(function (a, b) { return a.ty - b.ty; });
  var CONF = []; for (i = 0; i < (ph ? 64 : 120); i++) CONF.push({x: hash(i * 3 + 100) * W, d: 2.55 + hash(i * 7 + 11) * 2.1, vy: H * (0.26 + 0.16 * hash(i * 11 + 3)), s: (6.5 + 6 * hash(i * 13 + 1)) * u, c: i % 4, w: 1.4 + hash(i * 17) * 2.4, p: hash(i * 19) * 6, k: i % 4 === 3 ? 1 : 0});
  var cols = [C.trim, C.stripe, C.w[2][1], C.sail], SCRAP = new Path2D('M-0.7 -0.5L0.8 -0.3L0.1 0.8Z');
  var hT = 5, fishT = 3.5, fishN = 0, hidden = false;

  var fillPts = function (c, a, b, col) { c.fillStyle = col; c.beginPath(); a.forEach(function (s) { trace(c, s[0], 0); trace(c, s[1].slice().reverse(), 1); c.closePath(); }); c.fill(); };
  function trace(c, p, on) { var n = p.length; if (on) c.lineTo(p[0][0], p[0][1]); else c.moveTo(p[0][0], p[0][1]); for (var i = 1; i < n - 1; i++) { var a = p[i], b = p[i + 1]; if (i === n - 2) c.quadraticCurveTo(a[0], a[1], b[0], b[1]); else c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } }
  var line = function (c, a, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); a.forEach(function (p) { trace(c, p, 0); }); c.stroke(); };
  function at(c, L, x, y, s, r, sy) { c.save(); c.translate(x, y); if (r) c.rotate(r); c.scale(s, s * (sy || 1)); theatre_put(c, L); c.restore(); }
  function curtain(c, s, cl, t) { var q = theatre_curtain(G, s, cl, t, 5 * u); fillPts(c, q.base, 0, C.cBase); fillPts(c, q.shade, 0, C.cShade); line(c, q.deep, C.cDeep, (ph ? 4 : 5) * u * (1 + cl * 0.5)); fillPts(c, q.light, 0, C.cLight); line(c, q.hi, C.cHi, 2.6 * u * (1 + cl * 0.5)); line(c, [q.edge], C.fringeD, 8 * u); line(c, [q.edge], C.fringe, 5 * u);
    if (cl < 0.12) { c.save(); c.globalAlpha *= 1 - cl / 0.12; if (!TIE[s]) { var q0 = theatre_curtain(G, s, 0, 0, 0); TIE[s] = {L: theatre_comp(theatre_tie(G, q0, s, C)), x: q0.tie[0]}; } c.translate(q.tie[0] - TIE[s].x, 0); theatre_put(c, TIE[s].L); c.restore(); } }
  var TIE = {};
  function fly(t, d, l) { return theatre_ez((t - d) / l); }
  // how far through the show we are, as one set of numbers
  function show(T, t) {
    var s = {c: 0, dim: 0, sw: 0, shx: 0, shy: 0, shr: 0, up: 0, on: T >= 0 && T < END, crowd: 0, lum: 0}; if (!s.on) return s;
    s.c = T < 1.7 ? fly(T, 0.05, 1.05) : 1 - fly(T, 2.36, 0.95);
    s.dim = T < 2.3 ? fly(T, 0.1, 0.8) : lerp(1, dk ? 0.08 : 0.1, fly(T, 2.34, 0.45)) * (1 - fly(T, 4.7, 1.2));
    s.sw = theatre_env(T, 2.2, 3.4, 4.3, 6.1); s.up = T < 1.9 ? fly(T, 0.1, 1) : 1 - fly(T, 2.6, 1.3); s.crowd = theatre_env(T, 2.2, 2.5, 5.3, 6.2);
    s.lum = theatre_env(T, 2.3, 2.9, 4.8, 6.1);
    if (T < 2.2) { var a = Math.max(0, (T - 0.1) / 1.25); s.shx = a * a * (cx + 330 * u); s.shr = Math.sin(Math.min(1, a) * Math.PI) * -0.05; if (a > 1.02) s.shx = OFF; }
    else { var b = Math.max(0, Math.min(1, (T - 2.3) / 2.7)); s.shx = -(cx + 330 * u) * Math.pow(1 - b, 2.5); s.shr = -0.16 * theatre_env(T, 2.5, 3.5, 3.9, 4.5) + 0.07 * theatre_env(T, 4.2, 4.8, 4.9, 5.7); }
    s.shy = -52 * u * theatre_env(T, 2.4, 3.8, 4.1, 5.6); return s; }

  return {
    step: function (dt, t) { if (t > fishT + 1.7) { fishT = t + 6 + 5 * hash(t); fishN++; } if (t > hT + 14) { hT = t + 13 + 6 * hash(t * 1.3); hidden = false; } },
    draw: function (ca, cb, t, f) {
      var T = t - T0, S = show(T, t), n, k, x, y;
      // ==== behind the props: the house on its feet, the curtains, the swags
      if (S.crowd > 0) { ca.save(); ca.globalAlpha = S.crowd; ca.lineCap = 'round';
        for (n = 0; n < 5; n++) { ca.strokeStyle = cc[n]; [0, 1].forEach(function (big) { ca.lineWidth = (big ? 9 : 6) * u; ca.beginPath(); CROWD.forEach(function (p) { if (p[3] !== n || (p[2] > 6.4 * u) !== !!big) return; var j = Math.abs(Math.sin(T * 6.4 + p[5])) * p[2] * 0.8 * S.crowd, r = p[2]; ca.moveTo(p[0], p[1] - j + r * 1.7); ca.lineTo(p[0], p[1] - j + r * 2.6); }); ca.stroke();
          ca.lineWidth = (big ? 3.8 : 2.7) * u; ca.beginPath(); CROWD.forEach(function (p) { if (p[3] !== n || (p[2] > 6.4 * u) !== !!big) return; var j = Math.abs(Math.sin(T * 6.4 + p[5])) * p[2] * 0.8 * S.crowd, r = p[2], w = Math.sin(T * 9 + p[5]) * r * 0.5; ca.moveTo(p[0] - r * 0.9, p[1] - j + r * 1.5); ca.lineTo(p[0] - r * 1.7 + w, p[1] - j - r * 1.3); ca.moveTo(p[0] + r * 0.9, p[1] - j + r * 1.5); ca.lineTo(p[0] + r * 1.7 + w, p[1] - j - r * 1.3); }); ca.stroke(); }); }
        for (n = 0; n < 4; n++) { ca.fillStyle = sk[n]; ca.beginPath(); CROWD.forEach(function (p) { if (p[4] !== n) return; var j = Math.abs(Math.sin(T * 6.4 + p[5])) * p[2] * 0.8 * S.crowd; ca.moveTo(p[0] + p[2], p[1] - j); ca.arc(p[0], p[1] - j, p[2], 0, TAU); }); ca.fill(); }
        ca.restore(); }
      curtain(ca, -1, S.c, t); curtain(ca, 1, S.c, t); theatre_put(ca, VAL); JAT.forEach(function (j) { at(ca, JAB, j[0], j[1], j[2], j[3] * Math.PI / 180); });
      // what hangs from the flies, each on its ropes
      SKY.forEach(function (q) { var a = Math.sin(t * 0.7 + q.n * 1.9) * 0.012 * (1 + S.lum), dy = Math.sin(t * 0.5 + q.n * 2.3) * 4 * u - S.up * (q.y + 130 * u), x0 = q.x; ca.save(); ca.translate(x0, -60); ca.rotate(a); ca.translate(0, q.y + 60 + dy);
        ca.strokeStyle = C.hempD; ca.lineWidth = 2.6 * u; ca.beginPath(); q.r0.forEach(function (r) { ca.moveTo(r[0] * q.s, -q.y - dy - 60); ca.lineTo(r[0] * q.s, r[1] * q.s); }); ca.stroke();
        if (q.a) ca.rotate(q.a * Math.PI / 180); ca.scale(q.s, q.s); theatre_put(ca, q.L); ca.restore(); });
      // the sandbags, one up as the other goes down
      G.bags.forEach(function (b, n) { var o = theatre_ez(0.5 + 0.9 * Math.sin(t * 0.22 + 0.6 + (n % 2) * Math.PI)) * 46 * u - 23 * u + S.c * (n % 2 ? -60 : 60) * u, sw = Math.sin(t * 0.9 + n * 2) * 0.01; ca.save(); ca.translate(b[0], -20); ca.rotate(sw); ca.translate(0, b[1] + 20 + o); line(ca, [[[0, -b[1] - o - 20], [0, -20], [0, 0]]], C.hempD, 5 * u); line(ca, [[[-u, -b[1] - o - 20], [-u, -20], [-u, 0]]], C.hemp, 2.4 * u); ca.translate(0, 8 * u); ca.scale(b[2] * u, b[2] * u); theatre_put(ca, BAG); ca.restore(); });
      // ==== the painted sea, with the ship between its rows
      var wx = function (n) { return cx + [0, -16, 12][n] * u + Math.sin(t * 0.55 + n * 2.1) * 13 * u + Math.sin(T * 2.3 + n * 2) * 30 * u * S.sw; }, wy = function (n) { return G.waves[n].y + Math.sin(t * 1.1 + n * 1.7) * 3 * u + (Math.sin(T * 3.1 + n * 1.9) * 8 - [16, 10, 4][n]) * u * S.sw; };
      var wave = function (n) { var y = wy(n), b = G.waves[n].base - G.waves[n].y, k = 1 + 0.6 * S.sw * (0.8 + 0.2 * Math.sin(T * 3 + n)); ca.save(); ca.translate(wx(n), y + b - (y - G.waves[n].y)); ca.scale(1, k); ca.translate(0, -b); theatre_put(ca, WAVE[n]); ca.restore(); };
      wave(0);
      var leap = function (x, y0, q, h, l, s) { if (q <= 0 || q >= 1) return; var y = y0 - Math.sin(Math.PI * q) * h, a = Math.atan2(-Math.cos(Math.PI * q) * h * Math.PI, l); line(ca, [[[x + (q - 0.5) * l, y], [x + (q - 0.5) * l * 0.7, y0], [x + (q - 0.5) * l * 0.4, y0 + 60 * u]]], C.ply, 4 * u); at(ca, FISH, x + (q - 0.5) * l, y, s, a); };
      if (S.on) { leap(cx + hw * 0.66, G.waves[1].y + 30 * u, (T - 3.1) / 1.2, 150 * u, 190 * u, u * 1.1); leap(cx - hw * 0.62, G.waves[1].y + 30 * u, (T - 3.75) / 1.2, 130 * u, 160 * u, u * 0.95); }
      if (S.shx !== OFF) { x = G.ship[0] + S.shx; y = G.ship[1] + Math.sin(t * 1.1) * 3.4 * u + S.shy; ca.save(); ca.translate(x, y); ca.rotate(-0.026 + Math.sin(t * 0.9) * 0.022 + S.shr); ca.scale(G.ship[2], G.ship[2]); theatre_put(ca, SHIP);
        theatre_FLAGS.forEach(function (fl, n) { var p = theatre_flag(fl, t * (1 + 0) + n * 1.3 + 0.6); ca.beginPath(); p.forEach(function (q, i) { if (i) ca.lineTo(q[0], q[1]); else ca.moveTo(q[0], q[1]); }); ca.closePath(); ca.fillStyle = n === 1 ? C.trim : C.stripe; ca.fill(); }); ca.restore(); }
      if (!S.on || fishT < T0) leap(fishN % 2 ? cx + hw * 0.72 : cx - hw * 0.66, G.waves[1].y + 30 * u, (t - fishT) / 1.6, 104 * u, 150 * u, u * 0.9);
      wave(1); if (S.on) leap(cx + hw * 0.1, G.waves[2].y + 34 * u, (T - 3.4) / 1.15, 118 * u, 200 * u, u * 1.05); wave(2);
      // the stagehand, tiptoeing past with a ladder
      var hq = (t - hT) / 13; if (hq > 0 && hq < 1 && !hidden) { var ha = S.on ? 1 - S.dim : 1, st = t * 6.2, hs = u * (ph ? 0.98 : 1.12); if (S.on && S.dim > 0.98) hidden = true; ca.save(); ca.globalAlpha = ha; ca.translate(lerp(-120 * u, W + 120 * u, hq) + Math.sin(st * 2) * 1.6 * u, H * (ph ? 0.878 : 0.945)); ca.fillStyle = C.shadow; ca.beginPath(); ca.ellipse(0, 1, 34 * u, 4.4 * u, 0, 0, 7); ca.fill(); ca.scale(hs, hs); var bo = -Math.abs(Math.sin(st)) * 3; ca.save(); ca.translate(0, bo); theatre_put(ca, HAND.back); ca.restore(); theatre_leg(ca, 4, -23 + bo, st + Math.PI, HAND.legB, HAND.shoe); ca.save(); ca.translate(0, bo); theatre_put(ca, HAND.ladder); ca.restore(); theatre_leg(ca, -4, -23 + bo, st, HAND.leg, HAND.shoe); ca.save(); ca.translate(0, bo); theatre_put(ca, HAND.body); theatre_put(ca, HAND.arm); ca.restore(); ca.restore(); }
      // ==== over everything: the lights
      var M = [cx, H * (ph ? 0.4 : 0.44)], sp = [], rot = [], R = H * (ph ? 0.12 : 0.165);
      if (S.on && T > 0.35) { var am = 1 - theatre_ez((T - 1.55) / 0.72), tr = theatre_ez((T - 2.4) / 0.7); [0, 1].forEach(function (n) { var a = T * 3.4 + n * Math.PI, sx = M[0] + Math.sin(a) * hw * 0.9 * am, sy = M[1] + Math.sin(a * 2 + 0.6) * H * 0.13 * am; if (S.shx !== OFF) { sx = lerp(sx, G.ship[0] + S.shx * 0.6 + 30 * u, tr); sy = lerp(sy, G.ship[1] - 190 * u + S.shy, tr); } sp.push([sx, sy, R * (1 + 0.6 * tr)]); }); }
      A.lm.forEach(function (l, n) { var j = G.spots.indexOf(n), a = l[2] * Math.PI / 180; if (j >= 0) { a += Math.sin(t * 0.37 + j * 2.4) * 0.07; if (sp[j]) { var a2 = -Math.atan2(sp[j][0] - l[0], sp[j][1] - l[1]), m = theatre_env(T, 0.35, 0.8, 5.2, 6.2); a = lerp(a, a2, m); } at(ca, LAMP[n], l[0], l[1], ls, a); } rot[n] = a; });
      if (S.dim > 0.005) { cb.save(); cb.globalAlpha = S.dim; cb.fillStyle = dk ? 'rgba(12,6,3,0.78)' : 'rgba(38,16,8,0.72)'; cb.fillRect(-5, -5, W + 10, H + 10); cb.globalAlpha = 1; cb.globalCompositeOperation = 'destination-out'; var ho = theatre_ez((T - 0.4) / 0.4); sp.forEach(function (p) { cb.save(); cb.globalAlpha = ho; cb.translate(p[0], p[1]); cb.scale(p[2], p[2]); cb.fillStyle = '#000'; cb.fill(HOLE); cb.restore(); }); cb.restore(); }
      cb.save(); A.lm.forEach(function (l, n) { var a = rot[n], ox = l[0] - Math.sin(a) * LY[n], oy = l[1] + Math.cos(a) * LY[n], j = G.spots.indexOf(n), al = j >= 0 ? 0.62 : 0; if (S.on) al = j >= 0 ? lerp(al, dk ? 0.8 : 0.7, Math.min(1, S.dim * 1.2)) * (1 - (dk ? 0.15 : 0.3) * S.lum) : lerp(al * (1 - Math.min(1, S.dim * 1.2) * (T < 2.3 ? 1 : 0)), dk ? 0.72 : 0.55, S.lum); if (al <= 0.01) return;
        cb.save(); cb.translate(ox, oy); cb.rotate(a); cb.globalAlpha = Math.min(1, al); cb.fillStyle = BEAM; if (j >= 0 && sp[j] && S.dim > 0.35) { var ds = Math.hypot(sp[j][0] - ox, sp[j][1] - oy), r = sp[j][2] * 0.94; cb.beginPath(); cb.moveTo(-13 * ls, 0); cb.lineTo(13 * ls, 0); cb.lineTo(r, ds); cb.arc(0, ds, r, 0, Math.PI); cb.closePath(); cb.fill(); } else cb.fill(WEDGE); cb.restore(); }); cb.restore();
      // dust turning in the beams
      if (S.dim < 0.9) { cb.fillStyle = C.lens; dust.forEach(function (d, i) { var l = A.lm[d[3]], a = rot[d[3]], q = (d[1] + t * 0.012 * d[2]) % 1, r = (d[0] - 0.5 + 0.06 * Math.sin(t * 0.4 + i)) * 0.26, L = 80 * u + q * H * 0.6, x = l[0] - Math.sin(a) * L + Math.cos(a) * r * L, y = l[1] + Math.cos(a) * L + Math.sin(a) * r * L; cb.globalAlpha = (dk ? 0.6 : 0.8) * Math.sin(Math.PI * q) * (0.5 + 0.5 * Math.sin(t * 1.4 + i * 1.7)) * (1 - S.dim); cb.beginPath(); cb.arc(x, y, (0.9 + d[2] * 0.9) * u, 0, 7); cb.fill(); }); cb.globalAlpha = 1; }
      // the bulbs round the mirror: the one real glow, at night only; one bulb with a loose wire
      if (dk) { cb.save(); cb.globalCompositeOperation = 'lighter'; bulbs.forEach(function (b, i) { if (i === theatre_DEAD || i === theatre_GONE) return; var w = 0.86 + 0.14 * Math.sin(t * 1.1 - i * 0.9), fk = i === 6 && Math.sin(t * 1.7) > 0.9 ? 0.3 + 0.5 * hash(Math.floor(t * 18)) : 1; theatre_glow(cb, gBulb, b[0], b[1], 40 * A.T[0][2], w * fk * 0.62); }); cb.restore(); }
      // ==== flowers from the house, and paper from the flies
      if (S.on && T > 2.5) { var out = 1 - theatre_ez((T - 5.6) / 0.75);
        CONF.forEach(function (p) { var q = T - p.d; if (q < 0) return; var y = -14 + p.vy * q, x = p.x + Math.sin(q * p.w + p.p) * 26 * u; if (y > H + 10) return; cb.save(); cb.globalAlpha = out; cb.translate(x, y); cb.rotate(q * p.w + p.p); cb.scale(1, Math.cos(q * p.w * 2.6 + p.p)); cb.fillStyle = cols[p.c]; if (p.k) { cb.scale(p.s * 1.15, p.s * 1.15); cb.fill(SCRAP); } else cb.fillRect(-p.s * 0.5, -p.s * 0.8, p.s, p.s * 1.6); cb.restore(); });
        ROS.forEach(function (r) { var q = (T - r.d) / r.l; if (q <= 0) return; var g = Math.min(1, q), z = g * g, x = lerp(r.x, r.tx, g), y = lerp(r.y, r.ty, z) - Math.sin(Math.PI * Math.pow(g, 0.8)) * H * 0.2, s = r.s * lerp(0.24, 1, z), a = r.r * (1 - g) + r.a; if (q > 1) { var bq = Math.min(1, (q - 1) * r.l / 0.28); y -= Math.sin(Math.PI * bq) * 12 * u; } cb.save(); cb.globalAlpha = Math.min(1, q * 6) * out; at(cb, ROSE[r.n], x, y, s, a); cb.restore(); }); }
    },
    finish: function (t) { T0 = t; if (t < hT) hT = Math.max(hT, t + END + 2); if (t < fishT) fishT = Math.max(fishT, t + END + 1); }
  };
};
UIC.theatre = {L: ['#A8252D', '#661421', 'rgba(251,244,228,0.9)', '#2B1A13', '#6B5140', '#A8252D', '#A8252D', '#1C6068', '#FFFFFF'], D: ['#4B2B1C', '#1D110C', 'rgba(34,20,14,0.86)', '#F6E9CF', '#C6AB8B', '#E0AC58', '#E0AC58', '#D2553F', '#22140D']};
