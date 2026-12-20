// -- batch snowriver engines
function snowriver_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function snowriver_env(T, a, b, c, d) { if (T < a || T > d) return 0; if (T < b) return snowriver_ease((T - a) / (b - a)); if (T <= c) return 1; return 1 - snowriver_ease((T - c) / (d - c)); }
// small offscreen canvas, drawn at k times the size, centred on (w/2, h/2)
function snowriver_sprite(w, h, k, fn) { var cv = document.createElement('canvas'); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k); var o = cv.getContext('2d'); o.scale(k, k); o.translate(w / 2, h / 2); o.lineJoin = o.lineCap = 'round'; fn(o); cv.w = w; cv.h = h; return cv; }
// a soft round blob of colour that fades out at radius r
function snowriver_blob(o, r, col, a0, mid) { var g = o.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, col + a0 + ')'); g.addColorStop(mid || 0.5, col + (a0 * 0.6) + ')'); g.addColorStop(1, col + '0)'); o.fillStyle = g; o.beginPath(); o.arc(0, 0, r, 0, 7); o.fill(); }
// a dabbling duck on the water, facing right, waterline at y = 0
function snowriver_duck(c, s, drake, dk, bob) {
  var body = drake ? (dk ? '#5A5E66' : '#B9BBBE') : (dk ? '#4A3A2E' : '#94704E'), dark = dk ? '#14161C' : '#2A2A30';
  c.save(); c.translate(0, bob); c.scale(s, s);
  c.fillStyle = drake ? dark : (dk ? '#3A2C22' : '#6E5038'); c.beginPath(); c.moveTo(-12, -4); c.lineTo(-17, -7.4); c.lineTo(-15, -2.4); c.closePath(); c.fill();
  c.fillStyle = body; c.beginPath(); c.ellipse(-1, -3.6, 12.6, 4.6, 0, Math.PI, 0); c.lineTo(11, -1); c.quadraticCurveTo(0, 1, -13, -1.4); c.closePath(); c.fill();
  if (drake) { c.fillStyle = dk ? '#4A2A22' : '#7A4632'; c.beginPath(); c.ellipse(8, -4.6, 4.6, 4, 0, 0, 7); c.fill(); }
  else { c.strokeStyle = dk ? 'rgba(20,14,10,0.5)' : 'rgba(70,46,26,0.55)'; c.lineWidth = 0.7; for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-8 + i * 4, -6); c.lineTo(-5 + i * 4, -3.4); c.stroke(); } }
  c.fillStyle = drake ? (dk ? '#1E4030' : '#2F6B4A') : body; c.beginPath(); c.moveTo(6, -6); c.quadraticCurveTo(8, -11, 10, -12.6); c.lineTo(12.4, -11.4); c.quadraticCurveTo(11.4, -8, 11.4, -5); c.closePath(); c.fill();
  c.beginPath(); c.arc(11, -13, 3.4, 0, 7); c.fill();
  if (drake) { c.fillStyle = dk ? '#8A8E96' : '#FFFFFF'; c.fillRect(7.4, -8.4, 4.4, 1); }
  c.fillStyle = drake ? (dk ? '#A89030' : '#E8C440') : (dk ? '#A0602A' : '#E08A3A'); c.beginPath(); c.moveTo(13.6, -13.8); c.quadraticCurveTo(17.6, -13.4, 18, -12); c.quadraticCurveTo(16, -11.4, 13.8, -11.8); c.closePath(); c.fill();
  c.fillStyle = dk ? '#05060A' : '#141418'; c.beginPath(); c.arc(11.6, -14, 0.8, 0, 7); c.fill();
  c.restore(); }
