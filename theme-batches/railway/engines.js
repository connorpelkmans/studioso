// -- batch railway engines
function railway_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function railway_env(T, a, b, c, d) { if (T < a || T > d) return 0; if (T < b) return railway_ease((T - a) / (b - a)); if (T <= c) return 1; return 1 - railway_ease((T - c) / (d - c)); }
// how far something has gone t seconds after setting off, speeding up by a until it does v
function railway_ramp(t, v, a) { if (t <= 0) return 0; var q = v / a; return t < q ? a * t * t / 2 : v * q / 2 + v * (t - q); }
// a list of parts (scenes.js) painted on a canvas
function railway_cv(c, L) { L.forEach(function (p) { var f = p.s || p.f, a, g; if (typeof f !== 'string') { a = f.v || f.h || f.r; g = f.r ? c.createRadialGradient(a[0], a[1], 0, a[0], a[1], a[2]) : f.v ? c.createLinearGradient(0, a[0], 0, a[1]) : c.createLinearGradient(a[0], 0, a[1], 0); a[a.length - 1].forEach(function (s) { g.addColorStop(s[0], s[2] == null ? s[1] : rgba(s[1], s[2])); }); f = g; }
  c.globalAlpha = p.o == null ? 1 : p.o; if (p.s) { c.strokeStyle = f; c.lineWidth = p.w; c.stroke(new Path2D(p.d)); } else { c.fillStyle = f; c.fill(new Path2D(p.d)); } }); c.globalAlpha = 1; }
