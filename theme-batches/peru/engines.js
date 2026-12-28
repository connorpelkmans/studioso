// -- batch peru engines
function peru_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function peru_env(T, a, b, c, d) { if (T < a || T > d) return 0; if (T < b) return peru_ease((T - a) / (b - a)); if (T <= c) return 1; return 1 - peru_ease((T - c) / (d - c)); }
// the scene's own drawings made ready for the canvas: neighbours of one colour in one path, moving parts kept apart
function peru_comp(list) { var o = [], d = '', f = null, end = function () { if (d) o.push({p: new Path2D(d), f: f}); d = ''; };
  list.forEach(function (it) { if (!it) return; if (it.l) { end(); f = null; o.push({n: it.n, v: it.p, h: it.h, k: peru_comp(it.l)}); return; } if (!it[0]) return;
    if (it[2] || it[4]) { end(); f = null; var op = /opacity="([\d.]+)"/.exec(it[4] || ''); o.push({p: new Path2D(it[0]), f: it[1] || 0, s: it[2], w: it[3], o: op ? +op[1] : 0}); return; }
    if (it[1] !== f) { end(); f = it[1]; } d += it[0]; }); end(); return o; }
// pose: part name -> [turn in degrees, move x, move y, stretch x, stretch y] or false (hidden) / true (shown)
function peru_draw(c, k, pose) { for (var i = 0; i < k.length; i++) { var q = k[i]; if (q.k) { var z = pose && pose[q.n]; if (z === false || (q.h && !z)) continue; if (z && z !== true) { c.save(); c.translate(q.v[0] + (z[1] || 0), q.v[1] + (z[2] || 0)); c.rotate(z[0] * Math.PI / 180); if (z[3]) c.scale(z[3], z[4]); c.translate(-q.v[0], -q.v[1]); peru_draw(c, q.k, pose); c.restore(); } else peru_draw(c, q.k, pose); continue; }
  if (q.o) c.globalAlpha *= q.o; if (q.f) { c.fillStyle = q.f; c.fill(q.p); } if (q.s) { c.strokeStyle = q.s; c.lineWidth = q.w; c.stroke(q.p); } if (q.o) c.globalAlpha /= q.o; } }
// a thread of smoke, drawn as one shape: it leaves the roof thin, leans with the wind and frays out
function peru_smoke(c, x, y, s, t, h) { var a = [], b = [], n = 14, i; for (i = 0; i <= n; i++) { var u = i / n, w = (0.7 + 5.4 * u * u + Math.sin(u * 9 - t * 1.6) * 1.3 * u) * s, px = x + (Math.sin(u * 5.2 - t * 0.9) * 6 * u + u * u * 26) * s, py = y - u * h * s; a.push([px - w, py]); b.unshift([px + w * 0.8, py + 2 * u * s]); } c.beginPath(); c.moveTo(a[0][0], a[0][1]); a.concat(b).forEach(function (q, k, l) { var z = l[Math.min(l.length - 1, k + 1)]; c.quadraticCurveTo(q[0], q[1], (q[0] + z[0]) / 2, (q[1] + z[1]) / 2); }); c.closePath(); c.fill(); }

