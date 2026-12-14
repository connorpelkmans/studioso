// -- batch diner engines
function diner_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function diner_env(T, a, b, c, d) { if (T < a || T > d) return 0; if (T < b) return diner_ease((T - a) / (b - a)); if (T <= c) return 1; return 1 - diner_ease((T - c) / (d - c)); }
var diner_gc = null;
function diner_ctx() { return diner_gc || (diner_gc = document.createElement('canvas').getContext('2d')); }
// a radial glow centred on 0,0 with radius 1, fading out
function diner_rg(col) { var g = diner_ctx().createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col); g.addColorStop(0.35, col.replace(/[\d.]+\)$/, function (a) { return (parseFloat(a) * 0.45) + ')'; })); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); return g; }
function diner_dot(c, g, x, y, r, a) { if (a <= 0.003 || r <= 0) return; c.save(); c.globalAlpha = Math.min(1, a); c.translate(x, y); c.scale(r, r); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }
// an eighth note (or two joined ones), s tall, centred on 0,0
function diner_noteDraw(c, s, two) { c.beginPath(); c.ellipse(-s * 0.18, s * 0.34, s * 0.21, s * 0.15, -0.4, 0, 7); c.fill(); c.fillRect(-s * 0.02, -s * 0.5, s * 0.09, s * 0.86);
  if (two) { c.beginPath(); c.ellipse(s * 0.42, s * 0.24, s * 0.21, s * 0.15, -0.4, 0, 7); c.fill(); c.fillRect(s * 0.58, -s * 0.6, s * 0.09, s * 0.86); c.beginPath(); c.moveTo(-s * 0.02, -s * 0.5); c.lineTo(s * 0.67, -s * 0.6); c.lineTo(s * 0.67, -s * 0.44); c.lineTo(-s * 0.02, -s * 0.34); c.closePath(); c.fill(); }
  else { c.beginPath(); c.moveTo(s * 0.07, -s * 0.5); c.quadraticCurveTo(s * 0.42, -s * 0.3, s * 0.3, -s * 0.06); c.quadraticCurveTo(s * 0.3, -s * 0.24, s * 0.07, -s * 0.3); c.closePath(); c.fill(); } }