// parts painted once into a canvas of their own: b = its box in the parts' units [x, y, w, h], k = pixels per unit
function railway_spr(b, k, L) { var cv = document.createElement('canvas'), c; cv.width = Math.max(1, Math.ceil(b[2] * k)); cv.height = Math.max(1, Math.ceil(b[3] * k)); c = cv.getContext('2d'); c.scale(k, k); c.translate(-b[0], -b[1]); c.lineCap = c.lineJoin = 'round'; railway_cv(c, L); return {cv: cv, b: b}; }
function railway_put(c, s) { c.drawImage(s.cv, s.b[0], s.b[1], s.b[2], s.b[3]); }
// a soft round glow, 1 in radius
function railway_glow(c, col) { var cv = document.createElement('canvas'), o, g; cv.width = cv.height = 96; o = cv.getContext('2d'); g = o.createRadialGradient(48, 48, 0, 48, 48, 48); g.addColorStop(0, rgba(col, 1)); g.addColorStop(0.35, rgba(col, 0.42)); g.addColorStop(1, rgba(col, 0)); o.fillStyle = g; o.fillRect(0, 0, 96, 96); return cv; }
function railway_dot(c, g, x, y, r, a) { if (a > 0.004) { c.globalAlpha = Math.min(1, a); c.drawImage(g, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; } }

ENGINES.railway = function (A, v, dk) {
  var W = v.bw, G = A.G, S = A.S, ph = A.ph, K = railway_LK, C = railway_C[dk ? 'D' : 'L'], ls = A.ls, i, FS = G.fs, TS = G.ts, dkY = G.deck, LP = 46, TE = 6;
  var PA = C.lco, PB = railway_mx(C.lco, C.lco2), QA = C.coach, QB = railway_mx(C.coach, C.coach2), cars = ph ? 1 : 2, N0 = G.nose, tun = A.tunnel[0] + A.tunnel[1] * 0.2;
  var lenOf = function (n, s) { return (K.len + 6 + K.tl - 6 + n * (K.cl + 14)) * s; }, LA = lenOf(2, FS), LS = lenOf(2, TS), out = W + LA + 80 * S - N0;
  var lt = 0, T0 = -99, x0A = N0, held = false, puffs = [], sparks = [], bursts = [], spr = null, tt = 0, cars1 = {}, steam = [], nextSteam = 0, chuffA = 0, chuffB = 0, chuffC = 0, wheel = 0, lastT = -99, lv = 0, whist = 0, fz = 0;
  var P2 = function (d) { return new Path2D(d); };
  var pGate = railway_gate(C), pLever = railway_lever(C), pArm = railway_sigArm(C), pPuff = P2(railway_c(-0.52, 0.12, 0.56) + railway_c(0.5, 0.16, 0.52) + railway_c(0, -0.26, 0.68) + railway_c(0.05, 0.36, 0.5)), pPuffHi = P2(railway_c(-0.42, 0, 0.4) + railway_c(0.1, -0.4, 0.46)), star = P2(b1_star4(0, 0, 1));
  var motes = []; for (i = 0; i < (ph ? 14 : 30); i++) motes.push([hash(i + 3), hash(i + 41), 0.7 + hash(i + 77) * 1.3, hash(i + 5) * 6.28]);
  var gls = []; for (i = 0; i < (ph ? 7 : 14); i++) { var ga = hash(i + 11) * 6.28, gr = Math.sqrt(0.08 + hash(i + 19) * 0.7); gls.push([A.lake[0] + Math.cos(ga) * A.lake[2] * gr, A.lake[1] + 6 * S + Math.sin(ga) * A.lake[3] * gr * 0.8, 10 + hash(i) * 16, hash(i + 2) * 6.28]); }
  var FW = dk ? ['#FF6B5E', '#FFC93F', '#4FE0B0', '#7FB8FF', '#FF8FC0', '#FFFFFF'] : ['#F2412E', '#FFC21F', '#12A578', '#2F6FE0', '#EC3F8C', '#FFF3C4'];
  function build(m) { var kf = Math.min(3, FS * m), kt = Math.min(2, TS * m * 1.5), w = function (r, n, cr, P, q, k) { return railway_spr([-r - 1, -r - 1, r * 2 + 2, r * 2 + 2], k, railway_wheel(r, n, cr, P.st || ['#FFFFFF', dk ? '#98A4C8' : '#CBD5DF', dk ? '#5C668E' : '#8995A5'], P.r || ['#8D98AC', '#5A6480', '#343A4C'], P.k[3].length > 1 ? P.k[3] : P.k)); };
    var set = function (P, Q, k) { return {k: k, l: railway_spr([-20, -218, 446, 220], k, railway_loco(P, dk)), t: railway_spr([-20, -182, 200, 182], k, railway_tender(P, dk)), tf: railway_spr([-6, -72, 170, 60], k, railway_tenderFront(P)), c: railway_spr([-18, -180, 356, 182], k, railway_coach(Q, dk, 0)), cf: railway_spr([-6, -60, 340, 50], k, railway_coachFront(Q)),
      w0: w(K.dr, 14, K.cr, P, 0, k), w1: w(K.br, 8, 0, P, 0, k), w2: w(22, 9, 0, P, 0, k), w3: w(18, 0, 0, Q, 1, k)}; };
    spr = {m: m, A: set(PA, QA, kf), a: set(PA, QA, kt), b: set(PB, QB, kt), gun: railway_glow(0, '#FFD27A'), wht: railway_glow(0, '#FFF4C8'), red: railway_glow(0, '#FF5A4C'), grn: railway_glow(0, '#45F090'), clk: 0};
    spr.beam = {h: [0, 330, [[0, '#FFE9A8', dk ? 0.62 : 0], [1, '#FFE9A8', 0]]]};
    FW.forEach(function (c, j) { spr['f' + j] = railway_glow(0, c); }); }
  // where the trains are. Near: N0 at rest, off to the right, home again from the left. Far: red goes right, green comes left
  function front(l) { if (l < 6) return N0; if (l < 26) return N0 + railway_ramp(l - 6, 215 * S, 46 * S); return N0 - railway_ramp(LP - l, 230 * S, 60 * S); }
  var stopB = G.sta[0] + 200 * G.sta[1] + (ph ? 0 : 60 * S), vB = 58 * S, dB = stopB - G.nose2, tB = 2 * dB / vB;
  function red(l) { if (l < tB) return G.nose2 + vB * l - vB * vB / (4 * dB) * l * l; if (l < tB + 4) return stopB; if (l < 32) return stopB + railway_ramp(l - tB - 4, 90 * S, 26 * S); return G.nose2 - vB * (LP - l); }
  function green(l) { return W + 20 * S - railway_ramp(l - 20, 96 * S, 200 * S); }
  // one train: st its sprites, x its nose; dir -1 runs to the left. ang its wheels' turn
  function rods(c, P, a) { var s = P.st, dx = Math.cos(a) * K.cr, dy = Math.sin(a) * K.cr, px = K.drv[1] + dx, py = -K.dr + dy, cx = px + Math.sqrt(K.rod * K.rod - (py - K.cyl) * (py - K.cyl)), ln = function (x1, y1, x2, y2, col, w) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
    ln(cx, K.cyl, 308, K.cyl, s[1], 3.4); c.fillStyle = s[2]; c.fillRect(cx - 8, K.cyl - 9, 18, 18); ln(K.drv[0] + dx, py, K.drv[2] + dx, py, s[2], 9); ln(K.drv[0] + dx, py - 0.8, K.drv[2] + dx, py - 0.8, s[1], 5.4); ln(px, py, cx, K.cyl, s[2], 7.6); ln(px, py - 0.6, cx, K.cyl - 0.6, s[0], 4);
    [6.4, 2.8].forEach(function (r, j) { c.fillStyle = s[j + 1]; c.beginPath(); K.drv.forEach(function (x) { c.moveTo(x + dx + r, py); c.arc(x + dx, py, r, 0, 7); }); if (!j) { c.moveTo(cx + 4.6, K.cyl); c.arc(cx, K.cyl, 4.6, 0, 7); } c.fill(); }); }
  function wh(c, s, x, r, a) { c.save(); c.translate(x, -r); c.rotate(a); railway_put(c, s); c.restore(); }
  function car(c, st, P, kind, a) { if (kind === 'l') { railway_put(c, st.l); K.bog.forEach(function (x) { wh(c, st.w1, x, K.br, a * K.dr / K.br); }); K.drv.forEach(function (x) { wh(c, st.w0, x, K.dr, a); }); rods(c, P, a); }
    else if (kind === 't') { railway_put(c, st.t); [30, 80, 130].forEach(function (x) { wh(c, st.w2, x, 22, a * K.dr / 22); }); railway_put(c, st.tf); }
    else { railway_put(c, st.c); [31, 85, K.cl - 85, K.cl - 31].forEach(function (x) { wh(c, st.w3, x, 18, a * K.dr / 18); }); railway_put(c, st.cf); } }
  function near(c, x) { var a = -0.5 + (x - N0) / (K.dr * FS); railway_consist(2, x, FS).forEach(function (q) { if (q[1] > W + 60 || q[1] + q[2] * FS < -60) return; var m = railway_tf(G, W, q[1], q[2]); c.save(); c.transform(m[0], m[1], m[2], m[3], m[4], m[5]); car(c, spr.A, PA, q[0], a); c.restore(); }); }
  function far(c, st, P, x, y, dir, a) { c.save(); c.translate(x, y); c.scale(dir, 1); railway_consist(2, 0, TS).forEach(function (q) { c.save(); c.translate(q[1], 0); c.scale(TS, TS); car(c, st, P, q[0], a); c.restore(); }); c.restore(); }
  function beam(c, x, y, s, dir) { if (!dk) return; c.save(); c.translate(x, y); c.scale(s * dir, s); if (!spr.bg) { spr.bg = c.createLinearGradient(0, 0, 330, 0); spr.bg.addColorStop(0, 'rgba(255,233,168,0.62)'); spr.bg.addColorStop(1, 'rgba(255,233,168,0)'); } c.fillStyle = spr.bg; c.beginPath(); c.moveTo(0, -5); c.lineTo(330, -62); c.lineTo(330, 84); c.lineTo(0, 5); c.closePath(); c.fill(); c.restore(); }
  function puff(x, y, r, vx, vy, life) { if (puffs.length < 70) puffs.push({x: x, y: y, r: r, vx: vx, vy: vy, age: 0, life: life, rot: Math.random() * 6}); }
  function nowPos(t) { var T = t - T0, o = {T: T, A: null, g: null, r: null}, on = T >= 0 && T < TE;
    if (!on) { o.A = front(lt); if (lt > 20 && lt < 40) o.g = green(lt); o.r = red(lt); return o; }
    // the finish: what's out clears the line, the two race, the green one rolls home
    if (T > 3.7) o.A = N0 - railway_ramp(TE - T, 1000 * S, 660 * S); else if (held) o.A = x0A + railway_ramp(T, 1050 * S, 1000 * S);
    if (T < 0.95) { if (fz.r != null) o.r = fz.r + railway_ramp(T, 1500 * S, 1700 * S); if (fz.g != null) o.g = fz.g - railway_ramp(T, 1500 * S, 1700 * S); }
    else { var D = W - tun + LS + 60 * S, u = (T - 0.95) / 3.25, q = D * (0.8 * u + 0.2 * u * u * u); if (u < 1) { o.r = tun + q; o.g2 = tun + q - (ph ? 42 : 118) * S + railway_ease((T - 2) / 1.8) * (ph ? 70 : 230) * S; } else o.r = G.nose2 - vB * (TE - T) - (G.nose2 - tun - vB * (TE - 4.2)) * Math.pow((TE - T) / (TE - 4.2), 2); }
    return o; }
  return {
    minDpr: 2,
    step: function (dt, t, f) {
      tt += dt * f.s; var T = t - T0, fin = T >= 0 && T < TE, k; if (!fin) { lt += dt * f.s; if (T0 > -50 && T >= TE) { T0 = -99; lt = 0; } if (lt >= LP) lt -= LP; }
      var o = nowPos(t);
      // smoke keeps time with the wheels: four beats to a turn
      var beat = function (x, s, last, y, r, dir) { var q = Math.floor(x / (Math.PI * 2 * K.dr * s) * 2); if (q !== last && last !== null && Math.abs(q - last) < 9) puff(x - dir * 62 * s, y, r, -dir * 8 * S, -(26 + Math.random() * 10) * S * (r > 9 * S ? 1.6 : 0.7), r > 9 * S ? 2.6 : 1.7); return q; };
      if (o.A != null && o.A > -20 && o.A - 70 * FS < W + 30) chuffA = beat(o.A, FS, chuffA, railway_ty(G, W, o.A) - 214 * FS, 13 * FS, 1); if (o.r != null && o.r > tun + 30 * S && o.r < W + 40) chuffB = beat(o.r, TS, chuffB, dkY - 216 * TS, 4.6 * S * (ph ? 0.8 : 1), 1);
      var gg = o.g2 != null ? o.g2 : o.g; if (gg != null && gg > tun + 30 * S && gg < W + 40) chuffC = beat(gg, TS, chuffC, dkY - 216 * TS, 4.6 * S * (ph ? 0.8 : 1), o.g2 != null ? 1 : -1);
      // simmering at rest, a jet from the whistle when it's off
      if (!fin && lt < 6 && Math.random() < dt * 1.4) puff(N0 - 62 * FS, railway_ty(G, W, N0) - 214 * FS, 8 * FS, 3 * S, -22 * S, 2.6);
      if ((!fin && lt > 5 && lt < 5.7) || (fin && T < 0.7)) { if (Math.random() < dt * 26) puff((o.A == null ? N0 : o.A) - (K.len - 114) * FS, railway_ty(G, W, N0) - 186 * FS, 5 * FS, (Math.random() - 0.5) * 24 * S, -(70 + Math.random() * 50) * S, 0.9); }
      puffs.forEach(function (p) { p.age += dt; p.x += (p.vx + Math.sin(p.age * 2 + p.rot) * 3 * S) * dt; p.y += p.vy * dt; p.vy *= Math.pow(0.55, dt); }); puffs = puffs.filter(function (p) { return p.age < p.life; });
      wheel += dt * f.s * (0.22 + 1.5 * railway_env(T, 0.5, 1.6, 4.4, 5.9));
      if (tt > nextSteam) { nextSteam = tt + 0.9; steam.push({age: 0, x: (Math.random() - 0.5) * 34, r: Math.random() * 6}); } steam.forEach(function (s) { s.age += dt; }); steam = steam.filter(function (s) { return s.age < 3.4; });
      if (fin) bursts.forEach(function (b) { if (b.done || T < b.t) return; b.done = true; for (k = 0; k < 20; k++) { var a = k / 20 * Math.PI * 2 + b.t, o = k % 2; sparks.push({x: b.x, y: b.y, ca: Math.cos(a), sa: Math.sin(a), r: (o ? 1 : 0.6) * b.r * (0.95 + Math.random() * 0.1), c: o ? b.c : 5, age: 0, life: 1.45 + Math.random() * 0.25}); } });
      sparks.forEach(function (p) { p.age += dt; }); sparks = sparks.filter(function (p) { return p.age < p.life; });
    },
    draw: function (ca, cb, t, f) {
      if (!spr) build(ca.getTransform().a || 1);
      var o = nowPos(t), T = o.T, fin = T >= 0 && T < TE, party = railway_env(T, 0.4, 1.4, 4.4, 5.9), k, a, x, y, c = ca; c.lineCap = c.lineJoin = 'round'; cb.lineCap = cb.lineJoin = 'round';
      // by day the attic dims for the finish, so its little lights show
      if (!dk && party > 0) { if (!spr.dusk) { spr.dusk = c.createLinearGradient(0, 0, 0, G.rail); [[0, 'rgba(62,44,150,0.5)'], [0.42, 'rgba(150,62,140,0.36)'], [0.75, 'rgba(255,120,80,0.16)'], [1, 'rgba(255,150,60,0)']].forEach(function (s) { spr.dusk.addColorStop(s[0], s[1]); }); } c.globalAlpha = party; c.fillStyle = spr.dusk; c.fillRect(0, 0, W, G.rail); c.globalAlpha = 1; }
      // ---- the attic: the cat's tail, dust in the sunbeams or twinkling stars
      var w = A.win, sw = Math.sin(tt * 0.9) * 0.45 + 0.25 * Math.sin(tt * 2.3) * railway_env(tt % 14, 6, 7, 9, 11); c.save(); c.translate(w[0] - 52 * w[3], w[1] + 88 * w[3]); c.scale(w[3], w[3]);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(6, 14, 4 + sw * 5, 26, 2 + sw * 14, 40); c.bezierCurveTo(sw * 23, 54, 6 + sw * 24, 58, 14 + sw * 26, 56); c.strokeStyle = C.catDk; c.lineWidth = 9; c.stroke(); c.strokeStyle = C.cat; c.lineWidth = 6.4; c.stroke();
      if (dk) { c.fillStyle = '#FFF6DC'; [[-70, -40, 5], [-34, -30, 5], [14, -74, 5], [-14, -46, 5], [72, 16, 5]].forEach(function (s, j) { c.globalAlpha = Math.max(0, Math.sin(tt * 1.3 + j * 2.1)); c.save(); c.translate(s[0], s[1]); c.scale(8, 8); c.fill(star); c.restore(); }); } c.restore(); c.globalAlpha = 1;
      if (!dk) { c.fillStyle = '#FFFFFF'; motes.forEach(function (m) { var u = (m[0] + tt * 0.012 * m[2]) % 1, d = (m[1] - 0.5) * 1.5; x = w[0] - u * w[2] * 6 + d * w[2]; y = w[1] + w[2] * 0.4 + u * (G.rail - w[1] - w[2]) * 0.8 + Math.sin(tt * 0.5 + m[3]) * 9 * S; c.globalAlpha = 0.75 * Math.sin(u * Math.PI) * (0.55 + 0.45 * Math.sin(tt * 1.1 + m[3])); c.beginPath(); c.arc(x, y, m[2] * 1.3 * S, 0, 7); c.fill(); }); c.globalAlpha = 1; }
      // ---- the station clock keeps the real time
      var st = A.sta, now = new Date(), hr = (now.getHours() % 12 + now.getMinutes() / 60) / 6 * Math.PI, mn = (now.getMinutes() + now.getSeconds() / 60) / 30 * Math.PI; c.save(); c.translate(st[0] + 145 * st[2], st[1] - 148 * st[2]); c.scale(st[2], st[2]); c.strokeStyle = '#2B2F3C'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(hr) * 6.4, -Math.cos(hr) * 6.4); c.stroke(); c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(mn) * 10, -Math.cos(mn) * 10); c.stroke(); c.restore();
      // ---- glints on the lake
      c.fillStyle = C.lakeHi; gls.forEach(function (g, j) { a = Math.sin(tt * 1.2 + g[3]); if (a <= 0) return; c.globalAlpha = a * 0.9; c.fillRect(g[0] - g[2] * a * S / 2, g[1], g[2] * a * S, 2 * S); }); c.globalAlpha = 1;
      // ---- the village: smoke from two chimneys, and in the finish every window lights, house by house
      [1, 5].forEach(function (q, j) { var h = A.houses[q % A.houses.length]; for (k = 0; k < 3; k++) { var u = (tt * 0.16 + k / 3 + j * 0.2) % 1; c.fillStyle = dk ? '#8E88C4' : '#FFFFFF'; c.globalAlpha = 0.75 * Math.sin(u * Math.PI); c.beginPath(); c.arc(h[0] + h[2] * 0.5 - h[5] * 0.62 + 4 * S + Math.sin(u * 5 + j) * 4 * S, h[1] - h[3] - h[4] - 14 * S - u * 34 * S, (2.4 + u * 4.6) * S, 0, 7); c.fill(); } }); c.globalAlpha = 1;
      if (party > 0) A.houses.forEach(function (h, j) { a = railway_env(T, 0.5 + j * 0.12, 0.8 + j * 0.12, 4.6, 5.8); if (a <= 0) return; c.globalAlpha = a; c.fillStyle = '#FFE08A'; [0.16, 0.6].forEach(function (q) { c.fillRect(h[0] + h[2] * q, h[1] - h[3] * 0.9, h[2] * 0.24, h[3] * 0.32); }); if (dk) c.globalCompositeOperation = 'lighter'; railway_dot(c, spr.gun, h[0] + h[2] * 0.5, h[1] - h[3] * 0.7, h[2] * (dk ? 1.15 : 0.85), a * (dk ? 0.6 : 0.75)); c.globalCompositeOperation = 'source-over'; });
      if (party > 0) railway_dot(c, spr.gun, st[0] + 145 * st[2], st[1] - 60 * st[2], 220 * st[2], party * 0.5);
      // ---- the fairground wheel
      var F = A.wheel; c.save(); c.translate(F[0], F[1]); c.scale(F[2], F[2]); if (party > 0 || dk) railway_dot(c, spr.gun, 0, 0, 104, (dk ? 0.16 : 0) + party * 0.55); c.save(); c.rotate(wheel); if (!spr.fw) spr.fw = railway_spr([-62, -62, 124, 124], spr.m * 1.02, railway_ferris(C, dk)); railway_put(c, spr.fw); c.restore();
      for (k = 0; k < 10; k++) { a = wheel + k * 0.6283; c.save(); c.translate(Math.cos(a) * 58, Math.sin(a) * 58); c.rotate(Math.sin(tt * 1.6 + k) * 0.06 * (1 + party)); if (!spr['g' + k % 4]) spr['g' + k % 4] = railway_spr([-11, -2, 22, 21], spr.m * 1.05, railway_gondola(C, k)); railway_put(c, spr['g' + k % 4]); c.restore(); }
      if (dk || party > 0) for (k = 0; k < 20; k++) { a = wheel + k * 0.31416; var on = dk ? 0.55 : 0; on = Math.max(on * (0.7 + 0.3 * Math.sin(tt * 2 + k)), party * (0.35 + 0.65 * ((k + Math.floor(tt * 8)) % 3 === 0 ? 1 : 0))); railway_dot(c, party > 0.3 ? spr['f' + (k % 5)] : spr.gun, Math.cos(a) * 58, Math.sin(a) * 58, 8, on); c.fillStyle = '#FFF6D8'; c.globalAlpha = Math.min(1, on * 1.4); c.beginPath(); c.arc(Math.cos(a) * 58, Math.sin(a) * 58, 1.9, 0, 7); c.fill(); } c.globalAlpha = 1; c.restore();
      // ---- the far line, seen only to the right of the tunnel's mouth
      c.save(); c.beginPath(); c.rect(tun - A.tunnel[1] * 0.9, dkY - 60 * ls, W * 2, 60 * ls + 4 * S); c.clip();
      var ang = function (x) { return (x - tun) / (K.dr * TS); };
      if (o.r != null && o.r > tun && o.r - LS < W + 40) { y = dkY - (o.g2 != null ? 9 : 2) * S; far(c, spr.b, PB, o.r, y, 1, -0.5 + (o.r - G.nose2) / (K.dr * TS)); beam(c, o.r - 20 * TS, y - 91 * TS, TS, 1); }
      if (o.g != null && o.g < W + 40 && o.g + LS > tun - 40 * S) { far(c, spr.a, PA, o.g, dkY - 2 * S, -1, ang(-o.g)); beam(c, o.g + 20 * TS, dkY - 93 * TS, TS, -1); }
      if (o.g2 != null && o.g2 > tun && o.g2 - LS < W + 40) { far(c, spr.a, PA, o.g2, dkY - 1 * S, 1, ang(o.g2)); beam(c, o.g2 - 20 * TS, dkY - 92 * TS, TS, 1); }
      c.restore();
      // ---- smoke from the far line
      var smoke = function (big) { puffs.forEach(function (p) { if ((p.r > 7 * FS) !== big) return; var u = p.age / p.life, r = p.r * (0.7 + u * 2.1); c.save(); c.translate(p.x, p.y); c.rotate(p.rot + u * 0.5); c.scale(r, r); c.globalAlpha = Math.min(1, p.age * 8) * (1 - u) * 0.95; c.fillStyle = dk ? '#A59FD6' : '#E6ECF4'; c.fill(pPuff); c.rotate(-p.rot - u * 0.5); c.fillStyle = dk ? '#C9C4F0' : '#FFFFFF'; c.fill(pPuffHi); c.restore(); }); c.globalAlpha = 1; }; smoke(false);
      // ---- fireworks over the station
      if (sparks.length) { c.save(); if (dk) c.globalCompositeOperation = 'lighter'; sparks.forEach(function (p) { var u = p.age / p.life, q = 1 - Math.exp(-3.4 * p.age), q0 = 1 - Math.exp(-3.4 * Math.max(0, p.age - 0.42)), g = 34 * S * p.age * p.age, g0 = 34 * S * Math.pow(Math.max(0, p.age - 0.42), 2), hx = p.x + p.ca * p.r * q, hy = p.y + p.sa * p.r * q + g, mx = p.x + p.ca * p.r * (q0 + q) / 2, my = p.y + p.sa * p.r * (q0 + q) / 2 + (g0 + g) / 2; a = 1 - u * u * u; c.strokeStyle = FW[p.c];
        c.globalAlpha = a * 0.4; c.lineWidth = 2 * S; c.beginPath(); c.moveTo(p.x + p.ca * p.r * q0, p.y + p.sa * p.r * q0 + g0); c.lineTo(mx, my); c.stroke(); c.globalAlpha = a; c.lineWidth = (dk ? 2.8 : 3.4) * S; c.beginPath(); c.moveTo(mx, my); c.lineTo(hx, hy); c.stroke(); railway_dot(c, spr['f' + p.c], hx, hy, 9 * S, a); }); c.restore(); c.globalAlpha = 1; }
      bursts.forEach(function (b) { if (!fin || T < b.t - 0.5) return; var u = (T - b.t + 0.5) / 0.5; if (u < 1) { y = st[1] - 90 * st[2] + (b.y - st[1] + 90 * st[2]) * railway_ease(u); c.strokeStyle = '#FFD36A'; c.lineWidth = 2.4 * S; c.globalAlpha = 0.9; c.beginPath(); c.moveTo(b.x, y + 16 * S); c.lineTo(b.x, y); c.stroke(); c.globalAlpha = 1; } else if (u < 1.5) railway_dot(c, spr.wht, b.x, b.y, 60 * S * (2 - u), (1.5 - u) * 2); });
      // ---- the signals: level for stop, up for go, the lamp red or green
      var go = [fin ? railway_env(T, 0.3, 0.7, 5.1, 5.8) : railway_env(lt, 4.4, 5.1, 11, 11.8), fin ? railway_env(T, 0.5, 0.9, 4.9, 5.6) : railway_env(lt, 21, 21.8, 31, 32), fin ? railway_env(T, 0.7, 1.1, 5, 5.7) : Math.max(railway_env(lt, tB + 2.6, tB + 3.4, tB + 9, tB + 10), railway_env(lt, 37, 37.8, 45, 45.9))];
      A.sgs.forEach(function (q, j) { c.save(); c.translate(q[0], q[1]); c.scale(q[2], q[2]); c.translate(0, -84); c.rotate(-go[j] * Math.PI / 4); if (!spr.arm) spr.arm = railway_spr([-18, -9, 62, 18], spr.m * 1.05, pArm); railway_put(c, spr.arm); c.fillStyle = go[j] > 0.5 ? '#45F090' : '#FF5A4C'; c.beginPath(); c.arc(-9, 0, 5, 0, 7); c.fill(); railway_dot(c, go[j] > 0.5 ? spr.grn : spr.red, -9, 0, dk ? 30 : 20, dk ? 0.9 : 0.6); c.restore(); });
      // ---- the green train on the near line, its smoke
      if (o.A != null && o.A > -30 && o.A - LA < W + 60) { near(c, o.A); beam(c, o.A - 20 * FS, railway_ty(G, W, o.A) - 91 * FS, FS * (ph ? 0.5 : 0.9), 1); } smoke(true);
      // ---- in front: the crossing's gate and lamps, the control box, steam off the cocoa
      if (G.cross) { var down = fin ? (T < 1.4 && held ? 1 : 1 - railway_env(T, 1.6, 2.2, 3.3, 3.9)) : 1 - railway_env(lt, 15.6, 17, 36, 37.4), fl = down > 0.02 && (down < 0.999 || (lt > 4.5 && lt < 15.6) || lt > 36 || fin); cb.save(); cb.translate(G.cross - 56 * S, A.gateY); cb.scale(1.12 * S, 1.12 * S); cb.rotate(-(1 - down) * 1.35); if (!spr.gate) spr.gate = railway_spr([-14, -7, 96, 14], spr.m * S * 1.12, pGate); railway_put(cb, spr.gate); cb.restore();
        if (fl) [-56, 52].forEach(function (q) { var s2 = Math.floor(tt * 2.6) % 2 ? 1 : -1; x = G.cross + (q + 4 * s2) * S; y = A.gateY - 19 * S; cb.fillStyle = '#FF6A58'; cb.beginPath(); cb.arc(x, y, 2.8 * S, 0, 7); cb.fill(); railway_dot(cb, spr.red, x, y, 12 * S, 0.8); }); }
      var B = A.box, run = fin ? railway_env(T, 0, 0.4, 4.8, 5.9) : lt < 26 ? railway_env(lt, 5.4, 6.4, 20, 21) * 0.6 : railway_env(lt, 38, 39, 42, 45.4) * 0.6; cb.save(); cb.translate(B[0], B[1]); cb.scale(B[2], B[2]);
      cb.save(); cb.translate(40, 52); cb.rotate(-0.86 + run * 2.2 + Math.sin(tt * 9) * 0.02 * run); cb.strokeStyle = '#2B2F3C'; cb.lineWidth = 2.4; cb.beginPath(); cb.moveTo(0, 0); cb.lineTo(0, -14); cb.stroke(); cb.restore(); cb.fillStyle = '#2B2F3C'; cb.beginPath(); cb.arc(40, 52, 3, 0, 7); cb.fill();
      var gn = go[0] > 0.5; cb.fillStyle = gn ? '#45F090' : '#FF6A58'; cb.beginPath(); cb.arc(134, gn ? 60 : 36, 7, 0, 7); cb.fill(); railway_dot(cb, gn ? spr.grn : spr.red, 134, gn ? 60 : 36, 20, 0.7); cb.fillStyle = 'rgba(255,255,255,0.8)'; cb.beginPath(); cb.arc(131.6, gn ? 57.4 : 33.4, 1.8, 0, 7); cb.fill();
      cb.save(); cb.translate(97, 56); cb.rotate((-24 + run * 52) * Math.PI / 180); if (!spr.lev) spr.lev = railway_spr([-12, -52, 24, 58], spr.m * B[2], pLever); railway_put(cb, spr.lev); cb.restore(); cb.restore();
      var M = A.mug; steam.forEach(function (s) { var u = s.age / 3.4; cb.strokeStyle = dk ? '#CFC9F2' : '#FFFFFF'; cb.globalAlpha = 0.7 * Math.sin(u * Math.PI); cb.lineWidth = 5 * M[2]; cb.beginPath(); for (k = 0; k <= 7; k++) { y = M[1] + (4 - u * 66 - k * 5) * M[2]; x = M[0] + (s.x + Math.sin(k * 0.6 + s.r + tt * 1.6) * 5) * M[2]; if (k) cb.lineTo(x, y); else cb.moveTo(x, y); } cb.stroke(); }); cb.globalAlpha = 1;
    },
    finish: function (t) { var T = t - T0; if (T >= 0 && T < TE) return; var o = nowPos(t); held = o.A != null && o.A > -20 && o.A - LA < W + 40; x0A = o.A; fz = {r: o.r != null && o.r > tun && o.r - LS < W + 20 ? o.r : null, g: o.g != null && o.g + LS > tun ? o.g : null}; T0 = t; sparks = [];
      var st = A.sta, cx = st[0] + 145 * st[2], top = st[1] - 230 * st[2], R = (ph ? 78 : 138) * S; bursts = [[1.6, -0.55, -0.1, 0], [2, 0.5, -0.5, 1], [2.35, -1.15, -0.62, 3], [2.7, 0.05, -0.85, 4], [2.95, 1.1, -0.2, 2], [3.25, -0.6, -0.95, 1], [3.6, 0.55, -0.6, 0]].map(function (b) { var q = ph ? 70 * S : 120 * S; return {t: b[0], x: Math.min(W - 40 * S, cx + b[1] * q), y: top + b[2] * q, c: b[3], r: R * (0.85 + (b[0] === 2.7 ? 0.5 : 0))}; }); }
  };
};
UIC.railway = {L: ['#1F8F62', '#136A48', 'rgba(255,255,255,0.88)', '#24302E', '#5C655F', '#18794F', '#18794F', '#2E9C72', '#FFFFFF'], D: ['#2C2354', '#120F2A', 'rgba(28,24,60,0.82)', '#F6F0FA', '#B9B0D4', '#FFC861', '#FFC861', '#FF9A5C', '#241A3C']};
