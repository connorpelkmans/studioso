// -- batch pointgrey engines
function pointgrey_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function pointgrey_env(T, a, b, c, d) { if (T < a || T > d) return 0; if (T < b) return pointgrey_ease((T - a) / (b - a)); if (T <= c) return 1; return 1 - pointgrey_ease((T - c) / (d - c)); }
var pointgrey_gc = null;
function pointgrey_ctx() { return pointgrey_gc || (pointgrey_gc = document.createElement('canvas').getContext('2d')); }
// a radial glow centred on 0,0 with radius 1, fading out
function pointgrey_rg(col) { var g = pointgrey_ctx().createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col); g.addColorStop(0.35, col.replace(/[\d.]+\)$/, function (a) { return (parseFloat(a) * 0.45) + ')'; })); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); return g; }
function pointgrey_dot(c, g, x, y, r, a) { if (a <= 0.003 || r <= 0) return; c.save(); c.globalAlpha = Math.min(1, a); c.translate(x, y); c.scale(r, r); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }
function pointgrey_sprite(w, h, k, fn) { var cv = document.createElement('canvas'); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k); var o = cv.getContext('2d'); o.scale(k, k); o.translate(w / 2, h / 2); o.lineJoin = o.lineCap = 'round'; fn(o); return cv; }
function pointgrey_dim(h, dk) { if (!dk) return h; var n = parseInt(h.slice(1), 16); return 'rgb(' + Math.round((n >> 16) * 0.45 + 12) + ',' + Math.round(((n >> 8) & 255) * 0.45 + 14) + ',' + Math.round((n & 255) * 0.5 + 28) + ')'; }
// a red oak leaf, pointing up, s its half-length
var pointgrey_LEAF = [[0, -1], [0.16, -0.62], [0.5, -0.72], [0.3, -0.36], [0.62, -0.22], [0.3, -0.02], [0.48, 0.22], [0.14, 0.3], [0.05, 0.85], [-0.05, 0.85], [-0.14, 0.3], [-0.48, 0.22], [-0.3, -0.02], [-0.62, -0.22], [-0.3, -0.36], [-0.5, -0.72], [-0.16, -0.62]];
function pointgrey_leafPath(c, s) { c.beginPath(); pointgrey_LEAF.forEach(function (p, i) { if (i) c.lineTo(p[0] * s, p[1] * s); else c.moveTo(p[0] * s, p[1] * s); }); c.closePath(); }
// a student, s tall, standing on (0, 0); away: seen from behind (backpack), ph the stride's phase
function pointgrey_person(c, s, p, ph, away, dk) {
  var u = s / 40, sw = Math.sin(ph) * (p.bike ? 0 : 1), D = function (h) { return pointgrey_dim(h, dk); };
  c.lineCap = 'round';
  if (p.bike) { c.strokeStyle = D('#2A2E36'); c.lineWidth = 1.4 * u; [-1, 1].forEach(function (q) { c.beginPath(); c.ellipse(0, -5 * u + q * 7 * u, 1.6 * u, 5 * u, 0, 0, 7); c.stroke(); }); c.beginPath(); c.moveTo(0, -12 * u); c.lineTo(0, -2 * u); c.stroke(); }
  // legs
  c.strokeStyle = D(p.legs); c.lineWidth = 3.6 * u;
  if (p.bike) { var pd = Math.sin(ph) * 3 * u; c.beginPath(); c.moveTo(-1.6 * u, -19 * u); c.lineTo(-2 * u, -8 * u + pd); c.moveTo(1.6 * u, -19 * u); c.lineTo(2 * u, -8 * u - pd); c.stroke(); }
  else { c.beginPath(); c.moveTo(-1.6 * u, -19 * u); c.lineTo(-1.6 * u + sw * 0.6 * u, -1 * u - Math.max(0, sw) * 1.6 * u); c.moveTo(1.6 * u, -19 * u); c.lineTo(1.6 * u - sw * 0.6 * u, -1 * u - Math.max(0, -sw) * 1.6 * u); c.stroke();
    c.fillStyle = D('#2A2A30'); c.fillRect(-3.2 * u + sw * 0.6 * u, -1.6 * u - Math.max(0, sw) * 1.6 * u, 3 * u, 1.8 * u); c.fillRect(0.2 * u - sw * 0.6 * u, -1.6 * u - Math.max(0, -sw) * 1.6 * u, 3 * u, 1.8 * u); }
  // coat
  c.fillStyle = D(p.coat); c.beginPath(); c.moveTo(-5 * u, -19 * u); c.lineTo(-4.4 * u, -31 * u); c.quadraticCurveTo(0, -34 * u, 4.4 * u, -31 * u); c.lineTo(5 * u, -19 * u); c.closePath(); c.fill();
  // arms
  c.strokeStyle = D(p.coat); c.lineWidth = 2.6 * u; c.beginPath(); c.moveTo(-4.4 * u, -30 * u); c.lineTo(-5.4 * u - sw * 0.8 * u, -20 * u); c.moveTo(4.4 * u, -30 * u); c.lineTo(p.umb ? 2 * u : 5.4 * u + sw * 0.8 * u, p.umb ? -33 * u : -20 * u); c.stroke();
  if (away) { c.fillStyle = D(p.bag); c.beginPath(); c.moveTo(-3.6 * u, -30 * u); c.lineTo(3.6 * u, -30 * u); c.lineTo(3.8 * u, -21 * u); c.quadraticCurveTo(0, -19.6 * u, -3.8 * u, -21 * u); c.closePath(); c.fill(); }
  else { c.strokeStyle = D(p.bag); c.lineWidth = 1 * u; c.beginPath(); c.moveTo(-2.6 * u, -32 * u); c.lineTo(-3.2 * u, -24 * u); c.moveTo(2.6 * u, -32 * u); c.lineTo(3.2 * u, -24 * u); c.stroke(); }
  // head and hair
  c.fillStyle = D(p.skin); c.beginPath(); c.arc(0, -36.4 * u, 3.6 * u, 0, 7); c.fill();
  c.fillStyle = D(p.hair); c.beginPath(); if (away) c.arc(0, -36.8 * u, 3.8 * u, 0, 7); else { c.arc(0, -37.4 * u, 3.8 * u, Math.PI * 1.02, Math.PI * 1.98); } c.fill();
  if (p.hat) { c.fillStyle = D(p.hat); c.beginPath(); c.arc(0, -38 * u, 3.9 * u, Math.PI, 0); c.fill(); c.beginPath(); c.arc(0, -42.2 * u, 1.2 * u, 0, 7); c.fill(); }
  if (p.umb) { c.strokeStyle = D('#2A2E36'); c.lineWidth = 0.8 * u; c.beginPath(); c.moveTo(1.6 * u, -33 * u); c.lineTo(1.6 * u, -48 * u); c.stroke();
    c.fillStyle = D(p.umb); c.beginPath(); c.moveTo(-9 * u, -45 * u); c.quadraticCurveTo(1.6 * u, -58 * u, 12.2 * u, -45 * u); c.quadraticCurveTo(9.6 * u, -46.6 * u, 6.9 * u, -45 * u); c.quadraticCurveTo(4.2 * u, -46.6 * u, 1.6 * u, -45 * u); c.quadraticCurveTo(-1 * u, -46.6 * u, -3.7 * u, -45 * u); c.quadraticCurveTo(-6.4 * u, -46.6 * u, -9 * u, -45 * u); c.fill(); } }