// a river otter's head and shoulders, waterline at y = 0
function snowriver_otter(c, s, look, dk) {
  var fur = dk ? '#3A2A22' : '#6E4E3A', pale = dk ? '#7A6A5A' : '#DCC6A8';
  c.save(); c.scale(s, s);
  c.fillStyle = fur; c.beginPath(); c.ellipse(0, 2, 12, 9, 0, Math.PI, 0); c.fill();
  c.beginPath(); c.ellipse(0, -11, 9.4, 8.6, 0, 0, 7); c.fill();
  c.beginPath(); c.arc(-7.4, -17, 2.6, 0, 7); c.arc(7.4, -17, 2.6, 0, 7); c.fill();
  c.fillStyle = pale; c.beginPath(); c.ellipse(look * 1.2, -6.6, 6, 4, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(0, 0, 6, 4, 0, Math.PI, 0); c.fill();
  c.fillStyle = dk ? '#0A0808' : '#1E140E'; c.beginPath(); c.ellipse(look * 1.6, -9, 2.2, 1.5, 0, 0, 7); c.fill();
  c.beginPath(); c.arc(-3.8 + look * 1.4, -13, 1.4, 0, 7); c.arc(3.8 + look * 1.4, -13, 1.4, 0, 7); c.fill();
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(-3.3 + look * 1.4, -13.5, 0.5, 0, 7); c.arc(4.3 + look * 1.4, -13.5, 0.5, 0, 7); c.fill();
  c.strokeStyle = dk ? 'rgba(200,190,170,0.4)' : 'rgba(255,255,255,0.75)'; c.lineWidth = 0.5; c.beginPath();
  [-1, 1].forEach(function (d) { c.moveTo(look * 1.2 + d * 4, -6.4); c.lineTo(look * 1.2 + d * 10, -7.6); c.moveTo(look * 1.2 + d * 4, -5.4); c.lineTo(look * 1.2 + d * 10, -4.6); }); c.stroke();
  c.restore(); }
// a four-pointed glint
function snowriver_glint(c, x, y, r) { var k = r * 0.18; c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x + k, y - k, x + r, y); c.quadraticCurveTo(x + k, y + k, x, y + r); c.quadraticCurveTo(x - k, y + k, x - r, y); c.quadraticCurveTo(x - k, y - k, x, y - r); c.fill(); }

