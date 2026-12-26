// -- batch blanketfort engines
function blanketfort_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function blanketfort_env(T, a, b, c, d) { if (T <= a || T >= d) return 0; if (T < b) return blanketfort_ease((T - a) / (b - a)); if (T <= c) return 1; return 1 - blanketfort_ease((T - c) / (d - c)); }
// a list of parts (see scenes.js) drawn on a canvas; a path is cut once and kept, unless it is marked v (it changes all the time)
var blanketfort_cut = {};
function blanketfort_path(p) { if (p.v) return new Path2D(p.d); return blanketfort_cut[p.d] || (blanketfort_cut[p.d] = new Path2D(p.d)); }
function blanketfort_run(c, list, a) { if (a == null) a = 1; if (a <= 0.004) return;
  for (var i = 0; i < list.length; i++) { var p = list[i]; if (!p) continue;
    if (p.k) { c.save(); c.translate(p.t[0], p.t[1]); if (p.t[4]) c.rotate(p.t[4] * Math.PI / 180); c.scale(p.t[2], p.t[3]); blanketfort_run(c, p.k, a); c.restore(); continue; }
    if (!p.d) continue; var q = blanketfort_path(p); c.globalAlpha = a * (p.o == null ? 1 : p.o);
    if (p.f) { c.fillStyle = p.f; c.fill(q); }
    if (p.s) { c.strokeStyle = p.s; c.lineWidth = p.w; c.lineCap = 'round'; c.lineJoin = 'round'; if (p.da) c.setLineDash(p.da.split(' ').map(Number)); c.stroke(q); if (p.da) c.setLineDash([]); } }
  c.globalAlpha = 1; }

// ---------- the shadow puppets: cut out of card, held up on skewers in the torch's beam (100 = as far as the light reaches) ----------
var blanketfort_PUP = {
  hill: 'M-190 36C-150 28 -112 30 -80 37C-40 45 6 61 60 63C104 64 140 70 190 66L190 150L-190 150Z',
  rab: 'M-30 1C-40 0 -47 -7 -44 -15C-42 -21 -36 -23 -32 -21C-31 -36 -18 -48 0 -48C4 -48 7 -47 9 -46C6 -58 14 -68 27 -67C38 -66 47 -58 50 -50C51 -44 46 -40 39 -39C33 -35 27 -34 22 -34C23 -24 23 -14 23 -6C29 -7 34 -4 34 1Z',
  ear: 'M-6 6C-13 -8 -14 -30 -6 -46C3 -37 9 -14 7 5Z',
  bird: 'M-22 6C-32 5 -42 8 -52 16L-46 3L-57 -3C-44 -5 -32 -4 -22 -7C-12 -15 4 -17 13 -12C17 -18 27 -18 30 -11L42 -6L29 -3C26 7 8 14 -6 12C-13 12 -18 9 -22 6Z',
  wing: 'M-15 -4C-18 -22 -30 -40 -48 -50L-36 -50L-44 -58C-20 -54 6 -36 13 -7Z',
  head: 'M22 26C24 4 18 -12 6 -22C22 -26 36 -34 46 -48C26 -46 8 -42 -6 -32C-10 -34 -14 -35 -18 -35L-14 -52L-28 -36C-34 -36 -40 -33 -45 -29C-56 -27 -68 -25 -78 -27C-87 -29 -95 -24 -95 -16C-95 -10 -90 -6 -84 -6L-79 5L-72 -5L-62 -5L-56 5L-49 -4L-36 -3L-31 6L-24 -1C-14 2 -6 8 0 18Z',
  jaw: 'M10 6C-2 3 -14 5 -24 9L-29 1L-36 11L-50 14L-55 6L-61 16C-71 17 -74 24 -66 28C-46 35 -18 34 6 26Z'};