ENGINES.diner = function (A, v, dk) {
  var W = v.bw, H = v.bh, ph = A.ph, S = A.S, T0 = -99, i;
  var J = A.juke, ARCH = dk ? ['#FF4F6A', '#FF9A3A', '#FFD84A', '#4AD88A', '#3AB8FF', '#B47AFF'] : ['#FF5A6A', '#FFA03A', '#FFE05A', '#5AD08A', '#4AB6F2', '#B07AF2'];
  var glowJuke = diner_rg('rgba(255,170,90,0.5)'), glowWarm = diner_rg('rgba(255,214,140,0.6)'), glowBulb = diner_rg('rgba(255,230,150,0.9)'), glowHead = diner_rg('rgba(255,240,190,0.8)'), glowTail = diner_rg('rgba(255,60,60,0.7)');
  // cars passing outside
  var CP = diner_carParts(1), CAR = {}; ['body', 'fin', 'top', 'glass', 'trim', 'tyre', 'wall', 'hub'].forEach(function (k) { CAR[k] = new Path2D(CP[k]); });
  var CARC = dk ? [['#3A6A7A', '#C8C2B4'], ['#8A3A52', '#C8C2B4'], ['#8A7A2A', '#C8C2B4'], ['#5A4A8A', '#C8C2B4']] : [['#7FD3D0', '#FFFFFF'], ['#FF8FA8', '#FFFFFF'], ['#FFD35C', '#FFFFFF'], ['#B9A2F0', '#FFFFFF'], ['#E0303E', '#FFFFFF']];
  var cars = [], nextCar = 1.5, carS = (ph ? 0.5 : 0.72) * S, RD = A.road;
  function car() { var d = Math.random() < 0.5 ? 1 : -1, P = A.panes, x0 = P[0][0] - 60 * carS, x1 = P[1][0] + P[1][2] + 60 * carS;
    return {x: d > 0 ? x0 : x1, d: d, v: (40 + Math.random() * 40) * S * (ph ? 0.7 : 1), c: CARC[Math.floor(Math.random() * CARC.length)], y: RD[0] + RD[1] * (d > 0 ? 0.82 : 0.48), s: carS * (d > 0 ? 1 : 0.9), end: d > 0 ? x1 : x0, w: 0}; }
  var clouds = dk ? [] : [0, 1].map(function (k) { return {x: A.win[0] + (A.win[2] - A.win[0]) * (0.2 + k * 0.5), y: A.win[1] + (A.win[3] - A.win[1]) * (0.22 + k * 0.08), v: 4 + k * 3, s: (ph ? 0.6 : 1) * S * (0.7 + k * 0.2)}; });
  // notes from the jukebox
  var notes = [], nextNote = 0.5, bubbles = [];
  J.tubes.forEach(function (tb, q) { for (i = 0; i < 6; i++) bubbles.push({q: q, y: tb[1] + (tb[2] - tb[1]) * Math.random(), r: (0.12 + Math.random() * 0.12) * J.tubeW, v: (14 + Math.random() * 14) * S, ph: Math.random() * 6}); });
  function note(burst) { return {x: J.x + (Math.random() - 0.5) * J.r * (burst ? 1.4 : 0.9), y: J.top + J.r * (burst ? 0.3 : 0.6), vx: (Math.random() - 0.5) * (burst ? 90 : 18) * S - (burst ? 0 : 8 * S), vy: -(burst ? 80 + Math.random() * 90 : 22 + Math.random() * 14) * S,
    s: (ph ? 11 : 16) * S * (0.8 + Math.random() * 0.6), c: ARCH[Math.floor(Math.random() * ARCH.length)], two: Math.random() < 0.35, age: 0, life: burst ? 3.4 : 5.5, ph: Math.random() * 6, rot: (Math.random() - 0.5) * 0.4}; }
  // the griddle's sizzle: puffs of steam rising off the patties in the kitchen
  var puffs = [], nextPuff = 0, Gr = A.grill;
  // steam off the coffee
  var steam = [], nextSteam = 0;
  var rings = [];
  return {
    step: function (dt, t, f) {
      var T = t - T0, k;
      if (t > nextCar) { nextCar = t + 3 + Math.random() * 6; if (cars.length < 3) cars.push(car()); }
      cars.forEach(function (c) { c.x += c.d * c.v * dt * f.s; c.w += c.v * dt * f.s / (7 * c.s); }); cars = cars.filter(function (c) { return c.d > 0 ? c.x < c.end : c.x > c.end; });
      clouds.forEach(function (c) { c.x += c.v * dt * f.s; if (c.x > A.win[2] + 60 * c.s) c.x = A.win[0] - 60 * c.s; });
      var busy = diner_env(T, 0, 0.3, 4, 5.5);
      if (t > nextNote) { nextNote = t + (1.1 + Math.random() * 0.8) / (1 + busy * 2); notes.push(note(false)); }
      notes.forEach(function (n) { n.age += dt; if (n.age < 0) return; n.x += (n.vx + Math.sin(n.age * 2 + n.ph) * 14 * S) * dt * f.s; n.y += n.vy * dt * f.s; n.vy *= Math.pow(0.85, dt); n.vx *= Math.pow(0.6, dt); }); notes = notes.filter(function (n) { return n.age < n.life; });
      bubbles.forEach(function (b) { var tb = J.tubes[b.q]; b.y -= b.v * dt * f.s * (1 + busy); if (b.y < tb[1] + b.r * 2) b.y = tb[2] - b.r * 2; });
      if (t > nextPuff) { nextPuff = t + (0.35 + Math.random() * 0.3) / (1 + busy * 2); var gp = Gr.p[Math.floor(Math.random() * Gr.p.length)]; puffs.push({x: gp + (Math.random() - 0.5) * Gr.r, y: Gr.y, age: 0, life: 2 + Math.random(), r: Gr.r * (0.35 + Math.random() * 0.3), ph: Math.random() * 6}); }
      puffs.forEach(function (q) { q.age += dt; q.y -= (10 + busy * 14) * S * dt * f.s; }); puffs = puffs.filter(function (q) { return q.age < q.life; });
      if (t > nextSteam) { nextSteam = t + 0.7; steam.push({age: 0, x: (Math.random() - 0.5) * 6, ph: Math.random() * 6}); }
      steam.forEach(function (s) { s.age += dt; }); steam = steam.filter(function (s) { return s.age < 3; });
      rings.forEach(function (r) { r.age += dt; }); rings = rings.filter(function (r) { return r.age < 1.6; });
    },
    draw: function (ca, cb, t, f) {
      var tt = t * f.s, T = t - T0, busy = diner_env(T, 0, 0.3, 4, 5.5), k, P = A.panes;
      // ---- outside, through the window panes
      ca.save(); ca.beginPath(); P.forEach(function (p) { ca.rect(p[0], p[1], p[2], p[3]); }); ca.clip();
      clouds.forEach(function (c) { ca.fillStyle = 'rgba(255,255,255,0.9)'; ca.beginPath(); ca.ellipse(c.x, c.y, 30 * c.s, 6 * c.s, 0, 0, 7); ca.arc(c.x - 10 * c.s, c.y - 5 * c.s, 10 * c.s, 0, 7); ca.arc(c.x + 6 * c.s, c.y - 8 * c.s, 12 * c.s, 0, 7); ca.fill(); });
      if (dk) for (k = 0; k < (ph ? 6 : 12); k++) { var sx = P[0][0] + hash(k + 70) * (P[1][0] + P[1][2] - P[0][0]), sy = P[0][1] + hash(k + 71) * (A.gy - P[0][1]) * 0.6, al = 0.3 + 0.6 * Math.max(0, Math.sin(tt * 1.4 + k * 2.3)); ca.fillStyle = 'rgba(255,248,225,' + al + ')'; ca.fillRect(sx - 1.4, sy - 0.4, 2.8, 0.8); ca.fillRect(sx - 0.4, sy - 1.4, 0.8, 2.8); }
      // the roadside arrow's bulbs chase towards the diner
      var nb = A.bulbs.length, head = Math.floor(tt * 7) % (nb + 3);
      A.bulbs.forEach(function (b, j) { var on = j <= head && j > head - 4 ? 1 - (head - j) * 0.25 : 0; if (busy > 0) on = Math.max(on, 0.5 + 0.5 * Math.sin(tt * 20 + j)); if (on <= 0) return;
        if (dk) { ca.save(); ca.globalCompositeOperation = 'lighter'; diner_dot(ca, glowBulb, b[0], b[1], 7 * S + 2, on * 0.9); ca.restore(); }
        ca.fillStyle = 'rgba(255,250,215,' + on + ')'; ca.beginPath(); ca.arc(b[0], b[1], 2.2 * S + 0.7, 0, 7); ca.fill(); });
      cars.forEach(function (c) { ca.save(); ca.translate(c.x, c.y); ca.scale(c.d * c.s, c.s);
        if (dk) { ca.save(); ca.globalCompositeOperation = 'lighter'; diner_dot(ca, glowHead, CP.lightF[0] + 8, CP.lightF[1], 22, 0.8); diner_dot(ca, glowTail, CP.lightB[0], CP.lightB[1], 8, 0.8); ca.restore(); }
        ca.fillStyle = c.c[0]; ca.fill(CAR.body); ca.fill(CAR.fin); ca.fillStyle = c.c[1]; ca.fill(CAR.top); ca.fillStyle = dk ? '#FFD88A' : '#2A3A4A'; ca.fill(CAR.glass);
        ca.fillStyle = dk ? '#7A8496' : '#E6ECF0'; ca.fill(CAR.trim); ca.fillStyle = '#1A1A20'; ca.fill(CAR.tyre); ca.fillStyle = dk ? '#B8B8C2' : '#F4F4F4'; ca.fill(CAR.wall); ca.fillStyle = dk ? '#3E4656' : '#8F9CA8'; ca.fill(CAR.hub);
        ca.strokeStyle = dk ? '#3E4656' : '#8F9CA8'; ca.lineWidth = 1; [-27, 28].forEach(function (wx) { ca.beginPath(); ca.moveTo(wx + Math.cos(c.w) * 4, -5 + Math.sin(c.w) * 4); ca.lineTo(wx - Math.cos(c.w) * 4, -5 - Math.sin(c.w) * 4); ca.stroke(); });
        ca.restore(); });
      ca.restore();
      // ---- the ceiling's neon tube and the pendant lamps glow by night
      if (dk) { ca.save(); ca.globalCompositeOperation = 'lighter'; var gt = ca.createLinearGradient(0, A.tube[0] - 18 * S, 0, A.tube[0] + 26 * S); gt.addColorStop(0, 'rgba(255,80,160,0)'); gt.addColorStop(0.45, 'rgba(255,80,160,0.28)'); gt.addColorStop(1, 'rgba(255,80,160,0)');
        ca.fillStyle = gt; ca.fillRect(-40, A.tube[0] - 18 * S, W + 80, 44 * S);
        A.lamps.forEach(function (l) { diner_dot(ca, glowWarm, l[0], l[1] + 10 * S, 46 * S, 0.55); }); ca.restore(); }
      // ---- the neon sign: a glow round the tubes, and the E that never quite stays lit
      var Sg = A.sign, flick = (Math.sin(tt * 0.9) > 0.93 && Math.sin(tt * 37) > 0) || (busy > 0 && Math.sin(tt * 24) > 0.2);
      ca.save(); ca.lineCap = 'round'; ca.lineJoin = 'round';
      if (dk || busy > 0) { ca.globalCompositeOperation = 'lighter';
        [[Sg.w * 3.4, 0.1], [Sg.w * 1.8, 0.2]].forEach(function (q) { ca.strokeStyle = 'rgba(255,80,160,' + (q[1] * (dk ? 1 : busy) * (0.9 + 0.1 * Math.sin(tt * 50))) + ')'; ca.lineWidth = q[0];
          Sg.letters.forEach(function (pl, j) { if (flick && j >= 4 && j <= 5) return; ca.beginPath(); pl.forEach(function (p, n) { if (n) ca.lineTo(p[0], p[1]); else ca.moveTo(p[0], p[1]); }); ca.stroke(); }); });
        ca.globalCompositeOperation = 'source-over'; }
      if (flick) { ca.strokeStyle = dk ? '#5A2A44' : '#B87A98'; ca.lineWidth = Sg.w * 1.05; Sg.letters.slice(4, 6).forEach(function (pl) { ca.beginPath(); pl.forEach(function (p, n) { if (n) ca.lineTo(p[0], p[1]); else ca.moveTo(p[0], p[1]); }); ca.stroke(); }); }
      ca.restore();
      // ---- the clock keeps the real time
      var now = new Date(), hr = (now.getHours() % 12 + now.getMinutes() / 60) / 12 * Math.PI * 2, mn = (now.getMinutes() + now.getSeconds() / 60) / 60 * Math.PI * 2, sc = now.getSeconds() / 60 * Math.PI * 2, K = A.clock;
      ca.strokeStyle = dk ? '#16161C' : '#2B2B33'; ca.lineCap = 'round'; ca.lineWidth = K[2] * 0.1; ca.beginPath(); ca.moveTo(K[0], K[1]); ca.lineTo(K[0] + Math.sin(hr) * K[2] * 0.46, K[1] - Math.cos(hr) * K[2] * 0.46); ca.stroke();
      ca.lineWidth = K[2] * 0.065; ca.beginPath(); ca.moveTo(K[0], K[1]); ca.lineTo(K[0] + Math.sin(mn) * K[2] * 0.7, K[1] - Math.cos(mn) * K[2] * 0.7); ca.stroke();
      ca.strokeStyle = '#E0303E'; ca.lineWidth = Math.max(0.8, K[2] * 0.03); ca.beginPath(); ca.moveTo(K[0] - Math.sin(sc) * K[2] * 0.15, K[1] + Math.cos(sc) * K[2] * 0.15); ca.lineTo(K[0] + Math.sin(sc) * K[2] * 0.78, K[1] - Math.cos(sc) * K[2] * 0.78); ca.stroke();
      ca.fillStyle = '#E0303E'; ca.beginPath(); ca.arc(K[0], K[1], K[2] * 0.08, 0, 7); ca.fill();
      // ---- steam off the griddle, inside the pass
      var Pa = A.pass; ca.save(); ca.beginPath(); ca.rect(Pa[0], Pa[1], Pa[2] - Pa[0], Pa[3] - Pa[1]); ca.clip();
      puffs.forEach(function (q) { var u = q.age / q.life; ca.fillStyle = (dk ? 'rgba(210,205,225,' : 'rgba(255,255,255,') + (0.55 * Math.sin(u * Math.PI)) + ')'; ca.beginPath(); ca.arc(q.x + Math.sin(q.age * 2 + q.ph) * 4 * S, q.y, q.r * (1 + u * 1.4), 0, 7); ca.fill(); });
      ca.restore();
      // ---- the jukebox: the arch's light runs round, bubbles climb the tubes, the record spins
      var cyc = tt * (1.6 + busy * 6), jc = J.top + J.r;
      ca.save(); ca.lineCap = 'butt';
      [0, 1, 2].forEach(function (q) { var r = J.r - J.ab * (0.6 + q * 0.55), col = ARCH[(q + Math.floor(cyc)) % 6], pulse = 0.5 + 0.5 * Math.sin(cyc * Math.PI * 2 + q);
        ca.strokeStyle = col; ca.globalAlpha = (dk ? 0.55 : 0.4) * (0.6 + 0.4 * pulse) + busy * 0.3; ca.lineWidth = J.ab * 0.5;
        ca.beginPath(); ca.moveTo(J.x - r, J.yArch); ca.lineTo(J.x - r, jc); ca.arc(J.x, jc, r, Math.PI, Math.PI * 2); ca.lineTo(J.x + r, J.yArch); ca.stroke(); });
      ca.globalAlpha = 1; ca.restore();
      if (dk || busy > 0) { ca.save(); ca.globalCompositeOperation = 'lighter'; diner_dot(ca, glowJuke, J.x, jc, J.r * 1.6, (dk ? 0.5 : 0) + busy * 0.4); ca.restore(); }
      bubbles.forEach(function (b) { var tb = J.tubes[b.q]; ca.fillStyle = 'rgba(255,255,255,0.75)'; ca.beginPath(); ca.arc(tb[0] + J.tubeW / 2 + Math.sin(tt * 3 + b.ph) * J.tubeW * 0.12, b.y, b.r, 0, 7); ca.fill(); });
      var R = J.rec, ra = tt * 3.5; ca.strokeStyle = 'rgba(255,255,255,0.35)'; ca.lineWidth = Math.max(1, R[2] * 0.06);
      [0, Math.PI].forEach(function (o) { ca.beginPath(); ca.ellipse(R[0], R[1], R[2] * 0.72, R[2] * 0.23, 0, ra + o, ra + o + 0.6); ca.stroke(); });
      // ---- in front: steam off the coffee, notes in the air, the bell's rings
      var Mg = A.mug; cb.lineCap = 'round';
      steam.forEach(function (s) { var u = s.age / 3; cb.strokeStyle = (dk ? 'rgba(230,220,240,' : 'rgba(255,255,255,') + (0.6 * Math.sin(u * Math.PI)) + ')'; cb.lineWidth = 2.4 * Mg[2]; cb.beginPath();
        for (k = 0; k <= 8; k++) { var yy = Mg[1] - 2 * Mg[2] - (u * 34 + k * 2.6) * Mg[2], xx = Mg[0] + s.x * Mg[2] + Math.sin(k * 0.7 + s.ph + tt * 2) * 3 * Mg[2]; if (k) cb.lineTo(xx, yy); else cb.moveTo(xx, yy); } cb.stroke(); });
      notes.forEach(function (n) { if (n.age < 0) return; var u = n.age / n.life; cb.save(); cb.globalAlpha = Math.min(1, n.age * 3) * (1 - diner_ease((u - 0.6) / 0.4)); cb.translate(n.x, n.y); cb.rotate(n.rot + Math.sin(n.age * 3 + n.ph) * 0.2); cb.fillStyle = n.c; diner_noteDraw(cb, n.s, n.two); cb.restore(); });
      var Bl = A.bell; rings.forEach(function (r) { if (r.age < 0) return; var u = r.age / 1.6; cb.strokeStyle = (dk ? 'rgba(255,226,160,' : 'rgba(242,194,58,') + (0.9 * (1 - u)) + ')'; cb.lineWidth = 2.2 * S; cb.beginPath(); cb.arc(Bl[0], Bl[1] - Bl[2], Bl[2] * (1.2 + u * 3.2), -Math.PI * 0.9, -Math.PI * 0.1); cb.stroke(); });
    },
    finish: function (t) { T0 = t;
      rings.length = 0; for (i = 0; i < 3; i++) rings.push({age: -i * 0.22});
      for (i = 0; i < (ph ? 12 : 20); i++) { var n = note(true); n.age = -i * 0.04; notes.push(n); }
      nextPuff = t; }
  };
};
UIC.diner = {L: ['#D63F7A', '#A82A5E', 'rgba(255,255,255,0.86)', '#2A1E24', '#6A5A60', '#D63F7A', '#D63F7A', '#FF5F8A', '#FFFFFF'], D: ['#3A1A2C', '#1A0E18', 'rgba(26,18,30,0.8)', '#F8EEF2', '#C4B0BA', '#FF6FA8', '#FF6FA8', '#5FD8E6', '#1A0E18']};