ENGINES.snowriver = function (A, v, dk) {
  var W = v.bw, H = v.bh, ph = !v.desk, C = A.C, S = A.S, hz = A.hz, T0 = -99, i;
  var wl = function (x) { return snowriver_yAt(A.wl, x); };
  var riverClip = new Path2D(); riverClip.moveTo(-40, H + 40); A.wl.forEach(function (p) { riverClip.lineTo(p[0], p[1] + 2); }); riverClip.lineTo(W + 40, H + 40); riverClip.closePath();
  var snowCol = dk ? 'rgba(214,226,246,' : 'rgba(255,255,255,', rimCol = dk ? 'rgba(120,140,180,' : 'rgba(150,162,180,';
  var FLAKE = snowriver_sprite(16, 16, 3, function (o) { snowriver_blob(o, 8, rimCol, dk ? 0.3 : 0.45, 0.6); snowriver_blob(o, 5, snowCol, 1, 0.55); });
  var FOG = snowriver_sprite(420, 100, 0.6, function (o) { o.save(); o.scale(1, 100 / 420); snowriver_blob(o, 210, dk ? 'rgba(110,124,156,' : 'rgba(232,236,240,', 1, 0.45); o.restore(); });
  var SMOKE = snowriver_sprite(32, 32, 2, function (o) { snowriver_blob(o, 16, dk ? 'rgba(150,160,182,' : 'rgba(150,156,166,', 1, 0.5); });
  var GLOW = snowriver_sprite(64, 64, 1, function (o) { snowriver_blob(o, 32, dk ? 'rgba(255,190,100,' : 'rgba(255,220,160,', 1, 0.3); });
  var SUN = snowriver_sprite(256, 256, 0.5, function (o) { snowriver_blob(o, 128, dk ? 'rgba(200,220,255,' : 'rgba(255,238,196,', 1, 0.35); });
  // snow: a far fall behind the bank and the cabin, a near one in front of everything
  function flake(near, fresh) { var z = near ? 0.75 + Math.random() * 0.6 : 0.35 + Math.random() * 0.35;
    return {x: Math.random() * (W + 80) - 40, y: fresh ? Math.random() * H : -10 - Math.random() * 40, r: (near ? 2.4 : 1.4) * z * (ph ? 0.85 : 1) * Math.max(0.8, S), vy: (near ? 30 : 16) * z + Math.random() * 6, ph: Math.random() * 6.28, w: 0.5 + Math.random() * 0.9, z: z}; }
  var farS = [], nearS = [];
  for (i = 0; i < (ph ? 45 : 90); i++) farS.push(flake(false, true));
  for (i = 0; i < (ph ? 20 : 40); i++) nearS.push(flake(true, true));
  var fogs = [0, 1, 2, 3, 4].map(function (k) { return {x: hash(k + 2) * (W + 400) - 200, y: A.yTop + (hz - A.yTop) * (0.05 + hash(k + 9) * 0.55), s: (ph ? 0.6 : 1) * (0.7 + hash(k + 4) * 0.7), v: 3 + hash(k + 6) * 5, a: 0.45 + hash(k + 1) * 0.4}; });
  var glints = []; for (i = 0; i < (ph ? 26 : 50); i++) { var gy = hz + 8 + Math.pow(Math.random(), 0.85) * (H - hz - 8); glints.push({x: Math.random() * W, y: gy, d: (gy - hz) / (H - hz), ph: Math.random() * 6.28}); }
  var ducks = {x: W * 0.3, y: hz + (H - hz) * (ph ? 0.2 : 0.17), dir: 1, s: S * (ph ? 0.8 : 0.95)};
  var smoke = [], nextSmoke = 0, plops = [], nextPlop = 3, rings = [], gust = [], gustAt = 0, sparkT = [];
  var otter = {x: W * (ph ? 0.5 : 0.44), y: hz + (H - hz) * (ph ? 0.5 : 0.46), s: S * (ph ? 1 : 1.2)};
  function ring(x, y, r0, big) { rings.push({x: x, y: y, r: r0 || 3, age: 0, big: big || 1}); }
  var ringC = dk ? 'rgba(150,170,205,' : 'rgba(240,244,248,';
  return {
    step: function (dt, t, f) {
      var T = t - T0, wind = Math.sin(t * 0.13) * 6 - 3;
      [farS, nearS].forEach(function (list, near) { list.forEach(function (p, j) { p.y += p.vy * dt * f.s; p.x += (Math.sin(t * p.w + p.ph) * 10 * p.z * f.a + wind * p.z) * dt;
        if (p.y > H + 10 || p.x < -50 || p.x > W + 50) list[j] = flake(!!near, false); }); });
      fogs.forEach(function (g) { g.x += g.v * dt * f.s; if (g.x - 210 * g.s > W + 40) g.x = -260 * g.s; });
      glints.forEach(function (g) { g.x += (4 + g.d * 22) * S * dt * f.s; if (g.x > W + 30) { g.x = -30; g.ph = Math.random() * 6.28; } });
      ducks.x += ducks.dir * 4 * S * dt * f.s; if (ducks.x > W * 0.86 && ducks.dir > 0) ducks.dir = -1; if (ducks.x < W * 0.14 && ducks.dir < 0) ducks.dir = 1;
      if (t > nextSmoke) { nextSmoke = t + 0.5; smoke.push({x: A.cab.chim[0], y: A.cab.chim[1], t0: t, ph: Math.random() * 6.28}); }
      smoke = smoke.filter(function (p) { return t - p.t0 < 8; });
      if (t > nextPlop && A.plops.length) { nextPlop = t + 4 + Math.random() * 6; var pp = A.plops[Math.floor(Math.random() * A.plops.length)];
        for (i = 0; i < 12; i++) plops.push({x: pp[0] + (Math.random() - 0.5) * 6 * S, y: pp[1], vx: (Math.random() - 0.5) * 14, vy: Math.random() * 10, r: (0.8 + Math.random() * 1.4) * S, age: 0}); }
      plops.forEach(function (p) { p.age += dt; p.vy += 90 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }); plops = plops.filter(function (p) { return p.age < 2.2; });
      rings.forEach(function (r) { r.age += dt; }); rings = rings.filter(function (r) { return r.age < 2.6; });
      if (gustAt && t > gustAt) { gustAt = 0; for (i = 0; i < (ph ? 40 : 80); i++) gust.push({x: -30 - Math.random() * W * 0.5, y: Math.random() * H * 0.9, vx: (ph ? 110 : 180) + Math.random() * 120, ph: Math.random() * 6.28, w: 1.5 + Math.random() * 2, r: (2 + Math.random() * 2.4) * Math.max(0.8, S)}); }
      gust.forEach(function (g) { g.x += g.vx * dt; g.y += Math.sin(t * g.w + g.ph) * 70 * dt + 8 * dt; }); gust = gust.filter(function (g) { return g.x < W + 40; });
      if (T > 2.2 && T < 2.3 && !otter.up) { otter.up = 1; ring(otter.x, otter.y, 5, 1.6); }
      if (T > 8.2 && otter.up === 1) { otter.up = 2; ring(otter.x, otter.y, 5, 1.4); }
      if (T > 12) otter.up = 0;
    },
    draw: function (ca, cb, t, f) {
      var tt = t * f.s, T = t - T0, j;
      // behind the far bank's trees and the cabin: mist on the hill, the far snowfall
      fogs.forEach(function (g) { ca.globalAlpha = g.a * (dk ? 0.6 : 0.85); ca.drawImage(FOG, g.x - 210 * g.s, g.y - 50 * g.s, 420 * g.s, 100 * g.s); }); ca.globalAlpha = 1;
      // the finish: the clouds thin and light breaks over the hill
      var sun = snowriver_env(T, 0.3, 2, 7.5, 10.5);
      if (sun > 0) { ca.save(); ca.globalAlpha = sun * (dk ? 0.5 : 0.75); var sr = Math.max(W, H) * 0.7; ca.drawImage(SUN, W * 0.78 - sr / 2, A.yTop - sr / 2, sr, sr);
        ca.globalAlpha = sun * (dk ? 0.12 : 0.2); ca.fillStyle = dk ? '#DCE8FF' : '#FFF4D8';
        for (j = 0; j < 4; j++) { var bx = W * (0.5 + j * 0.13) + Math.sin(tt * 0.3 + j) * 10; ca.beginPath(); ca.moveTo(bx, -10); ca.lineTo(bx + W * 0.05, -10); ca.lineTo(bx - W * 0.12, hz); ca.lineTo(bx - W * 0.2, hz); ca.closePath(); ca.fill(); }
        ca.restore(); }
      farS.forEach(function (p) { var s = p.r * 2; ca.drawImage(FLAKE, p.x - s, p.y - s, s * 2, s * 2); });
      plops.forEach(function (p) { var a = 1 - p.age / 2.2, s = p.r * 2; ca.globalAlpha = a; ca.drawImage(FLAKE, p.x - s, p.y - s, s * 2, s * 2); }); ca.globalAlpha = 1;
      // on the river: drifting glints, rings, the ducks, the otter, and the cabin's light by night
      ca.save(); ca.clip(riverClip);
      glints.forEach(function (g) { var a = Math.max(0, Math.sin(tt * 1.1 + g.ph)) * (0.25 + g.d * 0.35); if (a < 0.02) return; ca.strokeStyle = ringC + a + ')'; ca.lineWidth = (0.8 + g.d * 1.2) * S;
        var len = (6 + g.d * 24) * S; ca.beginPath(); ca.moveTo(g.x, g.y); ca.lineTo(g.x + len, g.y); ca.stroke(); });
      if (dk) { var cbx = A.cab.x; for (j = 0; j < 14; j++) { var yy = wl(cbx) + 6 + j * 5 * S, a2 = (0.35 - j * 0.02) * (0.6 + 0.4 * Math.sin(tt * 2 + j * 1.7)); ca.fillStyle = 'rgba(255,190,110,' + Math.max(0, a2) + ')'; var ww = (20 + Math.sin(tt * 1.3 + j) * 8) * S; ca.fillRect(cbx - ww / 2 + Math.sin(tt + j) * 6, yy, ww, 1.4 * S); } }
      rings.forEach(function (r) { var u = r.age / 2.6; ca.strokeStyle = ringC + (0.7 * (1 - u)) + ')'; ca.lineWidth = 1.2; ca.beginPath(); ca.ellipse(r.x, r.y, (r.r + u * 30 * r.big) * S, (r.r + u * 30 * r.big) * S * 0.26, 0, 0, 7); ca.stroke(); });
      [0].forEach(function (k) { var dx = ducks.x - ducks.dir * k * 30 * ducks.s, dy = ducks.y + k * 4 * S, bob = Math.sin(tt * 2.2 + k * 1.3) * 0.8;
        ca.strokeStyle = ringC + '0.45)'; ca.lineWidth = 1; ca.beginPath(); ca.moveTo(dx - ducks.dir * 2 * ducks.s, dy); ca.lineTo(dx - ducks.dir * 26 * ducks.s, dy - 4 * ducks.s); ca.moveTo(dx - ducks.dir * 2 * ducks.s, dy + 1); ca.lineTo(dx - ducks.dir * 24 * ducks.s, dy + 5 * ducks.s); ca.stroke();
        ca.save(); ca.translate(dx, dy); ca.scale(ducks.dir, 1); snowriver_duck(ca, ducks.s * 0.9, !k, dk, bob); ca.restore(); });
      if (otter.up) { var rise = otter.up === 1 ? snowriver_ease((T - 2.2) / 0.6) : 1 - snowriver_ease((T - 8.2) / 0.7), look = Math.sin(T * 1.3) * 0.8;
        if (rise > 0) { ca.save(); ca.beginPath(); ca.rect(otter.x - 40 * S, otter.y - 60 * S, 80 * S, 60 * S + 1); ca.clip(); ca.translate(otter.x, otter.y + (1 - rise) * 24 * otter.s + Math.sin(tt * 2) * 0.8); snowriver_otter(ca, otter.s, look, dk); ca.restore();
          ca.strokeStyle = ringC + (0.55 * rise) + ')'; ca.lineWidth = 1.1; ca.beginPath(); ca.ellipse(otter.x, otter.y + 1, 14 * otter.s, 3 * otter.s, 0, 0, 7); ca.stroke(); } }
      ca.restore();
      // in front of the bank: chimney smoke, lit windows by night, sparkles, the near snowfall
      smoke.forEach(function (p) { var u = (t - p.t0) / 8, cu = A.cab.u, r = (3 + u * 14) * cu; cb.globalAlpha = (1 - u) * Math.min(1, u * 8) * (dk ? 0.55 : 0.7);
        cb.drawImage(SMOKE, p.x + u * 40 * cu + Math.sin(u * 5 + p.ph) * 5 * cu - r, p.y - u * 80 * cu - r, r * 2, r * 2); }); cb.globalAlpha = 1;
      cb.save(); cb.globalCompositeOperation = 'lighter'; A.cab.wins.forEach(function (w, k) { var fl = 0.8 + 0.2 * flick(tt * 0.5, k), r = w[2] * (dk ? 1.9 : 1.2); cb.globalAlpha = fl * (dk ? 0.7 : 0.35); cb.drawImage(GLOW, w[0] + w[2] / 2 - r, w[1] + w[3] / 2 - r, r * 2, r * 2); });
      if (dk) { var lr = 9 * A.cab.u; cb.globalAlpha = 0.5 + 0.1 * flick(tt * 0.7, 9); cb.drawImage(GLOW, A.cab.lamp[0] - lr, A.cab.lamp[1] - lr, lr * 2, lr * 2); } cb.restore();
      var sp = snowriver_env(T, 0.8, 1.6, 8, 10);
      if (sp > 0) { cb.fillStyle = dk ? 'rgba(220,232,255,0.95)' : 'rgba(255,255,255,0.98)'; A.sparks.forEach(function (p, k) { var a = sp * Math.max(0, Math.sin(tt * 3 + k * 2.3)); if (a < 0.05) return; cb.globalAlpha = a; snowriver_glint(cb, p[0], p[1], (2.5 + 2.5 * a) * S); }); cb.globalAlpha = 1; }
      nearS.forEach(function (p) { var s = p.r * 2; cb.drawImage(FLAKE, p.x - s, p.y - s, s * 2, s * 2); });
      gust.forEach(function (g) { var s = g.r * 2; cb.drawImage(FLAKE, g.x - s, g.y - s, s * 2, s * 2); });
    },
    finish: function (t) { T0 = t; gustAt = t + 1; otter.up = 0; }
  };
};
UIC.snowriver = {L: ['#55626E', '#36414C', 'rgba(255,255,255,0.86)', '#1C2630', '#56636E', '#3C6E5C', '#3C6E5C', '#5A8A74', '#FFFFFF'], D: ['#222C3E', '#0E1524', 'rgba(16,22,34,0.8)', '#EEF2F6', '#A8B4C2', '#F2C27A', '#F2C27A', '#F7D49E', '#1A1610']};