ENGINES.peru = function (A, v, dk) {
  var W = v.bw, H = v.bh, G = A.G, ph = A.ph, S = A.S, C = peru_C[dk ? 'D' : 'L'], T0 = -99, i, m = G.md, win = A.win[1], wx = (win[0][0] + win[1][0]) / 2, wy = (win[0][1] + win[2][1]) / 2;
  var LL = peru_comp(peru_llama(C)), CO = peru_comp(dk ? peru_owl() : peru_condor(C)), SP = A.sp.map(function (q) { return peru_comp(peru_spray(C, q[3], q[4], q[2])); }), MI = A.gz.map(function (q) { return peru_comp(peru_mini(C, q[3], 0)); });
  var CL = A.cl.map(function (q, n) { return {p: peru_mist(0, 0, q[2], q[3], q[4]).map(function (d) { return new Path2D(d); }), x: q[0], y: q[1], w: q[2], back: q[5], d: q[0] < W * 0.5 ? -1 : 1, v: (3.4 + (n * 1.7) % 3) * (ph ? 0.55 : 1) * (q[5] ? 0.7 : 1)}; });
  var shoot = null, nextSh = 5, blink = 2.4;
  // the hummingbird: from the sky to a flower, to another, and away
  var hb = {t: -5, on: false}, HB = peru_comp([{n: 'wf', p: [0, -3], l: [[peru_sm([[0, -4], [8, -16], [17, -21], [13, -9], [5, -1]], true), dk ? 'rgba(180,220,240,0.45)' : 'rgba(255,255,255,0.6)']]}, [peru_sm([[7, 0], [15, 4], [27, 12], [25, 15], [13, 9]], true) + peru_sm([[7, 2], [13, 8], [20, 18], [17, 20], [9, 9]], true), dk ? '#1C5A74' : '#0F6E66'], [peru_sm([[-8, -8], [-4, -9.6], [3, -7], [10, 1], [9, 5], [2, 5], [-5, 1], [-9, -4]], true), dk ? '#2E9A84' : '#25A85C'], [peru_sm([[-7, -8.4], [-3, -9], [4, -5.6], [9, 1], [3, -2], [-3, -5]], true), dk ? '#6FD0B0' : '#8BDD5A'], [peru_sm([[-9, -4], [-4, -1.6], [1, 3], [-2, 3.6], [-6, 0]], true), C.mag],
    [peru_ln([[-9.4, -6], [-22, -8.4]]), 0, C.eye, 1.3], [peru_c(-6.4, -6.2, 1.2), C.eye], [peru_c(-6.8, -6.6, 0.4), '#FFFFFF'], {n: 'wn', p: [1, -4], l: [[peru_sm([[-1, -4], [4, -18], [13, -26], [12, -12], [6, -2]], true), dk ? 'rgba(200,236,255,0.6)' : 'rgba(255,255,255,0.8)']]}]);
  // every terrace's light: its grass and its wall, as one band; and the points along its edge where it glints
  var arcP = function (l, dr) { var p = [], q; for (q = 0; q <= 26; q++) p.push(peru_ring(m, l, -0.22 + q / 26 * (Math.PI + 0.44), dr)); return p; }, ringP = function (l) { var p = [], q; for (q = 0; q < 14; q++) p.push(peru_ring(m, l, q / 14 * Math.PI * 2, 0)); return peru_sm(p, true); }, bands = [];
  for (i = 0; i <= m.n; i++) { var hw = m.hw + m.dhw * i; bands.push({p: new Path2D(i ? peru_pg(arcP(i, hw).concat(arcP(i - 1, m.hw + m.dhw * (i - 1)).reverse())) : ringP(0) + peru_pg(arcP(0, hw).concat(arcP(0, 0).reverse()))), e: new Path2D(peru_ln(arcP(i, 0))), y: m.y + m.dy * i + m.b}); }
  // the houses with the sun or the moon on them, and the mist at the hill's foot that stays in front of the light
  var CG = {}; for (i in C) CG[i] = C[i]; (dk ? [['front', '#8FA598'], ['front2', '#7C9489'], ['gable', '#D6DCC2'], ['edge', '#F0EED8'], ['stone', '#75897F'], ['inner', '#5A716C'], ['innerDk', '#3C5452'], ['floor', '#5F8068'], ['thatch', '#9A9A78'], ['thatchLt', '#C4C09A'], ['thatchDk', '#5F6450']] : [['front', '#E9C584'], ['front2', '#DDB777'], ['gable', '#FBE9B8'], ['edge', '#FFF9E2'], ['stone', '#C79E62'], ['floor', '#B9AE4E'], ['thatch', '#D9A244'], ['thatchLt', '#F3CF78']]).forEach(function (q) { CG[q[0]] = q[1]; });
  var HM = A.hs.map(function (q) { var o = []; peru_home(o, q, CG, dk && q[4]); return {k: peru_comp(o), l: q[5]}; }), all = 'M-60 -60h' + (W + 120) + 'v' + (H + 120) + 'h' + (-W - 120) + 'Z', FT = A.foot.map(function (q) { return new Path2D(all + peru_mist(q[0], q[1], q[2], q[3], q[4])[0]); }), HL = new Path2D(peru_ln([[-60, -60]].concat(A.hl, [[W + 60, -60]])) + 'Z');
  // ---- the rainbow: five woven ribbons on one great arch, from the valley on the left to the mountains on the right
  var ac = [W * (ph ? 0.5 : 0.52), H * (ph ? 0.5 : 0.62)], ar = [W * (ph ? 0.62 : 0.47), H * (ph ? 0.44 : 0.565)], tw = (ph ? 13 : 23) * (ph ? 1 : S), a0 = Math.PI * 1.17, a1 = -Math.PI * 0.17;
  var AP = function (r0, r1) { return function (u, vv) { var a = a0 + (a1 - a0) * vv, k = (r0 + (r1 - r0) * u), wv = Math.sin(vv * 23) * tw * 0.13; return [ac[0] + Math.cos(a) * (ar[0] - k + wv), ac[1] - Math.sin(a) * (ar[1] - k + wv)]; }; };
  var RB = [], nd = ph ? 38 : 34, gap = tw * 1.1; [[C.mag, 'dia', C.cre, C.tur], [C.org, 'zig', C.cre, C.magDk], [C.yel, 'dia', C.red, C.cre], [C.tur, 'zig', C.yel, C.cre], [C.pur, 'dia', C.yel, C.mag]].forEach(function (q, n) { var o = [], P = AP(n * gap, n * gap + tw); peru_weave(o, P, [[0, 1, q[0], q[1], q[2], q[3], nd]], 40);
    var e1 = [], e2 = []; for (i = 0; i <= 40; i++) { e1.push(P(0.07, i / 40)); e2.push(P(0.93, i / 40)); } o.push([peru_ln(e1) + peru_ln(e2), 0, q[2], tw * 0.07]); RB.push({k: peru_comp(o), P: P, c: q}); });
  var pkP = A.pk.map(function (d) { return new Path2D(all + d); });
  var VB = A.vb && new Path2D(all + A.vb);
  function condorAt(t, T) { // its slow round over the valley, and its great pass in the finish: out on the left, then back in from the right
    var w = 0.17, cx = dk ? (ph ? W * 0.24 : W * 0.5) : ph ? W * 0.8 : W * 0.76, cy = H * (dk ? (ph ? 0.6 : 0.62) : ph ? 0.195 : 0.17), rx = W * (dk ? (ph ? 0.13 : 0.12) : ph ? 0.13 : 0.15), ry = H * (dk ? 0.045 : ph ? 0.04 : 0.075), a = 0.9 + t * w, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry, k = (ph ? 0.44 : 0.92 * S) * (1 + 0.16 * Math.sin(a)), hd = Math.atan2(Math.cos(a) * ry * 1.6, -Math.sin(a) * rx) * 180 / Math.PI + 90, e = 0;
    var turn = function (to, u) { while (hd - to > 180) hd -= 360; while (hd - to < -180) hd += 360; hd += (to - hd) * u; };
    if (T > 2.3 && T < 5.7) { e = peru_ease((T - 2.3) / 0.8); var u = (T - 2.3) / 3.4; x += (W * (1.14 - 1.5 * u) - x) * e; y += (H * ((ph ? 0.335 : 0.27) - 0.04 * Math.sin(Math.min(1, u * 1.1) * Math.PI)) - y) * e; k += ((ph ? 1.25 : 2.5 * S) - k) * e; turn(-90 + 26 * Math.cos(Math.min(1, u * 1.1) * Math.PI), e); }
    else if (T >= 5.7 && T < 10.7) { var b = 1 - peru_ease((T - 5.7) / 5); x += (W * 1.2 - cx + rx) * b; turn(-90, Math.min(1, b * 1.6)); }
    return [x, y, k, hd, e]; }
  function condor(c, q, t, T) { var beat = Math.max(0, Math.sin(t * 0.55)) > (dk ? 0.3 : 0.86) || (q[4] > 0.2 && T < 3.9) ? 1 : 0, fl = Math.sin(t * 0.8) * 0.03 + beat * (dk ? 0.2 : 0.13) * Math.sin(t * (dk ? 8 : 5.2)), k = q[2] * (dk ? 0.72 : 1); c.save(); c.translate(q[0], q[1]); c.rotate(-6 * Math.PI / 180); c.scale(1, 0.62); c.rotate(q[3] * Math.PI / 180); c.scale(k, k); peru_draw(c, CO, {wl: [fl * 40, 0, 0, 1 - Math.abs(fl), 1], wr: [-fl * 40, 0, 0, 1 - Math.abs(fl), 1]}); c.restore(); }
  return {
    step: function (dt, t, f) {
      var T = t - T0; dt *= f.s;
      CL.forEach(function (c) { c.x += c.v * dt; if (c.x - c.w / 2 > W + 30) c.x = -c.w / 2 - 30; });
      if (dk && t > nextSh) { nextSh = t + 7 + Math.random() * 6; shoot = {a: 0, x: W * (0.5 + Math.random() * 0.4), y: H * (0.02 + Math.random() * 0.08)}; } if (shoot) { shoot.a += dt; if (shoot.a > 0.9) shoot = null; }
      if (t > blink + 0.16) blink = t + 2 + Math.random() * 3.4;
      hb.t += dt; if (hb.t > 11) hb.t = -4 - Math.random() * 4;
    },
    draw: function (ca, cb, t, f) {
      var tt = t * f.s, T = t - T0, on = T >= 0 && T < 7.4, k, q, a, u;
      ca.lineCap = cb.lineCap = ca.lineJoin = cb.lineJoin = 'round';
      // ---- behind the citadel: stars, the sun or moon, the ribbons, the mist, the condor (an owl by night)
      if (dk) { ca.fillStyle = C.star; A.stars.forEach(function (s, n) { ca.globalAlpha = 0.5 + 0.5 * Math.max(0, Math.sin(tt * 1.1 + n * 2.1)); ca.beginPath(); ca.arc(s[0], s[1], s[2] * 0.5, 0, 7); ca.fill(); }); ca.globalAlpha = 1;
        if (shoot) { u = shoot.a / 0.9; var x0 = shoot.x - u * W * 0.2, y0 = shoot.y + u * H * 0.11; ca.save(); pkP.forEach(function (p) { ca.clip(p, 'evenodd'); }); ca.strokeStyle = 'rgba(255,250,235,' + Math.sin(u * Math.PI) * 0.9 + ')'; ca.lineWidth = 2 * (ph ? 0.8 : S); ca.beginPath(); ca.moveTo(x0, y0); ca.lineTo(x0 + W * 0.055, y0 - H * 0.03); ca.stroke(); ca.restore(); } }
      var sr = peru_ease(T / 1.25) * (1 - peru_ease((T - 5.6) / 1.4)); if (!on) sr = 0;
      if (sr > 0) { var R = H * (ph ? 0.024 : 0.044), sy = wy + (1 - sr) * H * 0.13; ca.fillStyle = dk ? C.sun : '#FBF3D2'; ca.beginPath(); ca.arc(wx, sy, R, 0, 7); ca.fill(); if (dk) { ca.fillStyle = '#C9C6AC'; ca.beginPath(); ca.moveTo(wx - R * 0.62, sy - R * 0.3); ca.quadraticCurveTo(wx - R * 0.2, sy - R * 0.72, wx + R * 0.02, sy - R * 0.3); ca.quadraticCurveTo(wx + R * 0.3, sy - R * 0.1, wx - R * 0.02, sy + R * 0.12); ca.quadraticCurveTo(wx - R * 0.5, sy + R * 0.3, wx - R * 0.62, sy - R * 0.3); ca.moveTo(wx + R * 0.2, sy + R * 0.4); ca.quadraticCurveTo(wx + R * 0.6, sy + R * 0.1, wx + R * 0.56, sy + R * 0.5); ca.quadraticCurveTo(wx + R * 0.34, sy + R * 0.7, wx + R * 0.2, sy + R * 0.4); ca.fill(); } }
      var r1 = on ? peru_ease((T - 1.9) / 1.7) : 0, r0 = on ? peru_ease((T - 5) / 1.6) : 0;
      if (r1 > 0 && r0 < 1) { ca.save(); pkP.forEach(function (p) { ca.clip(p, 'evenodd'); }); if (A.vb) ca.clip(VB, 'evenodd');
        RB.forEach(function (b, n) { var e = Math.max(0, Math.min(1, r1 * 1.12 - n * 0.03)), s0 = Math.max(0, Math.min(1, r0 * 1.12 - n * 0.03)); if (e <= s0) return; var wd = function (vv) { return a0 + (a1 - a0) * vv; }, far = W + H; ca.save(); ca.beginPath(); ca.moveTo(ac[0], ac[1]); for (k = 0; k <= 8; k++) { a = wd(s0 + (e - s0) * k / 8); ca.lineTo(ac[0] + Math.cos(a) * ar[0] * 3, ac[1] - Math.sin(a) * ar[1] * 3); } ca.closePath(); ca.clip(); peru_draw(ca, b.k); ca.restore();
          // the ribbon's loose ends, with their fringe
          [e, s0].forEach(function (vv, z) { if (vv <= 0.004 || vv >= 0.996) return; var p0 = b.P(0, vv), p1 = b.P(1, vv), nx = b.P(0.5, vv + (z ? -0.012 : 0.012)), mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2, dx = nx[0] - mx, dy = nx[1] - my, l2 = tw * 0.5 / (Math.hypot(dx, dy) || 1), fr = '', fl = Math.sin(tt * 14 + n) * 0.25; ca.lineWidth = tw * 0.09; for (k = 0; k < 6; k++) { u = (k + 0.5) / 6; ca.strokeStyle = k % 2 ? b.c[0] : b.c[2]; ca.beginPath(); ca.moveTo(p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u); ca.lineTo(p0[0] + (p1[0] - p0[0]) * u + (dx - dy * fl) * l2, p0[1] + (p1[1] - p0[1]) * u + (dy + dx * fl) * l2); ca.stroke(); } }); });
        ca.restore(); }
      var part = on ? peru_env(T, 0.2, 2.3, 4.7, 6.8) : 0; CL.forEach(function (c) { ca.save(); if (c.back) ca.clip(pkP[1], 'evenodd'); ca.translate(c.x + c.d * part * W * (ph ? 0.5 : 0.3), c.y); ca.fillStyle = C.cloud; ca.fill(c.p[0]); ca.fillStyle = C.cloudSh; ca.fill(c.p[1]); ca.restore(); });
      var co = condorAt(tt, T); if (co[4] <= 0 && !dk) condor(ca, co, tt, T);
      // ---- on the citadel: the beam from the window and the terraces it lights, one after another
      if (on) { var bt = (T - 1.1) / 2.3, out = 1 - peru_ease((T - 5) / 1.5); cb.save(); cb.clip(HL); FT.forEach(function (d) { cb.clip(d, 'evenodd'); });
        for (i = 0; i <= m.n; i++) { var d = bt * (m.n + 1) - i, al = peru_ease(d) * (0.55 + 0.45 * Math.exp(-Math.max(0, d - 1) * 0.9)) * out; if (al <= 0.004) continue; cb.globalAlpha = al * (dk ? 0.4 : 0.46); cb.fillStyle = dk ? '#A9C2AC' : '#F6CE62'; cb.fill(bands[i].p); cb.globalAlpha = al; cb.strokeStyle = dk ? '#DCE6CE' : '#FFF6CF'; cb.lineWidth = Math.max(1, (m.hw + m.dhw * i) * 0.17); cb.stroke(bands[i].e); HM.forEach(function (h) { if (h.l === i) { cb.globalAlpha = Math.min(1, al * 1.1); peru_draw(cb, h.k); } }); }
        var be = peru_env(T, 0.8, 1.3, 3.4, 4.6); if (be > 0) { var lv = Math.max(0, Math.min(m.n, bt * (m.n + 1))), th = 0.95 + 0.75 * Math.min(1, lv / m.n), tg = peru_ring(m, lv, th, 0), ww = (24 + lv * 11) * (ph ? 0.6 : S); a = win; cb.globalAlpha = be * (dk ? 0.3 : 0.42); cb.fillStyle = dk ? '#E4EAD2' : '#FFF3C8'; cb.beginPath(); cb.moveTo(a[3][0], a[3][1]); cb.lineTo(a[2][0], a[2][1]); cb.lineTo(a[1][0], a[1][1]); cb.lineTo(tg[0] + ww, tg[1]); cb.lineTo(tg[0] + ww * 0.1, tg[1] + ww * 0.12); cb.lineTo(tg[0] - ww, tg[1] - ww * 0.04); cb.lineTo(a[0][0], a[0][1]); cb.closePath(); cb.fill(); }
        cb.restore(); }
      // the flag, waving outward from its pole
      cb.save(); cb.translate(A.flag[0], A.flag[1]); cb.scale(A.flag[2], A.flag[2]); peru_draw(cb, peru_comp(peru_flag(C, tt * 0.42 + 0.63))); cb.restore();
      // smoke from the thatched houses, the grazing llamas, lamps and fires
      cb.fillStyle = dk ? 'rgba(150,176,168,0.5)' : 'rgba(245,241,228,0.8)'; A.roofs.forEach(function (r, n) { peru_smoke(cb, r[0], r[1], r[2], tt + n * 2.3, 50 + 7 * Math.sin(tt * 0.6 + n)); });
      A.gz.forEach(function (g, n) { var e = Math.sin(tt * 0.35 + n * 2.1), dn = peru_ease((e + 0.1) * 2.4), hop = on ? Math.abs(Math.sin(T * 5 + n)) * 4 * out0(T) : 0; cb.save(); cb.translate(g[0] + Math.sin(tt * 0.11 + n * 1.9) * 16 * g[2], g[1] - hop * g[2]); cb.scale(g[2] * (Math.cos(tt * 0.11 + n * 1.9) > 0 ? -1 : 1), g[2]); peru_draw(cb, MI[n], {neck: [-108 * dn + Math.sin(tt * 6 + n) * 2 * dn], hd: [40 * dn]}); cb.restore(); });
      // ---- the llama: she breathes, chews, blinks, turns her ears; in the finish she lifts her head and hops
      var glad = on ? peru_env(T, 0.6, 1.1, 5.2, 6.4) : 0, hop2 = glad > 0 ? Math.max(0, Math.sin(T * 7.2)) * peru_env(T, 2.6, 3, 4.6, 5.2) : 0, chew = Math.sin(tt * 0.21) > -0.2 ? Math.sin(tt * 5.4) : 0, look = Math.sin(tt * 0.43) * 1.7 + Math.sin(tt * 0.17) * 1.2, shut = t > blink && t < blink + 0.16;
      var tw1 = Math.pow(Math.max(0, Math.sin(tt * 0.9)), 14) * Math.sin(tt * 22) * 11, tw2 = Math.pow(Math.max(0, Math.sin(tt * 0.67 + 2)), 14) * Math.sin(tt * 20) * 11, sw2 = Math.sin(tt * 1.7) * 4 + Math.sin(T * 14.4) * 14 * hop2;
      cb.save(); cb.translate(G.ll[0], G.ll[1] - hop2 * 17 * G.ll[2]); cb.scale(G.ll[2], G.ll[2]); peru_draw(cb, LL, {neck: [look * 0.7 + glad * 3, 0, Math.sin(tt * 1.5) * 0.3], head: [-look * 0.4 + glad * 5 + (chew ? Math.sin(tt * 2.7) * 0.6 : 0)], jaw: [0, chew * 0.7, Math.abs(chew) * 0.8], earN: [tw1 + glad * 5], earF: [-tw2 - glad * 4], tasN: [sw2 - look - glad * 5], tasF: [sw2 * 0.8 - look], bell: [Math.sin(tt * 1.3) * 5 + hop2 * Math.sin(T * 20) * 16], tail: [Math.pow(Math.max(0, Math.sin(tt * 0.5)), 6) * Math.sin(tt * 9) * 12], eyeO: !shut, eyeC: shut}); cb.restore();
      // ---- cantuta in the breeze, and the hummingbird that comes to it
      A.sp.forEach(function (s, n) { cb.save(); cb.translate(s[0], s[1]); cb.rotate((Math.sin(tt * 0.9 + n * 1.3) * 2.6 + Math.sin(tt * 2.1 + n) * 0.7) * Math.PI / 180); peru_draw(cb, SP[n]); cb.restore(); });
      if (!dk && hb.t > 0 && hb.t < 9.2) { var A1 = A.sp[1], A2 = A.sp[ph ? 0 : 2], k2 = (ph ? 0.62 : 1.05 * S), f1 = [A1[0] + A1[2] * 1.25, A1[1] + A1[2] * 0.95], f2 = [A2[0] + A2[2] * (ph ? 1.35 : 1.1), A2[1] + A2[2] * 1.05], P = [[W * 0.62, -40], f1, f1, f2, f2, [W * 0.55, -60]], TT = [0, 1.7, 4, 4.8, 7.4, 9.2]; for (k = 0; k < 4 && hb.t > TT[k + 1]; k++); u = peru_ease((hb.t - TT[k]) / (TT[k + 1] - TT[k])); var hx = P[k][0] + (P[k + 1][0] - P[k][0]) * u, hy = P[k][1] + (P[k + 1][1] - P[k][1]) * u + Math.sin(tt * 3) * 3 * S - (k === 0 || k === 4 ? 0 : 0), away = k === 4, wb = Math.sin(tt * 70);
        cb.save(); cb.translate(hx + (k === 1 || k === 3 ? Math.sin(tt * 2.2) * 3 * S : 0), hy); cb.scale(k2 * (away ? -1 : 1), k2); cb.rotate(-0.12); peru_draw(cb, HB, {wn: [wb * 34 - 10], wf: [-wb * 30 + 6]}); cb.restore(); }
      if (co[4] > 0 || dk) condor(cb, co, tt, T); // the owl hunts low, in front of the terraces
    },
    finish: function (t) { T0 = t; CL.forEach(function (c) { c.d = c.x < W * 0.5 ? -1 : 1; }); }
  };
  function out0(T) { return peru_env(T, 2.4, 2.8, 4.6, 5.4); }
};
UIC.peru = {L: ['#3F6A45', '#24432E', 'rgba(255,253,245,0.88)', '#23271C', '#5A5E4C', '#A82453', '#A82453', '#C2602C', '#FFFFFF'], D: ['#123A42', '#061A22', 'rgba(8,28,35,0.84)', '#EEF1E4', '#A9BDB4', '#F0899E', '#F0899E', '#E0B050', '#2A0A14']};