// a crow: flying (wings by flap, -1..1) or standing, facing right, s its size
function pointgrey_crow(c, s, flap, stand, dk) {
  c.fillStyle = dk ? '#05060A' : '#16181E';
  if (stand) { c.beginPath(); c.ellipse(0, -5 * s, 5 * s, 3.2 * s, -0.3, 0, 7); c.fill(); c.beginPath(); c.arc(4.4 * s, -8 * s, 2.2 * s, 0, 7); c.fill();
    c.beginPath(); c.moveTo(6.2 * s, -8.6 * s); c.lineTo(9.2 * s, -7.8 * s); c.lineTo(6.2 * s, -7 * s); c.fill(); c.beginPath(); c.moveTo(-4 * s, -4 * s); c.lineTo(-9 * s, -2.4 * s); c.lineTo(-4 * s, -6.4 * s); c.fill();
    c.strokeStyle = c.fillStyle; c.lineWidth = 0.7 * s; c.beginPath(); c.moveTo(0, -2.4 * s); c.lineTo(-0.6 * s, 0); c.moveTo(1.4 * s, -2.4 * s); c.lineTo(1.6 * s, 0); c.stroke(); return; }
  c.beginPath(); c.ellipse(0, 0, 5.2 * s, 1.8 * s, 0, 0, 7); c.fill(); c.beginPath(); c.arc(5 * s, -0.6 * s, 1.6 * s, 0, 7); c.fill();
  c.beginPath(); c.moveTo(6.4 * s, -1 * s); c.lineTo(8.6 * s, -0.4 * s); c.lineTo(6.4 * s, 0.2 * s); c.fill(); c.beginPath(); c.moveTo(-4.4 * s, 0); c.lineTo(-8.4 * s, -1.6 * s); c.lineTo(-8.4 * s, 1.6 * s); c.fill();
  var wy = -flap * 7 * s; c.beginPath(); c.moveTo(-2.4 * s, -0.6 * s); c.quadraticCurveTo(-1 * s, wy * 0.7, -3 * s + flap * s, wy); c.lineTo(1 * s, wy * 0.9); c.quadraticCurveTo(1.6 * s, wy * 0.4, 2 * s, -0.6 * s); c.closePath(); c.fill(); }