// the dragon's neck, from its head down behind the hill, with its spines (in the head's own measure; `end` is how far down it goes)
function blanketfort_neck(end, sw) { var a = [], b = [], i, n = 12, sp = ''; for (i = 0; i <= n; i++) { var u = i / n, x = 14 + 32 * Math.sin(u * 2.6 + 0.1) + sw * Math.sin(u * 3) * 8, y = 14 + (end - 14) * u, w = 12 + 15 * u; a.push([x - w, y]); b.push([x + w, y - 4]); }
  for (i = 1; i < n - 1; i += 2) { var p = b[i], q = b[i + 1]; sp += 'M' + PT(p[0] - 5, p[1] - 5) + 'L' + PT(p[0] + 15, p[1] - 9) + 'L' + PT(q[0] - 4, q[1] + 4) + 'Z'; } return [blanketfort_p(a.concat(b.slice().reverse())), sp]; }

ENGINES.blanketfort = function (A, v, dk) {
  var W = v.bw, H = v.bh, g = blanketfort_lay(W, H), S = g.S, ph = g.ph, f0 = g.f, C = blanketfort_C[dk ? 'D' : 'L'], PU = blanketfort_PUP, T0 = -99, i;
  var quilt = A.quilt, win = A.win, pegs = blanketfort_pegs(g), stars = blanketfort_stars(g).map(function (s) { return {s: s, k: blanketfort_pstar(C, s.r, s.i * 11 + 2)}; }), BS = ph ? 0.72 * S : 1.02 * S;
  var bulbs = [blanketfort_bulb(C, {}, false), blanketfort_bulb(C, {}, true), blanketfort_bulb(C, {red: true}, true)], cordPeg = [0, 1, 2].map(function (k) { return blanketfort_peg(C, k); }), slip = blanketfort_peg(C, pegs[2].k), rope = blanketfort_rope(g);
  var POP = [0, 1, 2, 3].map(function (k) { return blanketfort_pop({cream: dk ? '#F3DDB2' : '#FFF6E2', creamD: dk ? '#C79A62' : '#E3CDA4', must: dk ? '#D6963C' : '#DDA23A'}, k, 0, 0, 1, 0).k; });
  var ink = dk ? '#4A3325' : '#5F4034', card = dk ? '#A9804F' : '#8F6A48', pool = dk ? C.pool : '#FFF1C4', dark = dk ? '10,11,18' : '26,32,50', lens = [g.bear[0] + blanketfort_LENS[0] * f0, g.bear[1] + blanketfort_LENS[1] * f0], LZ = {t: [g.bear[0] + 74 * f0, g.bear[1] - 46 * f0, f0, f0, 16], k: [blanketfort_F('M-22 -102C-12 -107 12 -107 22 -102Z', '#FFF7DC')]};
  var shadowOn = null, night = null, pop = [], twitch = {a: 0, next: 3}, bird = {next: dk ? 5 : 4, t0: -99}, peek = {next: 9, t0: -99, left: 0}, peg = {next: 7, t0: -99};
  // the sparrow that comes to the window sill: 54 tall, standing on 0,0
  var sF = blanketfort_F, spLegs = [blanketfort_K('M-2 -6L-2.6 .4L1.600 .6M6 -6L6.400 .4L10.600 .6', C.ink, 2.2)], sparrow = [sF('M-14 -17L-39 -7L-36 -1.500L-11 -8Z', C.catK), sF('M-20 -14C-22 -28 -8 -38 2 -42C4 -52 18 -54 23 -46C26 -40 24 -34 21 -30C24 -16 14 -5 0 -4C-10 -3 -18 -7 -20 -14Z', C.cream),
    sF('M-20 -14C-22 -28 -8 -38 2 -42C6 -45 10 -45 13 -43C8 -34 2 -24 -6 -15C-12 -8 -18 -8 -20 -14Z', C.kraftD), sF('M2 -42C4 -52 18 -54 23 -46C16 -47 8 -45 2 -42Z', C.redD), sF('M18 -38C22 -38 24 -34 21 -29C17 -29 15 -34 18 -38Z', C.ink), sF('M22.500 -45L31 -41.500L23.500 -39Z', C.ink), sF('M14.600 -43a1.900 1.900 0 1 0 3.800 0a1.900 1.900 0 1 0 -3.800 0Z', C.ink)],
    spWing = [sF('M2 -2C6 6 2 16 -6 21C-14 24 -20 24 -27 27C-23 14 -10 0 2 -2Z', C.redD), blanketfort_K('M1 6C-4 10 -10 13 -17 15', C.cream, 2)];
  // the way the bird of light flies: out of the round of light, over the fairy lights and away
  var way = ph ? [[g.pool[0], g.pool[1]], [W * 0.5, H * 0.2], [W * 0.3, H * 0.13], [W * 0.05, H * 0.2], [-190 * S, H * 0.14]] : [[g.pool[0], g.pool[1]], [W / 2 + 200 * S, H * 0.34], [W / 2 - 60 * S, H * 0.21], [W / 2 - 330 * S, H * 0.12], [-250 * S, H * 0.22]];
  function along(u) { u = Math.max(0, Math.min(0.9999, u)); var n = way.length - 1, k = Math.floor(u * n), t = u * n - k, p0 = way[Math.max(0, k - 1)], p1 = way[k], p2 = way[k + 1], p3 = way[Math.min(n, k + 2)], q = function (j) { return 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t); }; return [q(0), q(1)]; }
  // when the bird goes by each fairy light (0..1 of its way)
  var L0 = blanketfort_lights(g, 0), when = L0.bulbs.map(function (b) { var best = 1e9, at = 0, u; for (u = 0; u <= 1; u += 0.02) { var p = along(u), d = Math.pow(p[0] - b.x, 2) + Math.pow(p[1] - b.y, 2); if (d < best) { best = d; at = u; } } return at; });
  // everything in the light at T seconds into the show, as [path, x, y, scale, degrees, scale y] (100 = the light's own height, up or down), and the eyes cut out of it
  function show(T, t) { var o = [], eyes = [], hill = blanketfort_env(T, 0.45, 0.95, 5.4, 6.1), rz = blanketfort_env(T, 0.8, 0.9, 5.3, 6), dz = blanketfort_env(T, 2.3, 3.1, 5.3, 6.0), RS = 0.8, DS = 0.74, ground = function (x) { return 31 + Math.max(0, x + 115) * 0.2; };
    if (rz > 0) { var hp = Math.max(0, Math.min(3, (T - 0.85) / 0.36)), k = Math.floor(Math.min(2.999, hp)), hq = Math.min(1, hp - k), up = hp < 3 ? Math.sin(hq * Math.PI) * 20 : 0, x = -154 + 29 * (k + blanketfort_ease(hq)), y = ground(x) + 3 - up + 90 * (1 - rz), scared = blanketfort_env(T, 3.3, 3.7, 4.7, 5.1), wg = Math.sin(t * 9) * 7 * blanketfort_env(T, 1.9, 2.1, 3.0, 3.3), hit = blanketfort_env(T, 3.98, 4.05, 4.3, 4.8), lean = -5 * scared - 9 * hit + (hp < 3 ? -6 * Math.cos(hq * Math.PI) : 0);
      var ca = Math.cos(lean * Math.PI / 180), sa = Math.sin(lean * Math.PI / 180), ex = function (px, py) { return [x + (px * ca - py * sa) * RS, y + (px * sa + py * ca) * RS]; }, e1 = ex(17, -62), e2 = ex(26, -64);
      o.push([PU.rab, x, y, RS, lean], [PU.ear, e1[0], e1[1], RS, lean - 14 + wg - 34 * scared - 26 * hit], [PU.ear, e2[0], e2[1], RS * 0.95, lean + 8 - wg - 40 * scared - 26 * hit]); eyes.push(ex(33, -55).concat([1.9, 0.7 * hit]));
      // the bird comes down and sits between its ears
      var bt = blanketfort_ease((T - 1.5) / 1.0); if (T > 1.5 && T < 4.02) { var pr = ex(27, -112), bx = lerp(40, pr[0], bt) + Math.sin(bt * 3.1) * 24, by = lerp(-130, pr[1], bt) - Math.sin(bt * 3.1) * 6, sit = blanketfort_ease((T - 2.3) / 0.3), fl = sit < 1 ? Math.sin(t * 17) : -0.9; o.push([PU.bird, bx, by, 0.52, 6 * (1 - sit)], [PU.wing, bx, by, 0.52, sit * -30, 0.52 * (sit < 1 ? fl : 0.35)]); } }
    if (dz > 0) { var br = blanketfort_env(T, 3.3, 3.88, 3.9, 4.02), sn = blanketfort_env(T, 3.94, 4.06, 4.35, 4.9), hx = 66 + 9 * br - 15 * sn, hy = -14 + 150 * (1 - dz) - 12 * br + 9 * sn + Math.sin(t * 2.2) * 1.5, rt = 12 * br - 9 * sn, open = 5 + 3 * Math.sin(t * 3) + 9 * br + 15 * sn, nk = blanketfort_neck((92 - hy) / DS, br - sn), r = rt * Math.PI / 180;
      o.push([nk[0], hx, hy, DS, 0, DS, 1], [nk[1], hx, hy, DS, 0, DS, 1], [PU.head, hx, hy, DS, rt], [PU.jaw, hx + 2 * Math.cos(r), hy + 3, DS, rt - open]);
      eyes.push([hx + (-30 * Math.cos(r) + 21 * Math.sin(r)) * DS, hy + (-30 * Math.sin(r) - 21 * Math.cos(r)) * DS, 2.8, Math.max(br, sn)]); }
    if (hill > 0) o.push([PU.hill, 0, 70 * (1 - hill), 1, 0]);
    o.eyes = eyes; return o; }
  // the puppets in one flat colour, with their eyes cut out (`hole`); the hill goes in front of them all
  function puppets(c, list, x, y, s, col, hole, al) { if (al == null) al = 1; if (al <= 0) return; c.save(); c.translate(x, y); c.scale(s, s); list.forEach(function (p) { if (p[0] === PU.hill) return; blanketfort_run(c, [{t: [p[1], p[2], p[3], p[5] == null ? p[3] : p[5], p[4]], k: [{d: p[0], f: col, v: p[6]}]}], al); });
    c.globalAlpha = al; c.fillStyle = hole; list.eyes.forEach(function (e) { c.save(); c.translate(e[0], e[1]); c.scale(1, 1 - 0.75 * e[3]); c.beginPath(); c.arc(0, 0, e[2], 0, 7); c.fill(); c.restore(); });
    list.forEach(function (p) { if (p[0] === PU.hill && c === shadowOn) blanketfort_run(c, [{t: [p[1], p[2], 1, 1, 0], k: [{d: PU.hill, f: col}]}]); }); c.restore(); }
  function peeking(t) { var u = (t - peek.t0) / 5; return u > 0 && u < 1 ? blanketfort_env(u, 0, 0.16, 0.8, 1) : 0; }

  return {
    step: function (dt, t, f) {
      if (t > twitch.next) { twitch.next = t + 3 + Math.random() * 5; twitch.t0 = t; }
      if (t > bird.next) { bird.t0 = t; bird.next = t + 16 + Math.random() * 8; }
      if (t > peg.next) { peg.t0 = t; peg.next = t + 15 + Math.random() * 6; }
      if (dk && t > peek.next && t - T0 > 9) { peek.t0 = t; peek.next = t + 17 + Math.random() * 8; }
      pop.forEach(function (p) { p.age += dt; if (p.age < 0) return; p.vy += 620 * S * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; }); if (pop.length) pop = pop.filter(function (p) { return p.y < H + 40 * S; });
    },
    draw: function (ca, cb, t, f) {
      var tt = t * f.s, T = t - T0, on = T >= 0 && T < 7, dim = on ? blanketfort_env(T, 0, 0.6, 6, 6.6) : 0, br = Math.sin(tt * 0.75), k, u;
      // ---- outside the window: a sparrow on the sill by day, by night a plane going over
      u = (t - bird.t0) / (dk ? 14 : 9);
      if (u > 0 && u < 1) { var wx = win[0], wy = win[1], ww = win[2], wh = win[3]; ca.save(); ca.beginPath(); ca.rect(ph ? wx + ww * 0.14 : wx, wy + wh * (ph ? 0.52 : 0.5), ww * 0.49 - (ph ? ww * 0.14 : 0), wh * 0.5); ca.rect(wx + ww * 0.52, wy + wh * (ph ? 0.6 : 0.52), ww * 0.48, wh * 0.48); ca.clip();
        if (dk) { ca.fillStyle = C.blueL; var px = wx + ww * (1.05 - u * 1.1), py = wy + wh * (0.66 - u * 0.1); ca.fillRect(px, py, 5 * S, 1.6 * S); if (Math.sin(t * 5) > 0.2) { ca.fillStyle = C.bulbR; ca.beginPath(); ca.arc(px + 1 * S, py + 0.6 * S, 1.8 * S, 0, 7); ca.fill(); } }
        else { var come = blanketfort_ease(u / 0.12), go = blanketfort_ease((u - 0.86) / 0.14), hop = Math.abs(Math.sin(Math.max(0, Math.sin(u * 40)) * Math.PI)) * 3 * (1 - go) * come, bx = wx + ww * (0.69 - 0.08 * blanketfort_ease((u - 0.4) / 0.08)) + (1 - come) * ww * 0.4 - go * ww * 0.82, by = wy + wh - 0.5 - hop * S - (1 - come) * wh * 0.4 - go * wh * 0.45, s = 0.6 * f0, fly = come < 1 || go > 0;
          blanketfort_run(ca, [{t: [bx, by, -s, s, fly ? 6 : 3 * Math.sin(t * 2.1)], k: (fly ? [] : spLegs).concat(sparrow, [{t: [-2, -32, 1, fly ? Math.sin(t * 26) * 1.1 : 1, fly ? -12 : 0], k: spWing}])}]); }
        ca.restore(); }
      // ---- the light on the quilt, with the quilt's own stitching in it
      var lamp = on ? blanketfort_env(T, 0, 0.6, 5.4, 6.5) : 0, pl = dk ? 1 : on ? blanketfort_env(T, 0.25, 0.7, 5.5, 6.4) : 0, sway = 1 - lamp, X = g.pool[0] + Math.sin(tt * 0.42) * 7 * S * sway * f.a, Y = g.pool[1] + Math.sin(tt * 0.31 + 1) * 5 * S * sway * f.a, big = dk ? 0.8 + 0.2 * lamp : 0.3 + 0.7 * pl, R = g.pool[2], list = null, pk = !dk ? 0 : on ? peek.left * (1 - blanketfort_ease(T / 0.4)) : peeking(t), oval = pl > 0 ? blanketfort_spot(g, X, Y, big) : null;
      function round(c, o) { o.forEach(function (p, n) { if (n) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); }
      if (pl > 0) { ca.save(); ca.beginPath(); round(ca, oval); ca.clip(); ca.globalAlpha = dk ? 0.6 + 0.36 * lamp : 0.95 * pl; ca.fillStyle = pool; ca.fillRect(X - R * 1.6, Y - R * 1.6, R * 3.2, R * 3.2); ca.globalAlpha = 1; blanketfort_run(ca, quilt, 1 - 0.3 * lamp);
        if (on) list = show(T, t); if (pk > 0 && (!on || T < 0.4)) { var wg2 = Math.sin(t * 7) * 9 * pk, y0 = 250 - 140 * pk; list = [[PU.rab, 6, y0, 1.25, -4], [PU.ear, 27, y0 - 78, 1.25, -14 + wg2], [PU.ear, 39, y0 - 81, 1.2, 8 - wg2]]; list.eyes = [[43, y0 - 71, 2.6, 0]]; }
        if (list) { shadowOn = ca; ca.globalAlpha = dk ? 0.94 : 1; puppets(ca, list, X, Y, R * big / 100, ink, pool); shadowOn = null; }
        ca.restore();
        // the cut-outs themselves, small, in front of the torch: a fifth of the way along its beam, on skewers behind the bear
        if (list && list.length) { var q = 0.2, cx = lens[0] + (X - lens[0]) * q, cy = lens[1] + (Y - lens[1]) * q, cs = R * big / 100 * q; ca.strokeStyle = card; ca.lineWidth = 1.7 * S; ca.lineCap = 'round'; var soft = on ? 1 : blanketfort_ease(pk * 3);
          (on ? [[-66, 30, 0.8, 5.9], [80, 60, 2.3, 5.9]] : [[6, 250 - 140 * pk, -99, 99]]).forEach(function (z) { var za = on ? blanketfort_env(T, z[2], z[2] + 0.25, z[3] - 0.25, z[3]) : soft; if (za <= 0) return; ca.globalAlpha = za; ca.beginPath(); ca.moveTo(cx + z[0] * cs, cy + z[1] * cs); ca.lineTo(g.bear[0] + 34 * f0, g.bear[1] - 74 * f0); ca.stroke(); }); ca.globalAlpha = 1; puppets(ca, list, cx, cy, cs, card, dk ? '#2B2A30' : '#E8D9BC', soft); ca.globalAlpha = 1; } }
      // ---- the fairy lights: a slow chase; out for the show, and lit again one by one as the bird of light goes by
      var fly = on ? blanketfort_ease((T - 4.0) / 1.5) : 0, L = blanketfort_lights(g, br * f.a), B = L.bulbs;
      ca.strokeStyle = C.wire; ca.lineWidth = 2.2 * S; ca.lineCap = 'round'; ca.beginPath(); g.cords.forEach(function (c) { var sg = (c[2] + br * f.a * 3) * S; ca.moveTo(c[0][0], c[0][1]); ca.quadraticCurveTo((c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2 + sg * 2, c[1][0], c[1][1]); }); ca.stroke();
      g.cords.forEach(function (c, n) { blanketfort_run(ca, [{t: [c[1][0], c[1][1], ph ? 0.5 * S : 0.8 * S, ph ? 0.5 * S : 0.8 * S, n % 2 ? 18 : -12], k: cordPeg[n % 3]}]); });
      B.forEach(function (b, n) { var ch = 0.5 + 0.5 * Math.sin(tt * 1.5 - n * 0.55), lit = b.off ? 0 : (dk ? 0.62 : 0.86) + (dk ? 0.38 : 0.14) * ch, fr = 0; if (on) { var out = blanketfort_env(T, 0.02 + n * 0.012, 0.2 + n * 0.012, 5.7, 6.8); fr = T > 4 ? Math.min(1, Math.max(0, (fly - when[n] + 0.05) * 14)) : 0; lit = b.off ? 0 : lit * (1 - out) + out * (fr > 0 ? fr : 0); }
        var pop2 = fr > 0 && fly < 1 ? Math.max(0, 1 - (fly - when[n]) * 4) * 0.7 : 0, tr = [b.x, b.y, BS * (1 + pop2), BS * (1 + pop2), b.a + Math.sin(tt * 1.1 + n) * 4 * f.a]; blanketfort_run(ca, [{t: tr, k: bulbs[0]}]); if (lit > 0) blanketfort_run(ca, [{t: tr, k: bulbs[b.red ? 2 : 1]}], lit); b.lit = lit; b.fr = fr; b.tr = tr; });
      // ---- paper stars turning on their threads
      stars.forEach(function (o, n) { var s = o.s, a = Math.sin(tt * 0.6 + n * 2) * 0.022 * f.a, len = s.l + 40, x = s.x + Math.sin(a) * len, y = -40 + Math.cos(a) * len; ca.strokeStyle = C.creamD; ca.lineWidth = 1.4 * S; ca.beginPath(); ca.moveTo(s.x, -40); ca.lineTo(x, y - s.r * 0.8); ca.stroke(); blanketfort_run(ca, [{t: [x, y, 0.3 + 0.7 * Math.abs(Math.cos(tt * 0.35 + n * 1.7)), 1, 6 - n * 9], k: o.k}]); });
      // ---- the peg that slips, and goes back on
      u = t - peg.t0; var sl = u < 0 ? 0 : u < 3.4 ? blanketfort_ease(u / 3.4) : u < 4.4 ? 1 : u < 4.75 ? 1 - blanketfort_ease((u - 4.4) / 0.35) : 0, jig = u > 4.4 && u < 4.75 ? -Math.sin((u - 4.4) / 0.35 * Math.PI) * 9 * S : 0, Pq = pegs[2];
      if (sl > 0) { var h0 = ph ? 7 : 5, h1 = ph ? 10 : 8, hem = rope.map(function (p, n) { return [p[0], p[1] + (18 + 9 * Math.sin(n * 1.3 + 1) + (n > 11 ? 9 : 0)) * S * (ph ? 0.75 : 1) + (n > h0 && n < h1 ? Math.sin((n - h0) / (h1 - h0) * Math.PI) * sl * 11 * S : 0)]; });
        ca.save(); ca.fillStyle = C.mustL; ca.beginPath(); for (k = h0; k <= h1; k++) { ca.lineTo(rope[k][0], rope[k][1] + 0.42 * (18 + 9 * Math.sin(k * 1.3 + 1)) * S * (ph ? 0.75 : 1)); } for (k = h1; k >= h0; k--) ca.lineTo(hem[k][0], hem[k][1]); ca.closePath(); ca.fill(); ca.clip();
        blanketfort_run(ca, [{d: blanketfort_o(rope.map(function (p, n) { return blanketfort_mid(p, hem[n], 0.55); })), s: C.mustD, w: 1.4 * S, da: n1(6 * S) + ' ' + n1(5 * S), v: 1}]); ca.restore(); }
      blanketfort_run(ca, [{t: [Pq.x, Pq.y + sl * 11 * S + jig, ph ? 0.66 * S : 1.06 * S, ph ? 0.66 * S : 1.06 * S, Pq.a + sl * 34], k: slip}]);

      // ---- in front: the cat on the sofa's arm, and the cocoa
      var tw = t - (twitch.t0 || -99), ear = tw < 0.5 ? Math.sin(tw * 25) * 10 * (1 - tw * 2) : 0, woke = on ? blanketfort_env(T, 4.05, 4.12, 5.5, 5.7) : 0; if (on && T > 4 && T < 4.6) ear = Math.sin(T * 34) * 9;
      blanketfort_run(cb, [{t: [g.cat[0], g.cat[1], g.cat[2], g.cat[2], 0], k: blanketfort_cat(C, 0.5 + 0.5 * Math.sin(tt * 1.5), ear, Math.sin(tt * 0.9) * 0.55 + Math.sin(tt * 0.37) * 0.35 + woke * 0.3 * Math.sin(t * 7), woke > 0.5)}]);
      [0, 0.5].forEach(function (o, n) { var w = (tt * 0.16 + o) % 1; blanketfort_run(cb, [{t: [g.mug[0] + (n ? 7 : -6) * f0, g.mug[1], f0, f0, 0], k: [{d: blanketfort_steam(w, n * 2.4), f: dk ? '#8E8072' : '#FFFDF6', v: 1}]}], Math.sin(w * Math.PI) * (dk ? 0.5 : 0.85)); });

      // ---- the show: everything but the light on the quilt goes dark, until the bird of light brings the day back as it passes
      if (dim > 0) { var w1 = T > 4 ? lerp(W + 170, along(blanketfort_ease((T - 4.0) / 1.5) * 0.98 + 0.02)[0] + 50 * S, blanketfort_ease((T - 4) / 0.35)) : W + 170; if (w1 > -120) {
        if (!night) { night = cb.createLinearGradient(-110, 0, 110, 0); night.addColorStop(0, 'rgba(' + dark + ',1)'); night.addColorStop(0.5, 'rgba(' + dark + ',.55)'); night.addColorStop(1, 'rgba(' + dark + ',0)'); }
        cb.save(); cb.globalAlpha = dim * (dk ? 0.62 : 0.72); cb.beginPath(); cb.rect(-40, -40, W + 80, H + 80); if (oval) round(cb, oval); cb.clip('evenodd'); cb.translate(w1, 0); cb.fillStyle = night; cb.fillRect(-w1 - 40, -40, w1 + 150, H + 80); cb.restore(); } }
      if (pl > 0) { cb.save(); cb.globalAlpha = dk ? 0.1 + 0.06 * lamp : 0.18 * pl; cb.fillStyle = pool; cb.beginPath(); round(cb, blanketfort_beam(g, oval, X, Y)); cb.fill(); cb.restore(); if (lamp > 0) blanketfort_run(cb, [LZ], lamp); }
      if (on && T > 4) { B.forEach(function (b) { if (b.fr <= 0 || b.off) return; blanketfort_run(cb, [{t: b.tr, k: bulbs[b.red ? 2 : 1]}], b.fr * dim); }); }
      pop.forEach(function (p) { if (p.age < 0) return; cb.save(); cb.translate(p.x, p.y); cb.rotate(p.r); cb.scale(p.s, p.s); blanketfort_run(cb, POP[p.k]); cb.restore(); });
      // the bird, blown right off the quilt: now it is light
      if (on && T > 4.0 && T < 5.6) { var w = (T - 4.0) / 1.5, p = along(blanketfort_ease(w) * 0.98 + 0.02), p2 = along(blanketfort_ease(w) * 0.98 + 0.05), an = Math.atan2(p2[1] - p[1], p2[0] - p[0]), bs = g.pool[2] / 100 * lerp(0.62, ph ? 1.05 : 1.25, blanketfort_ease(w * 3)), fw = Math.sin(t * 19);
        cb.save(); cb.translate(p[0], p[1]); cb.rotate(an - Math.PI); cb.scale(-bs, bs); blanketfort_run(cb, [{t: [6, -2, 1, 0.9 * fw, 14], k: [{d: PU.wing, f: dk ? '#E9B95E' : '#F6CE74'}]}, {d: PU.bird, f: '#FFF3CB'}, {t: [0, 0, 1, fw, 0], k: [{d: PU.wing, f: '#FFFAE6'}]}, {d: 'M24.500 -10.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z', f: ink}]); cb.restore(); }
    },
    finish: function (t) { T0 = t; pop = []; peek.left = dk ? peeking(t) : 0; peek.next = Math.max(peek.next, t + 14); peek.t0 = -99; peg.next = Math.max(peg.next, t + 9);
      for (i = 0; i < (ph ? 34 : 54); i++) { var a = -Math.PI / 2 + (Math.random() - 0.5) * 1.05, sp = (ph ? 640 : 700) * S * (0.55 + Math.random() * 0.62); pop.push({x: g.bowl[0] + (Math.random() - 0.5) * 90 * f0, y: g.bowl[1] - 92 * f0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: Math.random() * 6, vr: (Math.random() - 0.5) * 9, s: (ph ? 0.85 : 1.15) * S * (0.8 + Math.random() * 0.5), k: i % 4, age: -4.02 - Math.random() * 0.42}); } }
  };
};
UIC.blanketfort = {L: ['#A2443A', '#7E322B', 'rgba(255,251,243,0.88)', '#3B2C2A', '#6E5A50', '#A2443A', '#A2443A', '#BD872F', '#FFFFFF'], D: ['#22344D', '#141C2A', 'rgba(30,27,26,0.84)', '#F4E8D2', '#C2B49C', '#EDB65A', '#EDB65A', '#D9824E', '#211A14']};