// a mortarboard tossed in the air: the board, the cap and a gold tassel
function pointgrey_cap(c, s, rot, tw, dk) { c.save(); c.rotate(rot); var k = Math.cos(tw);
  c.fillStyle = dk ? '#16223C' : '#1E2E52'; c.beginPath(); c.ellipse(0, 2.4 * s, 4.6 * s, 2.4 * s * Math.abs(k) + 0.6 * s, 0, 0, 7); c.fill();
  c.fillStyle = dk ? '#22345A' : '#2A3F6E'; c.beginPath(); c.moveTo(-9 * s, 0); c.lineTo(0, -4.4 * s * k); c.lineTo(9 * s, 0); c.lineTo(0, 4.4 * s * k); c.closePath(); c.fill();
  c.strokeStyle = dk ? '#B88A2A' : '#F2B533'; c.lineWidth = 0.9 * s; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(5 * s, 1 * s, 6.4 * s, 5 * s); c.stroke(); c.fillStyle = c.strokeStyle; c.fillRect(5.6 * s, 4.6 * s, 1.6 * s, 3.4 * s); c.restore(); }
ENGINES.pointgrey = function (A, v, dk) {
  var W = v.bw, H = v.bh, ph = !v.desk, S = A.S, M = A.mall, hz = A.hz, gy = A.gy, T0 = -99, i;
  var yOf = function (t) { return gy + (H - gy) * t; }, hw = function (t) { return M.w0 + M.w1 * t; }, F = A.fountain, ft = (F.y - gy) / (H - gy);
  var CLD = pointgrey_sprite(240, 60, 1.5, function (o) { o.fillStyle = 'rgba(255,255,255,0.95)'; [[-80, 8, 44, 12], [-24, -2, 56, 18], [36, 4, 50, 14], [88, 10, 26, 8], [0, 12, 100, 9]].forEach(function (q) { o.beginPath(); o.ellipse(q[0], q[1], q[2], q[3], 0, 0, 7); o.fill(); }); o.fillStyle = 'rgba(205,225,240,0.6)'; o.beginPath(); o.ellipse(0, 16, 96, 6, 0, 0, 7); o.fill(); });
  var clouds = [0, 1, 2].map(function (k) { return {x: hash(k + 3) * W, y: H * (0.09 + k * 0.05), s: (ph ? 0.55 : 1) * (0.7 + hash(k + 7) * 0.5), v: 4 + hash(k + 5) * 5}; });
  var LC = dk ? [['#6A5A2C', '#4A3E1C'], ['#3A4A2C', '#283418'], ['#5A3A24', '#3A2616']] : [['#D9A532', '#A07418'], ['#8FAE45', '#5E7A28'], ['#C2782E', '#8A4E1A']];
  var LS = LC.map(function (q) { return pointgrey_sprite(24, 24, 3, function (o) { o.fillStyle = q[0]; pointgrey_leafPath(o, 11); o.fill(); o.strokeStyle = q[1]; o.lineWidth = 0.9; o.beginPath(); o.moveTo(0, 9); o.lineTo(0, -9); o.moveTo(0, -2); o.lineTo(5, -5); o.moveTo(0, -2); o.lineTo(-5, -5); o.moveTo(0, 3); o.lineTo(4, 2); o.moveTo(0, 3); o.lineTo(-4, 2); o.stroke(); }); });
  var glowW = pointgrey_rg('rgba(255,200,120,0.55)'), glowL = pointgrey_rg('rgba(255,226,160,0.8)');
  // students on the mall
  var COATS = ['#1F3A68', '#E3A92E', '#B8433A', '#3E6B4A', '#6B7280', '#4A6FA5', '#E8DCC4', '#7A4A8A', '#2A2E36'], SKIN = ['#F1C7A5', '#D9A47C', '#A8714E', '#6E4A33', '#E8B890'], HAIR = ['#2A1E18', '#5A3A22', '#C89A5A', '#1A1A1A', '#8A4A2A'];
  var UMB = ['#1F3A68', '#E3A92E', '#B8433A', '#2A2E36', '#3E8A8A'], BAG = ['#2A2E36', '#B8433A', '#1F3A68', '#E3A92E', '#3E6B4A'];
  function student(t0) { var p = {t: t0 != null ? t0 : 0.05, dir: Math.random() < 0.5 ? 1 : -1, lane: (0.25 + Math.random() * 0.55) * (Math.random() < 0.5 ? -1 : 1), v: (0.17 + Math.random() * 0.06), ph: Math.random() * 6.28,
      coat: COATS[Math.floor(Math.random() * COATS.length)], legs: Math.random() < 0.6 ? '#2E3A52' : '#3A3430', skin: SKIN[Math.floor(Math.random() * SKIN.length)], hair: HAIR[Math.floor(Math.random() * HAIR.length)], bag: BAG[Math.floor(Math.random() * BAG.length)],
      umb: Math.random() < 0.22 ? UMB[Math.floor(Math.random() * UMB.length)] : null, hat: Math.random() < 0.2 ? COATS[Math.floor(Math.random() * COATS.length)] : null, bike: Math.random() < 0.12};
    if (p.bike) { p.v *= 2.4; p.umb = null; }
    if (t0 == null) p.t = p.dir > 0 ? 0.05 : 1.15; return p; }
  var people = []; for (i = 0; i < (ph ? 7 : 11); i++) people.push(student(0.08 + Math.random() * 1));
  function personXY(p) { var b = Math.max(0, 1 - Math.abs(p.t - ft) / 0.08), bb = pointgrey_ease(b), ln = p.lane + (p.lane < 0 ? -1 : 1) * Math.max(0, 1.5 - Math.abs(p.lane)) * bb;
    var y = yOf(p.t); return [M.cx + ln * hw(p.t), y]; }
  // people walking along the crossing, left and right through the fountain's plaza
  var X = A.cross, crossers = [];
  function crosser(fresh) { var p = student(0.5), d = Math.random() < 0.5 ? 1 : -1; p.y = X.y0 + (X.y1 - X.y0) * (0.25 + Math.random() * 0.6); p.t = (p.y - gy) / (H - gy); p.dir = d;
    p.x = fresh ? Math.random() * W : (d > 0 ? -30 : W + 30); p.vx = d * (p.bike ? 60 : 24) * S * (0.8 + Math.random() * 0.4) * (ph ? 0.7 : 1); return p; }
  if (X) for (i = 0; i < (ph ? 2 : 4); i++) crossers.push(crosser(true));
  // crows, flying over and on the lawn
  var flyers = [], nextFly = 2;
  var lawnCrows = [{x: W * (ph ? 0.2 : 0.3), t: 0.78, d: 1, hop: 0, next: 3}, {x: W * (ph ? 0.78 : 0.68), t: 0.86, d: -1, hop: 0, next: 6}];
  function flyer(burst) { var d = Math.random() < 0.5 ? 1 : -1; return {x: burst ? W * (0.3 + Math.random() * 0.4) : (d > 0 ? -30 : W + 30), y: burst ? yOf(0.3) - Math.random() * H * 0.05 : H * (0.12 + Math.random() * 0.22), vx: d * (burst ? 70 + Math.random() * 90 : 40 + Math.random() * 30) * (ph ? 0.6 : 1), vy: burst ? -(60 + Math.random() * 70) : 0, ph: Math.random() * 6.28, s: (ph ? 0.8 : 1.1) * S * (0.8 + Math.random() * 0.4), d: d}; }
  // falling oak leaves
  function newLeaf(fresh) { var o = A.oaks[Math.floor(Math.random() * A.oaks.length)]; if (!o) return null; var s = o[2] * 0.05 + 2;
    return {x: o[0] + (Math.random() - 0.5) * o[2] * 1.4, y: o[1] + (Math.random() - 0.5) * o[2] * 0.6, land: o[1] + o[2] * 1.62 + (Math.random() - 0.5) * o[2] * 0.2, vy: 10 + o[2] * 0.12 + Math.random() * 8, ph: Math.random() * 6.28, k: Math.floor(Math.random() * 3), s: s, a: fresh ? 1 : 0, rest: 0}; }
  var leaves = []; for (i = 0; i < (ph ? 8 : 14); i++) { var l0 = newLeaf(true); if (l0) leaves.push(l0); }
  // fountain droplets, ripples, chime rings, caps
  var drops = [], ripples = [], rings = [], caps = [], nextRip = 0, nextChime = -1;
  var boat = {x: M.cx - W * 0.1, y: hz + (gy - hz) * 0.42, s: (ph ? 0.6 : 0.9) * S};
  var TW = A.tower, belfry = [TW[0], TW[1] + TW[2] * 2];
  return {
    step: function (dt, t, f) {
      var T = t - T0;
      clouds.forEach(function (c) { c.x += c.v * dt * f.s; if (c.x > W + 200) c.x = -200; });
      people.forEach(function (p, j) { p.t += p.dir * p.v * p.t * p.t * dt * f.s * (ph ? 1.2 : 1); p.ph += dt * f.s * (p.bike ? 6 : 7); if (p.t > 1.2 || p.t < 0.045) people[j] = student(); });
      crossers.forEach(function (p, j) { p.x += p.vx * dt * f.s; p.ph += dt * f.s * (p.bike ? 6 : 7); if (p.x < -40 || p.x > W + 40) crossers[j] = crosser(false); });
      leaves.forEach(function (l, j) { if (l.rest) { l.rest += dt; if (l.rest > 6) leaves[j] = newLeaf(false); return; } l.a = Math.min(1, l.a + dt); l.y += l.vy * dt * f.s; l.x += (Math.sin(t * 1.3 + l.ph) * 14 + 4) * dt * f.a; if (l.y >= l.land) l.rest = 0.01; });
      if (t > nextFly) { nextFly = t + 6 + Math.random() * 8; var n = 1 + Math.floor(Math.random() * 3); for (i = 0; i < n; i++) { var fl = flyer(false); fl.x -= fl.d * i * 26; fl.y += i * 8; flyers.push(fl); } }
      flyers.forEach(function (b) { b.x += b.vx * dt * f.s; b.y += b.vy * dt * f.s; b.vy *= Math.pow(0.6, dt); b.ph += dt * 9; }); flyers = flyers.filter(function (b) { return b.x > -60 && b.x < W + 60 && b.y > -60; });
      lawnCrows.forEach(function (c) { c.next -= dt; if (c.hop > 0) { c.hop -= dt; c.x += c.d * 18 * S * dt; } if (c.next < 0) { c.hop = 0.35; c.next = 2 + Math.random() * 4; if (Math.random() < 0.3) c.d = -c.d; } });
      if (t > nextRip) { nextRip = t + 0.5; ripples.push({x: F.x + (Math.random() - 0.5) * F.rx * 0.8, y: F.y + (Math.random() - 0.5) * F.ry * 0.6, age: 0}); }
      ripples.forEach(function (r) { r.age += dt; }); ripples = ripples.filter(function (r) { return r.age < 2.2; });
      var surge = 1 + pointgrey_env(T, 0.8, 1.6, 6, 8) * 0.7, n2 = Math.round(dt * (ph ? 40 : 70) * surge);
      for (i = 0; i < n2; i++) { var jt = F.jets[Math.floor(Math.random() * F.jets.length)], sp = F.rx * 0.07; drops.push({x: jt[0], y: jt[1], y0: jt[1] + jt[3] * sp * 0.24, vx: jt[2] * sp * 1.3 * (0.9 + Math.random() * 0.2), vy: -(60 + Math.random() * 6) * F.u * Math.sqrt(surge), age: 0}); }
      drops.forEach(function (d) { d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 140 * F.u * dt; }); drops = drops.filter(function (d) { return (d.vy < 0 || d.y < d.y0) && d.age < 3; });
      boat.x += 3 * S * dt * f.s; if (boat.x > M.cx + W * 0.16) boat.x = M.cx - W * 0.16;
      if (nextChime > 0 && t > nextChime) { rings.push({age: 0}); nextChime = rings.length < 6 ? t + 1.1 : -1; }
      rings.forEach(function (r) { r.age += dt; }); rings = rings.filter(function (r) { return r.age < 3; });
      caps.forEach(function (c) { c.age += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 240 * S * dt; c.vx *= Math.pow(0.7, dt); c.rot += c.vr * dt; c.tw += c.vt * dt; }); caps = caps.filter(function (c) { return c.y < H + 40 && c.age < 8; });
    },
    draw: function (ca, cb, t, f) {
      var tt = t * f.s, T = t - T0, j;
      if (!dk) { ca.globalAlpha = 0.9; clouds.forEach(function (c) { ca.drawImage(CLD, c.x - 120 * c.s, c.y - 30 * c.s, 240 * c.s, 60 * c.s); }); ca.globalAlpha = 1; }
      else for (j = 0; j < (ph ? 8 : 16); j++) { var sx = hash(j + 40) * W, sy = hash(j + 41) * hz * 0.7, al = 0.3 + 0.5 * Math.max(0, Math.sin(tt * 1.5 + j * 2.1)); ca.fillStyle = 'rgba(255,250,235,' + al + ')'; ca.fillRect(sx - 1.6, sy - 0.4, 3.2, 0.8); ca.fillRect(sx - 0.4, sy - 1.6, 0.8, 3.2); }
      // the sailboat, seen through the vista
      ca.save(); ca.beginPath(); ca.rect(M.cx - W * 0.12, hz, W * 0.24, gy - hz - 2); ca.clip(); ca.translate(boat.x, boat.y + Math.sin(tt * 1.2) * 0.6);
      var bs = boat.s; ca.fillStyle = dk ? '#2A2E3A' : '#F4F2EC'; ca.beginPath(); ca.moveTo(-9 * bs, -2 * bs); ca.lineTo(9 * bs, -2 * bs); ca.lineTo(6 * bs, 1 * bs); ca.lineTo(-7 * bs, 1 * bs); ca.closePath(); ca.fill();
      ca.fillStyle = dk ? '#4A5266' : '#FFFFFF'; ca.beginPath(); ca.moveTo(0, -3 * bs); ca.lineTo(0, -22 * bs); ca.lineTo(8 * bs, -3 * bs); ca.closePath(); ca.fill(); ca.fillStyle = dk ? '#3A4256' : '#E8EEF4'; ca.beginPath(); ca.moveTo(-1 * bs, -4 * bs); ca.lineTo(-1 * bs, -18 * bs); ca.lineTo(-8 * bs, -4 * bs); ca.closePath(); ca.fill(); ca.restore();
      // crows in the sky
      flyers.forEach(function (b) { ca.save(); ca.translate(b.x, b.y + Math.sin(b.ph * 0.3) * 4); ca.scale(b.d, 1); pointgrey_crow(ca, b.s, Math.sin(b.ph), false, dk); ca.restore(); });
      // the flag on the lookout
      var Fg = A.flag, wv = function (u) { return Math.sin(u * 4.4 - tt * 3) * Fg.h * 0.1 * u; }, band = function (u0, u1, col) { ca.fillStyle = col; ca.beginPath(); for (var q = 0; q <= 6; q++) { var u = u0 + (u1 - u0) * q / 6; ca.lineTo(Fg.x + Fg.w * u, Fg.y + wv(u)); } for (q = 6; q >= 0; q--) { var u2 = u0 + (u1 - u0) * q / 6; ca.lineTo(Fg.x + Fg.w * u2, Fg.y + Fg.h + wv(u2)); } ca.closePath(); ca.fill(); };
      band(0, 0.26, dk ? '#A8241A' : '#D52B1E'); band(0.25, 0.76, dk ? '#C8C8D0' : '#FFFFFF'); band(0.75, 1, dk ? '#A8241A' : '#D52B1E');
      ca.save(); ca.translate(Fg.x + Fg.w * 0.5, Fg.y + Fg.h * 0.5 + wv(0.5)); ca.fillStyle = dk ? '#A8241A' : '#D52B1E'; pointgrey_leafPath(ca, Fg.h * 0.34); ca.fill(); ca.restore();
      // the clock keeps the real time
      // (the tower stands in front of canvas A, so its hands go on canvas B)
      var now = new Date(), hr = (now.getHours() % 12 + now.getMinutes() / 60) / 12 * Math.PI * 2, mn = (now.getMinutes() + now.getSeconds() / 60) / 60 * Math.PI * 2, K = A.clock;
      cb.strokeStyle = dk ? '#1A1A22' : '#2A2E36'; cb.lineCap = 'round'; cb.lineWidth = Math.max(1, K.r * 0.13); cb.beginPath(); cb.moveTo(K.x, K.y); cb.lineTo(K.x + Math.sin(hr) * K.r * 0.48, K.y - Math.cos(hr) * K.r * 0.48); cb.stroke();
      cb.lineWidth = Math.max(0.8, K.r * 0.09); cb.beginPath(); cb.moveTo(K.x, K.y); cb.lineTo(K.x + Math.sin(mn) * K.r * 0.72, K.y - Math.cos(mn) * K.r * 0.72); cb.stroke();
      cb.fillStyle = cb.strokeStyle; cb.beginPath(); cb.arc(K.x, K.y, K.r * 0.09, 0, 7); cb.fill();
      // the windows glow by night
      if (dk) { ca.save(); ca.globalCompositeOperation = 'lighter'; A.wins.forEach(function (w, k) { var fl = 0.8 + 0.2 * Math.sin(tt * 0.7 + k * 1.7); pointgrey_dot(ca, glowW, w[0] + w[2] / 2, w[1] + w[3] / 2, Math.max(w[2], w[3]) * (w[4] === 2 ? 0.9 : 0.8), (w[4] === 2 ? 0.7 : 0.35) * fl); });
        pointgrey_dot(ca, glowW, K.x, K.y, K.r * 3, 0.5); ca.restore(); }
      // chime rings from the belfry
      rings.forEach(function (r) { var u = r.age / 3; ca.strokeStyle = (dk ? 'rgba(255,226,160,' : 'rgba(255,255,255,') + (0.7 * (1 - u)) + ')'; ca.lineWidth = 2 * S * (1 - u) + 0.5; ca.beginPath(); ca.arc(belfry[0], belfry[1], 8 * S + u * 90 * S, -Math.PI * 0.95, -Math.PI * 0.05); ca.stroke(); });
      // the students: those beyond the fountain here, behind the near ground; the rest in front
      var order = people.slice().sort(function (a, b) { return a.t - b.t; });
      var drawP = function (c, p) { var xy = personXY(p), s = (ph ? 62 : 76) * S * p.t, away = p.dir < 0, bob = p.bike ? 0 : Math.abs(Math.sin(p.ph)) * s * 0.012;
        c.save(); c.globalAlpha = Math.min(1, (p.t - 0.045) * 30); c.fillStyle = dk ? 'rgba(0,0,0,0.3)' : 'rgba(40,40,30,0.16)'; c.beginPath(); c.ellipse(xy[0], xy[1], s * 0.16, s * 0.035, 0, 0, 7); c.fill();
        c.translate(xy[0], xy[1] - bob); if (p.lane > 0 && !away) c.scale(-1, 1); pointgrey_person(c, s, p, p.ph, away, dk); c.restore(); };
      order.forEach(function (p) { if (p.t < ft + 0.02) drawP(ca, p); });
      crossers.forEach(function (p) { var s = (ph ? 62 : 76) * S * p.t, bob = p.bike ? 0 : Math.abs(Math.sin(p.ph)) * s * 0.012; ca.save(); ca.fillStyle = dk ? 'rgba(0,0,0,0.3)' : 'rgba(40,40,30,0.16)'; ca.beginPath(); ca.ellipse(p.x, p.y, s * 0.16, s * 0.035, 0, 0, 7); ca.fill();
        ca.translate(p.x, p.y - bob); if (p.dir < 0) ca.scale(-1, 1); pointgrey_person(ca, s, p, p.ph, false, dk); ca.restore(); });
      order.forEach(function (p) { if (p.t >= ft + 0.02) drawP(cb, p); });
      // the fountain: its spray, droplets and rings on the water
      ripples.forEach(function (r) { var u = r.age / 2.2; cb.strokeStyle = (dk ? 'rgba(160,200,255,' : 'rgba(255,255,255,') + (0.5 * (1 - u)) + ')'; cb.lineWidth = 1; cb.beginPath(); cb.ellipse(r.x, r.y, (3 + u * 18) * F.u, (3 + u * 18) * F.u * 0.24, 0, 0, 7); cb.stroke(); });
      cb.fillStyle = dk ? 'rgba(200,220,255,0.55)' : 'rgba(255,255,255,0.85)'; drops.forEach(function (d) { cb.fillRect(d.x - 0.6 * F.u, d.y - 1 * F.u, 1.2 * F.u, 2 * F.u); });
      cb.strokeStyle = dk ? 'rgba(200,220,255,0.4)' : 'rgba(255,255,255,0.75)'; cb.lineWidth = Math.max(1, 0.9 * F.u); cb.beginPath(); var jh = 16 * F.u * (1 + pointgrey_env(T, 0.8, 1.6, 6, 8) * 0.5), jr = F.rx * 0.07; F.jets.forEach(function (j, k) { var w = 1 + Math.sin(tt * 6 + k) * 0.06; cb.moveTo(j[0], j[1]); cb.quadraticCurveTo(j[0] + j[2] * jr * 0.5, j[1] - jh * 1.6 * w, j[0] + j[2] * jr, j[1] + j[3] * jr * 0.24); }); cb.stroke();
      // lamps glow by night
      if (dk) { cb.save(); cb.globalCompositeOperation = 'lighter'; A.lamps.forEach(function (l, k) { pointgrey_dot(cb, glowL, l[0], l[1], l[2] * 0.5, 0.55 + 0.05 * Math.sin(tt * 3 + k)); }); cb.restore(); }
      // crows on the lawn
      lawnCrows.forEach(function (c) { var y = yOf(c.t), s = (ph ? 0.9 : 1.3) * S * c.t * 1.3, up = c.hop > 0 ? Math.sin((0.35 - c.hop) / 0.35 * Math.PI) * 6 * s : 0; cb.save(); cb.translate(c.x, y - up); cb.scale(c.d, 1); pointgrey_crow(cb, s, 0, true, dk); cb.restore(); });
      // falling leaves
      leaves.forEach(function (l) { if (!l) return; var s = l.s, fl = l.rest ? 0.4 : Math.cos(tt * 2 + l.ph); cb.save(); cb.globalAlpha = l.a * (l.rest ? Math.max(0, 1 - l.rest / 6) : 1); cb.translate(l.x, l.y); cb.rotate(l.rest ? l.ph : Math.sin(tt * 1.3 + l.ph) * 0.9 + l.ph); cb.scale(0.35 + 0.65 * Math.abs(fl), l.rest ? 0.5 : 1); cb.drawImage(LS[l.k], -s, -s, s * 2, s * 2); cb.restore(); });
      // tossed caps
      caps.forEach(function (c) { cb.save(); cb.globalAlpha = Math.min(1, (8 - c.age) / 1.5); cb.translate(c.x, c.y); pointgrey_cap(cb, c.s, c.rot, c.tw, dk); cb.restore(); });
    },
    finish: function (t) { T0 = t; nextChime = t + 0.2; rings.length = 0;
      for (i = 0; i < (ph ? 12 : 22); i++) { var fl = flyer(true); fl.y = yOf(0.2 + Math.random() * 0.3) - 40 * S; flyers.push(fl); }
      var src = people.filter(function (p) { return p.t > 0.25; }); for (i = 0; i < (ph ? 10 : 16); i++) { var p = src.length ? src[i % src.length] : null, xy = p ? personXY(p) : [M.cx + (Math.random() - 0.5) * W * 0.3, yOf(0.6)], s0 = p ? p.t : 0.6;
        caps.push({x: xy[0] + (Math.random() - 0.5) * 30 * S, y: xy[1] - 40 * S * s0, vx: (Math.random() - 0.5) * 120 * S, vy: -(280 + Math.random() * 160) * S * (ph ? 0.8 : 1), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 8, tw: Math.random() * 6, vt: 4 + Math.random() * 6, s: (ph ? 0.9 : 1.3) * S * (0.6 + s0 * 0.6), age: -i * 0.05}); } }
  };
};
UIC.pointgrey = {L: ['#1E3A68', '#12264A', 'rgba(255,255,255,0.86)', '#16233A', '#4E5B70', '#1E4A8C', '#1E4A8C', '#C8901E', '#FFFFFF'], D: ['#1B2652', '#0A1330', 'rgba(14,22,48,0.8)', '#EEF2FA', '#A9B4CC', '#F2B84A', '#F2B84A', '#F7CF7A', '#14182A']};
