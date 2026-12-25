// -- batch skatepark
// ---------- drawing helpers: a "pen" collects finished SVG (fills, strokes, gradients, reused shapes) for a layer's raw part ----------
function skatepark_pen(uid) {
  var o = '', defs = '', n = 0, top = '<g fill="none" stroke-linecap="round" stroke-linejoin="round">', memo = {};
  var st = function (s) { return s.map(function (q) { return '<stop offset="' + q[0] + '" stop-color="' + q[1] + '"' + (q[2] == null ? '' : ' stop-opacity="' + q[2] + '"') + '/>'; }).join(''); };
  var sq = function (d) { return d.replace(/\s*([A-Za-z,])\s*/g, '$1').replace(/ -/g, '-').replace(/(^|[^0-9.])0\./g, '$1.'); };
  var P = {
    // a gradient spec ({v: [y0, y1, stops]}, {h: [x0, x1, stops]}, {r: [cx, cy, r, stops]}) or a colour, as a fill
    c: function (f) { if (typeof f === 'string') return f; var key = JSON.stringify(f); if (memo[key]) return memo[key]; var id = uid + (++n), a = f.v || f.h || f.r;
      defs += f.r ? '<radialGradient id="' + id + '" gradientUnits="userSpaceOnUse" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="' + n1(a[2]) + '">' + st(a[3]) + '</radialGradient>'
        : '<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" ' + (f.v ? 'x1="0" x2="0" y1="' + n1(a[0]) + '" y2="' + n1(a[1]) : 'y1="0" y2="0" x1="' + n1(a[0]) + '" x2="' + n1(a[1])) + '">' + st(a[2]) + '</linearGradient>';
      return (memo[key] = 'url(#' + id + ')'); },
    f: function (d, c, op) { if (d) o += '<path d="' + sq(d) + '" fill="' + P.c(c) + '"' + (op == null ? '' : ' opacity="' + op + '"') + '/>'; return P; },
    s: function (d, c, w, op) { if (d) o += '<path d="' + sq(d) + '" stroke="' + P.c(c) + '" stroke-width="' + Math.round(w * 100) / 100 + '"' + (op == null ? '' : ' opacity="' + op + '"') + '/>'; return P; },
    // a list of parts (the engine draws the same lists on its canvas)
    parts: function (L) { L.forEach(function (p) { if (p.s) P.s(p.d, p.s, p.w, p.o); else P.f(p.d, p.f, p.o); }); return P; },
    g: function (tf, fn, ex) { o += '<g transform="' + tf + '"' + (ex || '') + '>'; fn(); o += '</g>'; return P; },
    def: function (k, fn) { if (memo['#' + k]) return P; memo['#' + k] = 1; var was = o; o = ''; fn(); defs += '<g id="' + uid + k + '">' + o + '</g>'; o = was; return P; },
    clip: function (d, fn) { var id = uid + 'c' + (++n); defs += '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath>'; o += '<g clip-path="url(#' + id + ')">'; fn(); o += '</g>'; return P; },
    at: function (k, tf) { o += '<use href="#' + uid + k + '" transform="' + tf + '"/>'; return P; },
    use: function (k, x, y, sx, sy) { o += '<use href="#' + uid + k + '" transform="translate(' + PT(x, y) + ') scale(' + Math.round(sx * 1000) / 1000 + ' ' + Math.round((sy == null ? Math.abs(sx) : sy) * 1000) / 1000 + ')"/>'; return P; },
    out: function () { return (defs ? '<defs>' + defs + '</defs>' : '') + top + o + '</g>'; }
  };
  return P;
}
function skatepark_r(x, y, w, h) { return w > 0 && h > 0 ? rect(x, y, w, h) : ''; }
function skatepark_rr(x, y, w, h, r) { return w > 0 && h > 0 ? rrect(x, y, w, h, r) : ''; }
function skatepark_e(x, y, a, b) { return 'M' + PT(x - a, y) + 'a' + n1(a) + ' ' + n1(b) + ' 0 1 1 ' + n1(2 * a) + ' 0a' + n1(a) + ' ' + n1(b) + ' 0 1 1 ' + n1(-2 * a) + ' 0Z'; }
function skatepark_c(x, y, r) { return skatepark_e(x, y, r, r); }
function skatepark_pg(p) { return 'M' + p.map(function (q) { return PT(q[0], q[1]); }).join('L') + 'Z'; }
function skatepark_ln(p) { return 'M' + p.map(function (q) { return PT(q[0], q[1]); }).join('L'); }
// a smooth curve through points
function skatepark_sm(p, z) { var n = p.length, g = function (i) { return z ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; }, d = 'M' + PT(p[0][0], p[0][1]);
  for (var i = 0; i < (z ? n : n - 1); i++) { var a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2); d += 'C' + PT(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6) + ' ' + PT(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6) + ' ' + PT(c[0], c[1]); } return d + (z ? 'Z' : ''); }

// ---------- the colours: six inks (teal in charge, cream, coral, mustard, a dark one, a little lilac) and what light does to them ----------
var skatepark_C = {
  L: {sky: [[0, '#6DB3B0'], [0.5, '#B4D0B6'], [0.84, '#F1D3A3'], [1, '#EFBF92']], sun: '#FFF3CB', cloud: ['#F8EAD0', '#E3BFA2'], sea: ['#7DB8B0', '#3F8F93'], seaHi: '#F4E8CF', land: ['#8FA79A', '#6F9190'], pier: ['#7A5A4A', '#B98A62'], sand: '#EBCB98',
    deck: '#E8D6B6', deck2: '#D9C3A1', patch: '#CDBFA8', seam: '#BDA586', shade: '#4F4A66', pool: null, teal: ['#1F6E76', '#2F8C90', '#57A7A3', '#9CCBBD'], bare: ['#C9B898', '#D8C8A8', '#E4D6B8', '#EFE4CB'], chalk: '#F8F1DF', cope: ['#F6ECD6', '#DCCBAE', '#A8957D'], wax: '#6D5F58',
    coral: '#DB6749', mus: '#E6AE45', cream: '#F4E8CF', ink: '#2B2A3C', lil: '#A48DBB', wood: ['#D59E63', '#B87C49', '#7F5236'], wall: '#EADCC0', wallD: '#C3AF96', steel: ['#E7E4DA', '#A9AFB0', '#6C7780'], fence: '#7F8C8C', pole: ['#8A9290', '#5C6A6C'], palm: ['#5E9455', '#3D7550', '#2A5847'], dead: '#A97F4E', trunk: ['#A77B56', '#7A5440'], lemon: ['#F0C23F', '#D9962F', '#F9E08A'], hatch: '#3E4B4E', lace: '#2B2A3C', lamp: '#F1EEE2', win: '#3F4A58', water: '#7FA9A4'},
  D: {sky: [[0, '#0B1E26'], [0.55, '#14353D'], [0.86, '#2C5150'], [1, '#6E6650']], sun: '#EFE6C8', cloud: ['#1D434A', '#143239'], sea: ['#2B5355', '#10303A'], seaHi: '#D9A45A', land: ['#17383F', '#0F2A32'], pier: ['#0A1C23', '#1C3C42'], sand: '#24484B',
    deck: '#23434A', deck2: '#1C383F', patch: '#2B4C50', seam: '#152E36', shade: '#07161D', pool: '#B7AA88', teal: ['#175660', '#23737A', '#3F908F', '#8DB9A6'], bare: ['#8E8670', '#A39A80', '#B9AE90', '#CCC09E'], chalk: '#EDE3C8', cope: ['#F0E5C8', '#C2B493', '#6E6857'], wax: '#4B443C',
    coral: '#C9573B', mus: '#DBA03A', cream: '#EADDBD', ink: '#101E27', lil: '#8B79A0', wood: ['#7D674E', '#5F4C3A', '#362D27'], wall: '#5F6D63', wallD: '#34494A', steel: ['#AEB3A4', '#5E7072', '#30464C'], fence: '#4A6466', pole: ['#36504F', '#20383D'], palm: ['#2C5748', '#1E443E', '#143236'], dead: '#5B4D3A', trunk: ['#5A4B3E', '#3A332E'], lemon: ['#E8B93B', '#B9822C', '#F6DC86'], hatch: '#0A1A22', lace: '#EADDBD', lamp: '#FFF6D6', win: '#F0BE62', water: '#54807D'}
};
// a day colour as it looks at night: a little petrol in the light, a lot out of it
function skatepark_n(c, dk, a) { return dk && c.charAt(0) === '#' ? mix(c, '#12303A', a == null ? 0.45 : a) : c; }
// a hand-drawn outline: long edges get a point or two that miss the ruler by up to a
function skatepark_hand(pts, a, rnd, open) { var o = [], n = pts.length, i, p, q, m, k, l; for (i = 0; i < n - (open ? 1 : 0); i++) { p = pts[i]; q = pts[(i + 1) % n]; l = Math.sqrt(Math.pow(q[0] - p[0], 2) + Math.pow(q[1] - p[1], 2)); m = Math.min(5, Math.floor(l / 46)); o.push([p[0] + (rnd() - 0.5) * a, p[1] + (rnd() - 0.5) * a]); for (k = 1; k <= m; k++) o.push([lerp(p[0], q[0], k / (m + 1)) + (rnd() - 0.5) * a * 1.5, lerp(p[1], q[1], k / (m + 1)) + (rnd() - 0.5) * a * 1.5]); } if (open) o.push(pts[n - 1]); return open ? skatepark_ln(o) : skatepark_pg(o); }

// ---------- the bowl: a real surface in space, seen by one camera (1 unit = the camera's height over the deck) ----------
function skatepark_geo(W, H) {
  var ph = H > W, G = {ph: ph, W: W, H: H, hz: H * (ph ? 0.385 : 0.36), n: 2.5};
  var near = H * (ph ? 0.835 : 0.94) - G.hz, far = H * (ph ? 0.535 : 0.525) - G.hz;
  G.f = near; G.Z1 = 1; G.Z2 = near / far; G.B = (G.Z2 - 1) / 2; G.Z0 = (G.Z2 + 1) / 2; G.cx = W * (ph ? 0.43 : 0.45); G.A = W * (ph ? 0.5 : 0.435) * G.Z0 / G.f; G.R = ph ? 0.66 : 0.8; G.S = ph ? W / 390 : Math.min(W / 1280, H / 800);
  return G;
}
function skatepark_pr(G, X, Y, Z) { return [G.cx + G.f * X / Z, G.hz + G.f * (1 - Y) / Z, G.f / Z]; }
// a point on the rim's plan (t: radians, 0 = right, PI / 2 = far side), moved outwards by o
function skatepark_plan(G, t, o) { var c = Math.cos(t), s = Math.sin(t), e = 2 / G.n; return [(G.A + o) * (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), e), G.Z0 + (G.B + o) * (s < 0 ? -1 : 1) * Math.pow(Math.abs(s), e)]; }
// a point on the wall: q = 1 at the rim, 0 where it meets the floor
function skatepark_wall(G, t, q) { var a = q * Math.PI / 2, p = skatepark_plan(G, t, -G.R * (1 - Math.sin(a))); return skatepark_pr(G, p[0], -G.R * Math.cos(a), p[1]); }
// the surface under a point of the plan: height and the way it faces
function skatepark_surf(G, X, Z) {
  var g = function (i) { return Math.pow(Math.abs(X) / (G.A - i), G.n) + Math.pow(Math.abs(Z - G.Z0) / (G.B - i), G.n); }, a = 0, b = G.R, i, m, nx, nz, l, s, c;
  if (g(b) <= 1) return {y: -G.R, n: [0, 1, 0], q: 0};
  for (i = 0; i < 22; i++) { m = (a + b) / 2; if (g(m) > 1) b = m; else a = m; }
  s = 1 - a / G.R; c = Math.sqrt(Math.max(0, 1 - s * s)); nx = -(X < 0 ? -1 : 1) * Math.pow(Math.abs(X) / (G.A - a), G.n - 1) / (G.A - a); nz = -(Z < G.Z0 ? -1 : 1) * Math.pow(Math.abs(Z - G.Z0) / (G.B - a), G.n - 1) / (G.B - a); l = Math.sqrt(nx * nx + nz * nz) || 1;
  return {y: -G.R * c, n: [nx / l * s, c, nz / l * s], q: Math.asin(s) / (Math.PI / 2)};
}

// ---------- the skaters: 100 units tall, standing at 0 0 on their wheels, looking right ----------
var skatepark_WHO = {
  fox: {fur: '#DF7A38', furD: '#B4552A', pale: '#F4E8CF', hel: '#2F8C90', hel2: '#F4E8CF', hm: 0, tee: '#F4E8CF', tee2: '#2B2A3C', tm: 0, sh: '#1F5A66', shoe: '#DB6749', pad: '#2B2A3C', board: '#E6AE45', wh: '#F4E8CF'},
  frog: {fur: '#84A552', furD: '#58803F', pale: '#DCE0A4', hel: '#E6AE45', hel2: '#DB6749', hm: 0, tee: '#DB6749', tee2: '#F4E8CF', tm: 1, sh: '#2B2A3C', shoe: '#F4E8CF', pad: '#1F5A66', board: '#2F8C90', wh: '#E6AE45'},
  coon: {fur: '#A09C98', furD: '#5F5B66', pale: '#ECE4D4', hel: '#DB6749', hel2: '#F4E8CF', hm: 1, tee: '#2F8C90', tee2: '#F4E8CF', tm: 2, sh: '#6B5A4C', shoe: '#2B2A3C', pad: '#2B2A3C', board: '#F4E8CF', wh: '#DB6749'},
  cat: {fur: '#F0DFC2', furD: '#CF9A62', pale: '#FAF2E0', hel: '#2B2A3C', hel2: '#E6AE45', hm: 1, tee: '#E6AE45', tee2: '#F4E8CF', tm: 3, sh: '#4B6E6A', shoe: '#DB6749', pad: '#2B2A3C', board: '#DB6749', wh: '#F4E8CF'},
  puffs: {fur: '#855039', furD: '#643829', hair: '#2E2230', hel: '#E6AE45', hel2: '#2B2A3C', hm: 2, tee: '#DB6749', tee2: '#E6AE45', tm: 3, sh: '#33536B', shoe: '#F4E8CF', pad: '#2B2A3C', board: '#2F8C90', wh: '#DB6749'},
  braid: {fur: '#DDA97C', furD: '#BC8359', hair: '#33242E', hel: '#F4E8CF', hel2: '#DB6749', hm: 1, tee: '#A48DBB', tee2: '#F4E8CF', tm: 2, sh: '#2B2A3C', shoe: '#E6AE45', pad: '#1F5A66', board: '#DB6749', wh: '#F4E8CF'},
  curls: {fur: '#F2CBAE', furD: '#D99B78', hair: '#B5532C', hel: '#2F8C90', hel2: '#E6AE45', hm: 2, tee: '#F4E8CF', tee2: '#DB6749', tm: 0, sh: '#5A4B3E', shoe: '#2B2A3C', pad: '#2B2A3C', board: '#E6AE45', wh: '#DB6749'}
};
var skatepark_BOX = {head: [-31, -36, 62, 56], body: [-14, -4, 28, 36], board: [-35, -18, 70, 20], tail: [-46, -44, 50, 50]};
// one stiff piece of a skater
function skatepark_bit(who, part, dk) {
  var o = skatepark_WHO[who], n = function (c, a) { return skatepark_n(c, dk, a == null ? 0.08 : a); }, L = [], f = function (d, c, op) { L.push({d: d, f: n(c), o: op}); }, s = function (d, c, w, op) { L.push({d: d, s: n(c), w: w, o: op}); }, e = skatepark_e, c = skatepark_c, ink = '#2B1F47';
  if (part === 'board') {
    f('M-32 -15Q-27 -9.8 -21 -9.8H21Q27 -9.8 32 -15L33.4 -12.6Q28 -6 21 -6H-21Q-28 -6 -33.4 -12.6Z', o.board); s('M-31 -14.6Q-26 -9.8 -20 -9.8H20Q26 -9.8 31 -14.6', ink, 1.9); f('M-22 -6.4H-10L-13 -2.8H-19ZM10 -6.4H22L19 -2.8H13Z', '#B9BDB8');
    f(c(-16, -4.3, 4.5) + c(16, -4.3, 4.5), o.wh); f(c(-16, -4.3, 1.7) + c(16, -4.3, 1.7), ink); return L; }
  if (part === 'body') {
    f('M-10.5 1Q0 -2.6 10.5 1L12 21Q0 24.5 -12 21Z', o.tee); if (o.tm === 0) f('M-11 5.4Q0 8 11 5.2L11.2 8Q0 11 -11.2 8.4ZM-11.5 12.6Q0 15.4 11.5 12.2L11.7 15.2Q0 18.2 -11.7 15.6Z', o.tee2); if (o.tm === 1) f('M-10.5 1Q-3 -1.6 1 -1.2L-1.4 22.8Q-8 22.6 -12 21Z', o.tee2); if (o.tm === 2) f('M0.6 5.4L7.4 5L7.8 10.6L1.2 11.2Z', o.tee2); if (o.tm === 3) f('M-11.6 14.6L11 3.4L11.5 10L-11.9 20.6Z', o.tee2); f('M-10.5 1Q-8 -0.4 -5.6 -1Q-7.4 10 -6 22.6Q-9.4 22 -12 21Z', '#2B2A3C', 0.2); f('M-11.7 19Q0 22.6 11.7 19L12.4 27.4Q0 31 -12.4 27.4Z', o.sh); return L; }
  if (part === 'tail') {
    if (who === 'fox') { f('M0 0Q-10 6 -22 2Q-42 -5 -40 -26Q-38 -38 -28 -41Q-31 -28 -22 -20Q-12 -12 0 -8Z', o.fur); f('M-28 -41Q-38 -38 -40 -26Q-40.4 -20 -38 -15Q-34 -20 -29.6 -26Q-31 -33 -28 -41Z', o.pale); f('M0 0Q-10 6 -22 2Q-30 -1 -35 -8Q-20 0 0 -4Z', o.furD); }
    if (who === 'coon') { f('M0 -1Q-14 8 -28 0Q-40 -8 -38 -24Q-36 -32 -29 -31Q-24 -30 -24 -22Q-22 -12 0 -9Z', o.fur); f('M-14 3.4Q-20 4 -25 1.4L-20.6 -11.8Q-17 -9.8 -12.4 -9.6ZM-32 -3.4Q-37 -9 -38 -17L-24 -19Q-23.4 -15.6 -22.2 -13.6ZM-37 -28Q-34 -32.4 -29 -31Q-25.4 -30 -24.6 -26Z', o.furD); }
    if (who === 'cat') s('M-1 -4Q-16 4 -26 -6Q-34 -15 -28 -30', o.furD, 6.6);
    return L; }
  // the head, about 34 across, its middle at 0 0
  var animal = !o.hair, face = function (d) { f(d, o.fur); };
  if (who === 'fox') { f('M-18 -9L-17.6 -33L-3 -19ZM18 -9L18.6 -33L4 -19Z', o.fur); f('M-14.8 -15L-14.8 -27L-7 -19.6ZM15 -15L15.6 -27L8 -19.6Z', '#5A2A3C');
    face('M-18 -4Q-18 -17 0 -17Q18 -17 18.6 -4Q19 4 11.6 9.6Q5.6 15.6 2 15.6Q-4 15.6 -11 10.6Q-18.4 5 -18 -4Z'); f('M-18 -2Q-11 0 -5.6 3.4Q1.6 6 7.4 3.4Q12 0 18.6 -2.4Q19 4 11.6 9.6Q5.6 15.6 2 15.6Q-4 15.6 -11 10.6Q-18 5.4 -18 -2Z', o.pale); }
  if (who === 'coon') { f(c(-13.6, -21, 7) + c(14.4, -21, 7), o.furD); f(c(-13.6, -20.4, 3.6) + c(14.4, -20.4, 3.6), '#D9A79A');
    face('M-19 -2Q-18 -17 0 -17Q18.6 -17 19.6 -2Q18 11 1.6 14.6Q-16 11 -19 -2Z'); f('M-18.6 0Q-8 -10 0 -1.6Q3 -1 5 -1.8Q12 -10 19.2 0Q17 8 10 7.6Q5 6.6 2.6 2.2Q-1 7.6 -7 8Q-15 8.4 -18.6 0Z', o.furD); f('M-7 9Q-1 2.4 2.2 2.4Q6.4 2.6 11 8.6Q8 13.6 1.6 14.6Q-4 13.4 -7 9Z', o.pale); }
  if (who === 'cat') { f('M-18 -10L-16.4 -31L-3 -20ZM18 -10L17.6 -31L4 -20Z', o.fur); f('M-14.6 -16L-14 -26L-7.4 -20ZM15 -16L14.8 -26L8 -20Z', '#DDA08E');
    face('M-18.6 -3Q-18 -17 0 -17Q18.4 -17 19 -3Q18.6 13.4 1 14.4Q-18 13.6 -18.6 -3Z'); f('M9 -10Q19 -10 19 -3Q18.8 4.4 14 9Q7 4 6.6 -3Z', o.furD); }
  if (who === 'frog') { face('M-20 0Q-20 -15 0 -15Q20 -15 20.6 0Q19 14 0.6 14.4Q-19 14 -20 0Z'); f('M-16 8Q0 15 17 7.6Q12 14 0.6 14.4Q-11 14.2 -16 8Z', o.pale); }
  if (!animal) {
    if (who === 'puffs') f(c(-19, 0, 8.4) + c(19.4, 0, 8.4), o.hair); if (who === 'curls') f(c(-16.6, -1, 5.6) + c(-18.4, 6.4, 5.2) + c(-14.6, 12, 4.6) + c(17, -1, 5.6) + c(18.4, 6.4, 5) + c(14.6, 11.6, 4.4), o.hair); if (who === 'braid') { f('M-17 -6H17L18.4 6Q12 8 0 8Q-12 8 -18.4 6Z', o.hair); s('M-15.6 6Q-21 12 -19.6 21', o.hair, 7.4); f('M-23 16.6H-15.6V19.4H-23Z', o.tee2); }
    face('M-15.6 -6Q-17 13 0.6 15.4Q17 13 16 -6Q0 -12 -15.6 -6Z'); if (who !== 'puffs' && who !== 'curls') f(c(-15.8, 2, 3.4), o.fur); f('M-15.6 -6Q0 -12 16 -6L15.8 -1.6Q8 -7 0 -7Q-8 -7 -15.4 -1.6Z', o.hair); }
  // eyes, nose, mouth, cheeks
  if (who === 'frog') { f(c(-10, -20, 8.6) + c(11, -20, 8.6), o.fur); f(c(-9.4, -20.4, 5.8) + c(11.6, -20.4, 5.8), '#FFFFFF'); f(c(-8, -20, 3.5) + c(13, -20, 3.5), ink); f(c(-9.2, -21.6, 1.3) + c(11.8, -21.6, 1.3), '#FFFFFF'); s('M-11 3Q1 11.6 14 2.4', ink, 2); f(e(-13.4, 3.4, 3, 1.9) + e(16, 2.8, 2.6, 1.9), '#DB6749', 0.45); }
  else {
    f(e(-6.4, 0.6, 2.9, 3.8) + e(9.4, 0.4, 2.8, 3.8), ink); f(c(-5.4, -0.9, 1.15) + c(10.3, -1.1, 1.15), '#FFFFFF');
    if (animal) { f(e(2.4, 5, 2.7, 2), ink); s('M-2.6 8.4Q0.6 11.4 2.4 8Q5 11.2 7.8 8', ink, 1.6); } else { s('M-2.6 7.4Q3 12 8.6 6.8', ink, 1.9); if (who === 'curls') { s(c(-6.4, 0.6, 5.4) + c(9.4, 0.4, 5.2) + 'M-1 0.4H4.2', '#FFFFFF', 1.5); } }
    f(e(-11.6, 6, 3, 1.9) + e(14.4, 5.4, 2.4, 1.9), '#DB6749', who === 'coon' ? 0.35 : 0.42); if (who === 'cat') s('M-14 4.6L-21.4 3.2M-14 7.4L-21 8.8M15.6 4.4L21.6 3', ink, 0.9); }
  // the helmet
  if (who === 'frog') { f('M-3.6 -10.4Q-3.2 -26 0.4 -26Q4 -26 4.6 -10.4Q0.6 -11 -3.6 -10.4Z', o.hel); f('M-20.6 -5Q-20.6 -11 -16.6 -13.6Q-9 -9.6 -3 -10.6Q0.6 -11 4 -10.6Q11 -9.8 17.6 -13.6Q21 -11 21 -5Q0.6 -9.6 -20.6 -5Z', o.hel); s('M0.4 -24V-12', o.hel2, 2.6); }
  else { f('M-19.4 -4.6Q-21 -25 0.4 -25.6Q21.4 -25 20 -4.6Q10 -8.8 0.4 -8.8Q-9.6 -8.8 -19.4 -4.6Z', o.hel); if (o.hm === 0) f('M-2.6 -25.4Q0.4 -25.8 3.6 -25.4L5 -8.5Q0.4 -9 -4 -8.6Z', o.hel2); if (o.hm === 1) { f('M5 -20.6L12 -18.4L10.4 -12.6L3.6 -14.6Z', o.hel2); s('M6.6 -17.2L9 -15', o.hel, 1.6); } if (o.hm === 2) f('M-18.9 -11.4Q0 -17.4 19.9 -11.2L20 -4.6Q10 -8.8 0.4 -8.8Q-9.6 -8.8 -19.4 -4.6Z', o.hel2);
    f('M-19.4 -4.6Q-21 -25 0.4 -25.6Q-12 -21 -11.4 -7.4Q-15.6 -6.4 -19.4 -4.6Z', '#2B2A3C', 0.24); f(e(-8, -17.4, 1.6, 2.8) + e(-1, -19.6, 1.3, 2.6), '#2B2A3C', o.hel === '#2B2A3C' ? 0 : 0.45); }
  s('M-15.6 -5.4Q-15.4 6 -7 12.6', ink, 1.5, 0.8); return L;
}
// where every piece of a skater is. q: c crouch 0..1, l lean, hx hips to one side, a [[x, y], [x, y]] both hands from their shoulders, g hand to the board 0..1, look 1 or -1, bx by br the board's own shift and turn, tail its swing
function skatepark_pose(q) {
  var c = q.c || 0, l = q.l || 0, br = q.br || 0, bx = q.bx || 0, by = q.by || 0, cb = Math.cos(br), sb = Math.sin(br), hip = [q.hx || 0, -14 - 31 + 16.5 * c + by * 0.4], P = {hip: hip, legs: [], arms: [], board: [bx, by, br], look: q.look || 1, l: l, tail: q.tail || 0};
  var ik = function (a, b, L, s, up) { var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(0.1, Math.sqrt(dx * dx + dy * dy)), h, m; if (d > 2 * L) { b = [a[0] + dx / d * 2 * L, a[1] + dy / d * 2 * L]; dx = b[0] - a[0]; dy = b[1] - a[1]; d = 2 * L; } h = Math.sqrt(Math.max(0, L * L - d * d / 4)); m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return [a, [m[0] + dy / d * h * s, m[1] - dx / d * h * s], b]; };
  [-1, 1].forEach(function (s) { var fx = s * (q.st || 15), fy = -14.4, F = [bx + fx * cb - fy * sb, by + fx * sb + fy * cb]; P.legs.push(ik([hip[0] + s * 5.4, hip[1] + 1], F, 18, s)); });
  P.neck = [hip[0] + Math.sin(l) * 25, hip[1] - Math.cos(l) * 25]; P.head = [P.neck[0] + Math.sin(l * 0.8) * 15 + (q.look || 1) * 1.6, P.neck[1] - Math.cos(l * 0.8) * 15];
  [-1, 1].forEach(function (s, i) { var sh = [P.neck[0] + Math.cos(l) * s * 9.4 - Math.sin(l) * 4.4, P.neck[1] + Math.sin(l) * s * 9.4 + Math.cos(l) * 4.4], a = q.a && q.a[i] || [s * 19, 12], h = [sh[0] + a[0], sh[1] + a[1]], g = q.gs === s ? q.g || 0 : 0; if (g) h = [h[0] + (bx + s * 3 - h[0]) * g, h[1] + (by - 11 - h[1]) * g]; P.arms.push(ik(sh, h, 14.5, g > 0.5 ? -s : a[1] < 0 ? -s : s)); });
  return P;
}
// a skater with a pose, as things to draw in order: k a stiff piece {k, x, y, r, m}, or p a limb's points with its colour and width
function skatepark_ops(who, q, dk) {
  var o = skatepark_WHO[who], P = skatepark_pose(q), n = function (c) { return skatepark_n(c, dk, 0.08); }, U = [], limb = function (p, c, w) { U.push({p: p, c: n(c), w: w}); }, mid = function (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }, sleeve = o.tee2 === '#FFFFFF' ? o.tee : o.tee2;
  if (!o.hair) U.push({k: 'tail', x: P.hip[0] - 5 * P.look, y: P.hip[1] + 2, r: P.tail * P.look, m: P.look});
  var arm = function (i) { var a = P.arms[i]; limb([a[0], a[1]], o.fur, 7); limb([a[0], mid(a[0], a[1], 0.62)], sleeve, 9.4); limb([a[1], a[2]], o.fur, 6.6); limb([mid(a[1], a[2], 0.05), mid(a[1], a[2], 0.12)], o.pad, 8.6); limb([mid(a[1], a[2], 0.84), a[2]], o.hel2, 8.6); };
  arm(P.look > 0 ? 0 : 1);
  P.legs.forEach(function (g, i) { var s = i ? 1 : -1, d = P.board[2]; limb([g[1], g[2]], o.fur, 7.6); limb([mid(g[1], g[2], 0.62), mid(g[1], g[2], 0.84)], '#F4E8CF', 8); limb([g[0], mid(g[0], g[1], 0.9)], o.sh, 11.6); U.push({p: [[g[2][0] - 4.4 * s * Math.cos(d), g[2][1] + 2.4 - 4.4 * s * Math.sin(d)], [g[2][0] + 4.6 * s * Math.cos(d), g[2][1] + 2.8 + 4.6 * s * Math.sin(d)]], c: n(o.shoe), w: 7.4}); limb([mid(g[1], g[0], 0.05), mid(g[1], g[2], 0.12)], o.pad, 11.4); limb([mid(g[1], g[0], 0.02), g[1]], o.hel2, 5); });
  if (!q.nb) U.push({k: 'board', x: P.board[0], y: P.board[1], r: P.board[2], m: 1});
  U.push({k: 'body', x: P.neck[0], y: P.neck[1], r: P.l, m: P.look}); arm(P.look > 0 ? 1 : 0); U.push({k: 'head', x: P.head[0], y: P.head[1], r: P.l * 0.7 + (q.nod || 0), m: P.look}); return U;
}
// the same skater as SVG
function skatepark_svg(p, who, q, tf, dk) {
  p.g(tf, function () { skatepark_ops(who, q, dk).forEach(function (u) { if (u.p) p.s(skatepark_ln(u.p[1][0] === u.p[0][0] && u.p[1][1] === u.p[0][1] ? [u.p[0], [u.p[0][0] + 0.2, u.p[0][1]]] : u.p), u.c, u.w); else { p.def(who + u.k, function () { p.parts(skatepark_bit(who, u.k, dk)); }); p.at(who + u.k, 'translate(' + PT(u.x, u.y) + ') rotate(' + n1(u.r * 57.3) + ')' + (u.m < 0 ? ' scale(-1 1)' : '')); } }); });
}

// a kid in a skate-park wheelchair, piece by piece
function skatepark_chairOps(q, dk) { var o = skatepark_WHO.curls, n = function (c) { return skatepark_n(c, dk, 0.08); }, l = q.l || 0, nk = [-3 + Math.sin(l) * 25, -36 - Math.cos(l) * 25 - (q.h || 0)], U = [{k: 'chairB', x: 0, y: 0, r: 0, m: 1}], limb = function (p, c, w) { U.push({p: p, c: n(c), w: w}); }, arm = function (s, a) { var sh = [nk[0] + s * 9, nk[1] + 5], e = [sh[0] + a[0], sh[1] + a[1]], m = [(sh[0] + e[0]) / 2 - s * 2, (sh[1] + e[1]) / 2 + 5]; limb([sh, m], o.tee2, 9); limb([m, e], o.fur, 6.6); limb([[m[0] * 0.2 + e[0] * 0.8, m[1] * 0.2 + e[1] * 0.8], e], o.hel2, 8.6); };
  arm(-1, q.a[0]); limb([[-2, -36], [17, -37]], o.sh, 11.6); limb([[17, -37], [21, -17]], o.fur, 7.6); limb([[16, -38], [18, -34]], o.pad, 11); limb([[19, -12.5], [27, -12.5]], o.shoe, 7.4); U.push({k: 'body', x: nk[0], y: nk[1], r: l, m: 1}, {k: 'chairF', x: 0, y: 0, r: q.r || 0, m: 1}); arm(1, q.a[1]); U.push({k: 'head', x: nk[0] + Math.sin(l * 0.8) * 15 + 1.5, y: nk[1] - Math.cos(l * 0.8) * 15, r: l * 0.7 + (q.nod || 0), m: 1}); return U; }
function skatepark_chairBit(k, dk) { var n = function (c) { return skatepark_n(c, dk, 0.08); }, e = skatepark_c; return k === 'chairB' ? [{d: e(2, -19, 16.8), s: n('#2B2A3C'), w: 4}, {d: 'M-17 -58L-14 -29H15L21 -9H28', s: n('#DB6749'), w: 4}, {d: e(20, -5.4, 3.4), s: n('#2B2A3C'), w: 3.6}] : [{d: e(-6, -19.4, 17), s: n('#2B2A3C'), w: 4.8}, {d: e(-6, -19.4, 14.6), f: n('#E6AE45')}, {d: 'M-20.6 -21Q-8 -27 8.4 -21L8.4 -15Q-8 -21 -20.6 -15.4Z', f: n('#2B2A3C')}, {d: e(-6, -19.4, 3), f: n('#F4E8CF')}, {d: e(13, -4.6, 3.6), s: n('#2B2A3C'), w: 3.4}]; }
function skatepark_chair(p, who, x, y, s, dk, C) { p.g('translate(' + PT(x, y) + ') scale(' + Math.round(s * 1000) / 1000 + ')', function () { skatepark_chairOps({l: 0.06, a: [[-14, -20], [4, 16]]}, dk).forEach(function (u) { if (u.p) p.s(skatepark_ln(u.p), u.c, u.w); else { p.def('curls' + u.k, function () { p.parts(u.k.indexOf('chair') ? skatepark_bit(who, u.k, dk) : skatepark_chairBit(u.k, dk)); }); p.at('curls' + u.k, 'translate(' + PT(u.x, u.y) + ') rotate(' + n1(u.r * 57.3) + ')'); } }); }); }

// ---------- the park behind the bowl, the bowl, and (in a still picture) everyone in it ----------
function skatepark_park(p, o) {
  var W = o.W, H = o.H, G = o.G, C = o.C, dk = o.dk, S = o.S, ph = o.ph, pr = o.pr, inv = o.inv, hand = o.hand, tf = o.tf, rnd = o.rnd, f = G.f, i, k, d, d2, u, out = {}, P = skatepark_pg, ln = skatepark_ln, nt = function (c, a) { return skatepark_n(c, dk, a); };
  // one palm: x across, z away, h tall; lean at the top; sc size; v which crown
  var palm = function (x, z, h, lean, sc, v) { var y = pr(0, 0, z)[1], tx = x + lean, ty = y - h, w = 7 * sc, L = [], R = [], n = 11, a; d = ''; for (i = 0; i <= n; i++) { u = i / n; a = [x + lean * u * u + Math.sin(i * 1.9 + v) * sc, y - h * u]; k = w * (1.25 - 0.5 * u + (i ? 0 : 0.5)); L.push([a[0] - k, a[1]], [a[0] - k * 0.84, a[1] - 0.2 * h / n]); R.unshift([a[0] + k * 0.84, a[1] - 0.2 * h / n]); R.unshift([a[0] + k, a[1]]); } p.f(P([[x - w, y], [x + w, y], [x + w - 190 * sc, y + 44 * sc], [x - w - 200 * sc, y + 40 * sc]]), C.shade, 0.28); p.f(P(L.concat(R)), C.trunk[0]).f(P(L.concat(L.map(function (q, m) { return [q[0] + w * (0.7 - 0.3 * m / L.length), q[1]]; }).reverse())), C.trunk[1]); if (o.still) p.g(tf(tx, ty, sc), function () { p.parts(skatepark_crown(C, v)); }); return [tx, ty, sc, v]; };
  out.palms = [];

  // the fence: posts a little out of true, one corner of the mesh peeled back where people climb through
  var fz = 6.0, fb = pr(0, 0, fz)[1], ft = pr(0, 0.62, fz)[1], fx0 = W * (ph ? 0.36 : 0.27), fx1 = W * (ph ? 1.03 : 0.83), st = (ph ? 8 : 10) * S, hx = W * (ph ? 0.54 : 0.475); p.clip(P([[fx0, ft], [fx1, ft], [fx1, fb], [hx + 44 * S, fb], [hx + 10 * S, ft + 14 * S], [hx - 1 * S, fb], [fx0, fb]]), function () { d = ''; for (k = fx0 - (fb - ft); k < fx1; k += st) d += 'M' + PT(k, fb) + 'L' + PT(k + fb - ft, ft) + 'M' + PT(k, ft) + 'L' + PT(k + fb - ft, fb); p.s(d, C.fence, 0.8 * S, 0.8); });
  p.f(P([[hx + 44 * S, fb], [hx + 10 * S, ft + 14 * S], [hx + 50 * S, ft + 27 * S]]), C.fence, 0.55); d = ''; [0, 0.11, 0.235, 0.33, 0.49, 0.6, 0.735, 0.86, 0.985].forEach(function (q, n) { k = lerp(fx0, fx1, q); u = [0, 2, -1, 1, -4, 0, 1, 3, 0][n] * S; d += P([[k, fb + 2 * S], [k + 3 * S, fb + 2 * S], [k + 3 * S + u, ft - 4 * S], [k + u, ft - 4 * S]]); }); p.f(d, C.steel[2]).f(hand([[fx0, ft - 1.6 * S], [fx1, ft - 1 * S], [fx1, ft + 1.4 * S], [fx0, ft + 1 * S]], 1.2), C.steel[1]);

  // the lemonade stand: a hatch propped on a stick, and a fibreglass lemon strapped to the roof
  if (!ph) out.palms.push(palm(W * 0.737, 5.7, H * 0.25, -W * 0.012, 0.74 * S, 1)); (function () { var x = W * (ph ? 0.605 : 0.655), z = pr(0, 0, ph ? 4.7 : 5.1), s = z[2] / 100 * (ph ? 1.05 : 1.16), y = z[1]; p.f(P([[x - 66 * s, y], [x + 66 * s, y], [x - 60 * s, y + 30 * s], [x - 210 * s, y + 27 * s]]), C.shade, 0.28); p.g(tf(x, y, s), function () {
    p.f('M-65 1L-66 -110L63 -112L66 0Z', C.teal[1]).f('M-65 1L-66 -110L-40 -110L-38 1Z', C.teal[0]).s('M-14 -44L-15 0M12 -44V0M39 -45L40 0M-38 -20L-15 -21', C.teal[0], 1.6).f('M-54 -96L52 -98L53 -50L-53 -48Z', dk ? C.win : C.ink);
    p.f('M-46 -66L46 -67V-64L-46 -63Z', C.wood[2]).f('M-40 -76H-31V-66H-40ZM-28 -80H-20V-66H-28ZM12 -74H21V-67H12Z', dk ? C.wood[2] : C.wallD).f('M27 -67Q25 -82 34 -83Q43 -82 41 -67Z', C.lemon[1]); // jars on the shelf
    p.f('M-70 -53L71 -55L72 -46L-69 -44Z', C.wood[0]).f('M-69 -47L72 -49V-46L-69 -44Z', C.wood[2]).f('M-32 -69H-20L-22 -53H-30ZM-12 -67H-1L-3 -54H-10Z', C.cream).f('M-31 -64H-21L-22 -53H-30ZM-11.4 -60H-1.8L-3 -54H-10Z', C.lemon[0]).s('M-25 -64L-21 -78', C.coral, 2);
    p.s('M58 -53L63 -104', C.wood[1], 3); d = d2 = ''; [[-74, -52, -60, -42], [-31, -8, -24, -6], [14, 34, 13, 30], [56, 76, 46, 62]].forEach(function (q) { d += 'M' + q[2] + ' -120L' + q[3] + ' -120L' + q[1] + ' -96L' + q[0] + ' -94Z'; }); p.f('M-62 -120L62 -121L78 -96L-76 -93Z', C.cream).f(d, C.coral).f('M-76 -93L78 -96L77 -91L-75 -88Z', C.wallD).f('M-68 -127L66 -129L67 -120L-67 -118Z', C.wood[1]);
    p.f('M-52 -166Q-46 -170 -44 -180Q-33 -203 1 -204Q36 -203 45 -176Q48 -168 55 -164Q58 -160 53 -157Q47 -155 43 -147Q31 -127 -2 -128Q-34 -129 -45 -150Q-47 -157 -53 -160Q-56 -163 -52 -166Z', C.lemon[0]).f('M-45 -150Q-47 -157 -53 -160Q-56 -163 -52 -166Q-40 -152 -16 -144Q18 -136 43 -147Q31 -127 -2 -128Q-34 -129 -45 -150Z', C.lemon[1]).f('M8 -192L20 -188L24 -178L14 -180Z', C.cream).s('M-19 -199Q-23 -164 -18 -126M29 -196Q34 -164 28 -130', C.wood[2], 2.6).f('M2 -203Q6 -224 33 -222Q28 -203 2 -203Z', C.palm[1]); }); out.kiosk = [x, y, s]; })();

  // the halfpipe: plywood on a frame of studs, one sheet newer than the others
  var hp = ph ? {x0: -0.06, x1: 0.44, zn: 4.4, zf: 5.2, h: 0.84, r: 0.62} : {x0: 0.0, x1: 0.29, zn: 4.3, zf: 5.3, h: 0.96, r: 0.74}, hX0 = inv(W * hp.x0, hp.zn), hX1 = inv(W * hp.x1, hp.zn), pl = (hX1 - hX0) * 0.13, base = hp.h - hp.r, prof = [], N = 12;
  prof.push([hX0, hp.h], [hX0 + pl, hp.h]); for (i = 1; i <= N; i++) { u = i / N * Math.PI / 2; prof.push([hX0 + pl + hp.r * (1 - Math.cos(u)), base + hp.r * (1 - Math.sin(u))]); } for (i = N; i >= 1; i--) { u = i / N * Math.PI / 2; prof.push([hX1 - pl - hp.r * (1 - Math.cos(u)), base + hp.r * (1 - Math.sin(u))]); } prof.push([hX1 - pl, hp.h], [hX1, hp.h]);
  var nr = prof.map(function (q) { return pr(q[0], q[1], hp.zn); }), fr = prof.map(function (q) { return pr(q[0], q[1], hp.zf); }), nb = pr(hX0, 0, hp.zn)[1], a0 = nr[0][0], a1 = nr[nr.length - 1][0], nw = a1 - a0, nh = nb - nr[0][1]; out.hp = {xa: hX0 + pl, xb: hX1 - pl, h: hp.h, r: hp.r, z: (hp.zn + hp.zf) / 2 + 0.1};
  p.f(P([[a0 - 20, nb], [a1, nb], [a1 - 110 * S, nb + 30 * S], [a0 - 20, nb + 34 * S]]), C.shade, 0.28).f(P(nr.concat(fr.slice().reverse())), C.wood[0]);
  p.f(P(nr.slice(12).concat(fr.slice(12).reverse())), C.wood[1]).f(P([nr[4], nr[8], fr[8], fr[4]].concat([])), C.wall, dk ? 0.25 : 0.55); d = ''; [4, 8, 13, 17, 21].forEach(function (q) { d += ln([nr[q], fr[q]]); }); p.s(d, C.wood[2], 1.1 * S, 0.6);
  var side = P(nr.concat([pr(hX1, 0, hp.zn), pr(hX0, 0, hp.zn)])); p.f(side, dk ? C.shade : C.ink, dk ? 0.8 : 0.82); p.clip(side, function () { d = ''; [0.02, 0.1, 0.2, 0.27, 0.72, 0.8, 0.9, 0.975].forEach(function (q, n) { k = a0 + nw * q; u = (n % 3 - 1) * 1.4 * S; d += P([[k - 4 * S, nb], [k + 4 * S, nb], [k + 4 * S + u, nb - nh], [k - 4 * S + u, nb - nh]]); }); d2 = P([[a0, nb - nh * 0.4], [a0 + nw * 0.3, nb - nh * 0.32], [a0 + nw * 0.3, nb - nh * 0.25], [a0, nb - nh * 0.33]]) + P([[a0 + nw * 0.68, nb - nh * 0.05], [a1, nb - nh * 0.72], [a1, nb - nh * 0.63], [a0 + nw * 0.71, nb + 3]]); p.f(d2, C.wood[2]).f(d, C.wood[1]);
    p.f(hand([[a0 + nw * 0.78, nb - nh * 0.62], [a1 + 3, nb - nh * 0.66], [a1 + 3, nb - nh * 0.02], [a0 + nw * 0.785, nb]], 1.6), C.wall).f(P([[a0 + nw * 0.8, nb - nh * 0.1], [a0 + nw * 0.9, nb - nh * 0.56], [a0 + nw * 0.965, nb - nh * 0.55], [a0 + nw * 0.88, nb - nh * 0.32], [a0 + nw * 0.96, nb - nh * 0.33], [a0 + nw * 0.83, nb - nh * 0.03]]), C.coral); });
  p.s(ln(nr), C.wood[1], 7 * S).s(ln(nr.map(function (q) { return [q[0], q[1] - 2 * S]; })), C.wood[0], 3 * S); [1, nr.length - 2].forEach(function (q) { p.s(ln([nr[q], fr[q]]), C.steel[2], 4.6 * S).s(ln([nr[q], fr[q]].map(function (e) { return [e[0], e[1] - S]; })), C.steel[0], 1.4 * S); });
  [[0, 1], [nr.length - 1, nr.length - 2]].forEach(function (q, n) { var a = fr[q[0]], b = fr[q[1]], e = nr[q[0]], h = 24 * S; p.s('M' + PT(a[0], a[1]) + 'v' + n1(-h) + 'M' + PT(b[0], b[1]) + 'v' + n1(-h) + 'M' + PT(e[0], e[1]) + 'l' + PT(n ? 2 * S : 0, -h) + ln([[e[0] + (n ? 2 * S : 0), e[1] - h], [a[0], a[1] - h], [b[0], b[1] - h * 0.96]]), C.steel[2], 1.8 * S); });

  // the stairs and their rail (phones have no room)
  if (!ph) { var z0 = 4.2, z1 = 5.1, sh = 0.72, sn = 5, sx = inv(W * 0.852, z0), sw = 0.175, X1 = inv(W + 60, z0), pf = [[X1, 0], [X1, sh]], fl; for (i = 0; i < sn; i++) pf.push([sx - i * sw, sh * (1 - i / sn)], [sx - i * sw, sh * (1 - (i + 1) / sn)]); pf.push([sx - (sn - 1) * sw, 0]);
    p.f(P([pr(sx - 4 * sw, 0, z0), pr(X1, 0, z0), pr(X1, 0, z0 - 0.3), pr(sx - 4 * sw - 1.1, 0, z0 - 0.26)]), C.shade, 0.28).f(P([pr(sx, sh, z0), pr(X1, sh, z0), pr(X1, sh, z1), pr(sx, sh, z1)]), C.cope[0]); d = d2 = ''; for (i = 0; i < sn; i++) { var ya = sh * (1 - i / sn), yb = sh * (1 - (i + 1) / sn), xx = sx - i * sw; d += P([pr(xx, ya, z0), pr(xx, ya, z1), pr(xx, yb, z1), pr(xx, yb, z0)]); if (i) d2 += P([pr(xx, ya, z0), pr(xx + sw, ya, z0), pr(xx + sw, ya, z1), pr(xx, ya, z1)]); } p.f(d, C.wallD).f(d2, C.cope[0]);
    fl = pf.map(function (q) { return pr(q[0], q[1], z0); }); p.f(P(fl), C.wall); u = pr(sx + 0.3, sh, z0); p.f(P([u, pr(sx + 0.62, sh, z0), pr(sx + 0.2, 0, z0), pr(sx - 0.2, 0, z0)]), C.teal[1]).f('M' + PT(u[0] + 78 * S, u[1] + 30 * S) + 'l' + PT(-6 * S, 13 * S) + 'l' + PT(7 * S, 11 * S) + 'l' + PT(-4 * S, 20 * S), 'none').s('M' + PT(u[0] + 78 * S, u[1] + 2 * S) + 'l' + PT(-6 * S, 13 * S) + 'l' + PT(7 * S, 11 * S) + 'l' + PT(-4 * S, 20 * S), C.wallD, 1.8 * S);
    var rz = 4.55, rl = [[X1, sh + 0.3], [sx + 0.05, sh + 0.3], [sx - (sn - 0.2) * sw, 0.3], [sx - (sn + 0.5) * sw, 0.3]], rq = rl.map(function (q) { return pr(q[0], q[1], rz); }); d = ''; [[sx + 0.44, sh, sh + 0.3], [sx + 0.02, sh, sh + 0.29], [sx - 2.5 * sw, sh * 0.4, 0.66], [sx - (sn + 0.3) * sw, 0, 0.3]].forEach(function (q) { d += ln([pr(q[0], q[1], rz), pr(q[0], q[2], rz)]); }); p.s(d, C.steel[2], 3 * S).s(ln(rq), C.steel[2], 5.4 * S).s(ln(rq), C.coral, 3.4 * S).s(ln([[0.18, 0], [0.62, 0]].map(function (q) { return [lerp(rq[1][0], rq[2][0], q[0]), lerp(rq[1][1], rq[2][1], q[0]) - 0.8 * S]; })), C.steel[0], 2 * S); out.rail = {pts: rl, z: rz, sh: sh, sx: sx, sw: sw, sn: sn}; }

  // two palms at the edges, half out of the picture
  out.palms.push(ph ? palm(W * 0.02, 4.0, H * 0.2, -W * 0.01, 0.82 * S, 0) : palm(W * 0.018, 4.0, H * 0.33, W * 0.012, 1.14 * S, 0)); if (!ph) out.palms.push(palm(W * 0.985, 3.75, H * 0.27, W * 0.012, 1.0 * S, 2));
  // the floodlight, and a wire with a pair of shoes over it
  var L = o.lamp, lz = pr(0, 0, 3.9), s = S * (ph ? 0.86 : 1.06); p.f(P([[L[0] - 4 * s, lz[1]], [L[0] - 2.4 * s, L[1]], [L[0] + 2.4 * s, L[1]], [L[0] + 4.4 * s, lz[1]]]), C.pole[0]).f(P([[L[0] - 4 * s, lz[1]], [L[0] - 2.4 * s, L[1]], [L[0] - 0.4 * s, L[1]], [L[0] - 0.6 * s, lz[1]]]), C.pole[1]); if (dk) p.f(skatepark_c(L[0] - 8 * s, L[1], 118 * s), {r: [L[0] - 8 * s, L[1], 118 * s, [[0, '#FFF1C4', 0.6], [0.45, '#FFF1C4', 0.16], [1, '#FFF1C4', 0]]]});
  p.g(tf(L[0], L[1], s, -11), function () { p.f('M-34 -20L32 -18V-14L-34 -16ZM-34 5L32 7V11L-34 9ZM-32 -20H-28V10H-32ZM24 -18H28V10H24Z', C.pole[1]); [[-23, -14], [-1, -13], [20, -12.6], [-23, 9], [-1, 10]].forEach(function (q) { p.f(P([[q[0] - 9, q[1] - 8], [q[0] + 9, q[1] - 7.4], [q[0] + 8, q[1] + 8], [q[0] - 9.6, q[1] + 7]]), C.pole[1]).f(P([[q[0] - 6.6, q[1] - 5.6], [q[0] + 6.4, q[1] - 5], [q[0] + 5.6, q[1] + 5.6], [q[0] - 7, q[1] + 4.8]]), C.lamp); }); });
  k = [-30, H * (ph ? 0.07 : 0.055)]; u = [L[0], L[1] + 16 * s]; var sag = (ph ? 34 : 62) * S, wq = function (t) { return [lerp(k[0], u[0], t), lerp(k[1], u[1], t) + sag * 4 * t * (1 - t)]; }; d = []; for (i = 0; i <= 18; i++) d.push(wq(i / 18)); p.s(ln(d), dk ? C.steel[1] : C.ink, 1.5 * S, dk ? 0.9 : 0.75); u = wq(ph ? 0.36 : 0.55); out.shoes = [u[0], u[1], S * (ph ? 0.8 : 0.95)]; if (o.still) p.g(tf(u[0], u[1], out.shoes[2], 4), function () { p.parts(skatepark_shoes(C)); });
  skatepark_bowl(p, o, out); return out;
}

// the bowl: half of it has its new paint on
function skatepark_bowl(p, o, out) {
  var W = o.W, H = o.H, G = o.G, C = o.C, dk = o.dk, S = o.S, ph = o.ph, pr = o.pr, rnd = o.rnd, tf = o.tf, i, j, d, u, N = 90, PI = Math.PI, P = skatepark_pg, ln = skatepark_ln, ring = function (of, a, b, y) { var L = [], n = Math.max(6, Math.round(N * Math.abs(b - a) / (2 * PI))), q; for (var m = 0; m <= n; m++) { q = skatepark_plan(G, lerp(a, b, m / n), of); L.push(pr(q[0], y || 0, Math.max(0.6, q[1]))); } return L; };
  // one stripe painted on the deck, walked thin in places
  p.f(ln(ring(0.42, 1.0, 2.86)) + ln(ring(0.25, 2.8, 1.04)).replace('M', 'L') + 'Z', C.coral).f(ln(ring(0.41, 1.34, 1.5)) + ln(ring(0.3, 1.46, 1.36)).replace('M', 'L') + 'Z' + ln(ring(0.33, 2.2, 2.5)) + ln(ring(0.24, 2.44, 2.26)).replace('M', 'L') + 'Z', C.pool || C.deck);
  p.f(ln(ring(0.16, 0, 2 * PI)) + 'Z', C.shade, 0.16).f(ln(ring(0.09, 0, 2 * PI)) + 'Z', C.cope[1]); var lip = ring(0, 0, 2 * PI), hole = ln(lip) + 'Z', xs = lip.map(function (q) { return q[0]; }), xa = Math.min.apply(0, xs), xb = Math.max.apply(0, xs);
  d = ''; for (u = 0.03; u < 2 * PI; u += 0.075 + rnd() * 0.06) d += ln([ring(0, u, u + 0.01)[0], ring(0.09, u + 0.006, u + 0.01)[0]]); p.s(d, C.cope[2], 1.3 * S);
  // arc length along the far half of the rim: 0 = right, 1 = left
  var T = [], L = [0], q0, q1, K = 720; for (i = 0; i <= K; i++) { T.push(i / K * 2 * PI - PI / 2); q1 = skatepark_plan(G, T[i], 0); if (i) L.push(L[i - 1] + Math.sqrt(Math.pow(q1[0] - q0[0], 2) + Math.pow(q1[1] - q0[1], 2))); q0 = q1; } var l0 = L[K / 4], l1 = L[K * 3 / 4] - l0, tu = function (v) { var s = l0 + v * l1, a = 0, b = K, m; while (b - a > 1) { m = (a + b) >> 1; if (L[m] > s) b = m; else a = m; } return lerp(T[a], T[b], (s - L[a]) / (L[b] - L[a] || 1)); };
  var wl = function (v, q) { return skatepark_wall(G, tu(v), Math.max(0, q)); }, hq = G.R * PI / 2, disc = function (v, q, r) { var A = [], m, a; for (m = 0; m < 20; m++) { a = m / 20 * 2 * PI; A.push(wl(v + Math.cos(a) * r / l1, q + Math.sin(a) * r / hq)); } return skatepark_sm(A, 1); }, blob = function (A) { return skatepark_sm(A.map(function (e) { return wl(e[0], e[1]); }), 1); }, tilt = function (a, b, q2, q3) { return P([wl(a, q2), wl(b, q2), wl(b, q3), wl(a, q3)]); };
  var lev = function (q) { var A = []; for (var m = 0; m <= N; m++) A.push(skatepark_wall(G, m / N * 2 * PI, q)); return ln(A) + 'Z'; }, all = rect(xa - 4, G.hz, xb - xa + 8, H - G.hz + 8);
  // the edge a dry roller leaves: v is where the paint stops, w how ragged
  var rough = function (v, w, dir) { var A = [], q = 1.02, m = 0; while (q > -0.02) { var e = v + dir * (m % 2 ? w * (0.35 + rnd() * 0.65) : -w * rnd() * 0.5); A.push(wl(e, q), wl(e + (rnd() - 0.5) * w * 0.3, q - 0.045 - rnd() * 0.03)); q -= 0.06 + rnd() * 0.05; m++; } return A; };
  p.clip(hole, function () {
    p.f(all, C.bare[0]).f(lev(0.7), C.bare[1]).f(lev(0.4), C.bare[2]);
    var edge = rough(0.235, 0.03, -1), pt = P(edge.concat([wl(0.4, 0), wl(0.6, 0), wl(0.8, 0), wl(1, 0), wl(1.25, 0), [xa - 60, H], [xa - 60, G.hz], wl(1.02, 1.05), wl(0.75, 1.05), wl(0.5, 1.05)])); p.clip(pt, function () {
      p.f(all, C.teal[0]).f(lev(0.72), C.teal[1]).f(lev(0.36), C.teal[2]);
      // the painting: a wave, a sun behind it, some bars
      p.f(disc(0.56, 0.3, G.R * 0.6), C.mus).f(blob([[1.3, 0.5], [1.12, 0.62], [1.0, 0.9], [0.9, 0.93], [0.835, 0.74], [0.865, 0.6], [0.9, 0.66], [0.885, 0.44], [0.8, 0.3], [0.74, 0.44], [0.69, 0.5], [0.635, 0.34], [0.6, 0.02], [0.75, -0.02], [1.0, -0.02], [1.3, -0.02]]), C.coral).f(blob([[1.3, 0.2], [1.1, 0.34], [1.0, 0.52], [0.94, 0.42], [0.86, 0.14], [0.78, 0.1], [0.71, 0.2], [0.66, 0.0], [0.9, -0.02], [1.3, -0.02]]), C.cream);
      p.f(P([wl(0.445, 0.02), wl(0.41, 0.02), wl(0.372, 0.8), wl(0.41, 0.84)]) + P([wl(0.392, 0), wl(0.372, 0), wl(0.336, 0.7), wl(0.356, 0.74)]) + P([wl(0.352, 0), wl(0.325, 0), wl(0.292, 0.86), wl(0.322, 0.83)]), C.ink); });
    // the rest is still a chalk drawing on bare concrete, with one test patch of lilac
    p.f([[0.158, 0.3, 0.66], [0.121, 0.24, 0.72], [0.084, 0.34, 0.6]].map(function (e) { var A = [wl(e[0] - 0.001, e[2]), wl(e[0] - 0.012, e[2] + 0.03), wl(e[0] - 0.022, e[2] - 0.01), wl(e[0] - 0.033, e[2] + 0.02), wl(e[0] - 0.034, e[1])], m; for (m = 0; m < 4; m++) A.push(wl(e[0] - 0.03 + m * 0.009, e[1] - 0.07 - rnd() * 0.05), wl(e[0] - 0.026 + m * 0.009, e[1] + 0.02)); return P(A); }).join(''), C.lil).s(blob([[0.215, 0.1], [0.2, 0.6], [0.14, 0.82], [0.07, 0.78], [0.02, 0.5], [0.0, 0.16], [0.1, 0.06]]) + skatepark_sm([wl(-0.02, 0.3), wl(-0.05, 0.62), wl(-0.1, 0.5), wl(-0.09, 0.2)]) + skatepark_sm([wl(-0.05, 0.3), wl(-0.068, 0.46), wl(-0.085, 0.36)]) + skatepark_sm([wl(0.25, 0.62), wl(0.225, 0.78), wl(0.19, 0.74)]), C.chalk, 2.3 * S, dk ? 0.75 : 1);
    var sl = ''; for (i = 0; i < 8; i++) { u = 0.17 + rnd() * 0.04; j = 0.12 + i * 0.1 + rnd() * 0.05; sl += P([wl(u, j), wl(u - 0.02 - rnd() * 0.02, j + 0.012), wl(u - 0.004, j + 0.026)]); } p.f(sl, C.teal[1]);
    // the floor: bare, with the drain, what's left of Tuesday's rain, and wheel marks
    p.f(lev(0), C.bare[3]); var fl = function (X, Z) { return pr(X, -G.R, Z); }, k = G.A / 2.5; p.s(skatepark_sm([fl(-1.1 * k, 2.5), fl(-0.3 * k, 2.2), fl(0.5 * k, 2.3), fl(1.2 * k, 2.6)]) + skatepark_sm([fl(-1.2 * k, 2.1), fl(-0.2 * k, 2.34), fl(0.9 * k, 2.05)]) + skatepark_sm([fl(-0.8 * k, 1.8), fl(0.1 * k, 1.95), fl(0.8 * k, 2.4)]), C.bare[0], 2.4 * S, 0.7);
    p.f(skatepark_sm([fl(-0.82 * k, 2.08), fl(-0.62 * k, 2.3), fl(-0.2 * k, 2.24), fl(0.02 * k, 2.36), fl(0.34 * k, 2.2), fl(0.2 * k, 2.02), fl(-0.12 * k, 2.06), fl(-0.38 * k, 1.94)], 1), C.water).f(skatepark_sm([fl(-0.56 * k, 2.16), fl(-0.3 * k, 2.13), fl(-0.1 * k, 2.18), fl(-0.32 * k, 2.22)], 1), dk ? C.seaHi : C.cream, dk ? 0.5 : 0.6); u = fl(-0.02 * k, 2.12); p.f(skatepark_e(u[0], u[1], 15 * S, 5.4 * S), C.wax).s(ln([[u[0] - 9 * S, u[1] - 1.6 * S], [u[0] + 9 * S, u[1] - 1.6 * S]]) + ln([[u[0] - 9 * S, u[1] + 1.6 * S], [u[0] + 9 * S, u[1] + 1.6 * S]]), C.bare[1], 1.2 * S);
    // seams, then the tiles under the rim (some gone, some from another box)
    d = ''; [-0.16, 0.02, 0.155, 0.3, 0.415, 0.55, 0.68, 0.79, 0.93, 1.06].forEach(function (e) { var A = []; for (j = 0; j <= 5; j++) A.push(wl(e, j / 5 * 0.86)); d += ln(A); }); p.s(d, C.shade, 1 * S, 0.3);
    var t = ['', '', '', ''], n = ph ? 38 : 62; u = -0.2; while (u < 1.25) { j = 1.42 / n * (0.92 + rnd() * 0.16); i = rnd(); t[i < 0.07 ? 3 : i < 0.13 ? 2 : i < 0.34 ? 1 : 0] += tilt(u + 0.0014, u + j - 0.0014, 0.868 + rnd() * 0.004, 0.982); u += j; } p.f(P([wl(-0.2, 0.86)].concat([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25].map(function (e) { return wl(e, 0.86); }), [1.25, 1.1, 1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1, 0, -0.2].map(function (e) { return wl(e, 1); }))), C.bare[0]).f(t[0], C.cream).f(t[1], C.coral).f(t[2], C.mus).f(t[3], C.wax);
    p.f(ln(ring(0, 0, 2 * PI)) + 'Z' + ln(ring(0, 2 * PI, 0, -0.05)) + 'Z', C.cope[0]).f(ln(ring(0, 0, 2 * PI, -0.05)) + 'Z' + ln(ring(0, 2 * PI, 0, -0.085)) + 'Z', C.shade, 0.4);
    // one long shadow from the right-hand rim
    d = [wl(0.39, 1.0), wl(0.35, 0.72), wl(0.335, 0.34), wl(0.35, 0)].concat([fl(0.7 * k, 2.36), fl(0.36 * k, 2.0), fl(0.5 * k, 1.5), fl(0.3 * k, 1.05)]); p.f(skatepark_sm(d) + 'L' + PT(xb + 60, H + 9) + 'L' + PT(xb + 60, G.hz) + 'Z', C.shade, dk ? 0.36 : 0.23); });
  p.s(hole, C.cope[2], 1.4 * S).s(ln(ring(0.09, 0, 2 * PI)) + 'Z', C.cope[2], 1.2 * S, 0.8);
  // wax and grinding on the rim's favourite places
  p.f(ln(ring(0.0, 1.05, 1.42)) + ln(ring(0.05, 1.36, 1.1)).replace('M', 'L') + 'Z' + ln(ring(0.0, 2.05, 2.3)) + ln(ring(0.045, 2.26, 2.1)).replace('M', 'L') + 'Z' + ln(ring(0.0, 5.0, 5.35)) + ln(ring(0.03, 5.3, 5.06)).replace('M', 'L') + 'Z', C.wax, 0.8);
  // the painter has gone for a sandwich: a tin, a tray, the roller on its pole
  var at = function (t, of, h) { return skatepark_at(G, t, of, h); }, tin = at(ph ? 0.5 : 0.42, ph ? 0.1 : 0.34, 0), ts = tin[2] * 0.0062; p.f(P([[tin[0] - 14 * ts, tin[1]], [tin[0] + 14 * ts, tin[1]], [tin[0] - 40 * ts, tin[1] + 12 * ts], [tin[0] - 72 * ts, tin[1] + 11 * ts]]), C.shade, 0.3); p.g(tf(tin[0], tin[1], ts), function () { p.f('M-15 -30L-14 0Q0 5 14 0L15 -30Q0 -25 -15 -30Z', C.steel[1]).f('M-15 -30L-14 0Q-10 2 -6 2.4L-7 -28Z', C.steel[2]).f('M-15 -30Q0 -36 15 -30Q0 -24 -15 -30Z', C.teal[1]).f('M2 -27Q9 -27 11 -29L11 -14Q9 -9 7 -14V-20Q4 -18 4 -22Z', C.teal[1]).s('M-15 -30Q-4 -50 14 -31', C.steel[2], 1.6); });

  // the skaters: only in a still picture (the engine draws them when things move)
  out.sc = ph ? 0.0052 : 0.0062; out.rest = ph ? 2.3 : 2.42; out.land = ph ? 0.17 : 0.06; out.crowd = (ph ? [['curls', 0.46, 1, 0.1], ['braid', 0.76, 0, 0.02]] : [['cat', 0.352, 0, 0.12], ['curls', 0.455, 1, 0.22], ['braid', 0.505, 0, 0.1]]).map(function (q, n) { var z = G.Z2 + 0.14 + q[3], a = pr((W * q[1] - G.cx) * z / G.f, 0, z); return [q[0], a[0], a[1], a[2] * out.sc, q[2], n]; }); out.kid = at(ph ? 1.0 : 0.66, 0.13, 0).slice(0, 3); out.fox = at(out.rest, 0.12, 0).slice(0, 3);
  var sh = function (x, y, s) { p.f(P([[x - 30 * s, y - 3 * s], [x + 28 * s, y - 2 * s], [x + 18 * s, y + 4 * s], [x - 120 * s, y + 20 * s], [x - 128 * s, y + 12 * s]]), C.shade, 0.3); }; out.crowd.concat([[0].concat(out.kid.slice(0, 2), out.kid[2] * out.sc)]).forEach(function (q, n) { if (!(ph && n === out.crowd.length)) sh(q[1], q[2], q[3]); });
  if (o.still) { var put = function (who, x, y, s, q, r) { skatepark_svg(p, who, q, tf(x, y, s, r), dk); }, hp = out.hp, hx = pr(hp.xb - hp.r * 0.2, hp.h - hp.r + hp.r * 0.36, hp.z); put('frog', hx[0], hx[1], hx[2] * 0.0064, {c: 0.6, l: 0.2, a: [[-22, -8], [20, 2]]}, -52);
    out.crowd.forEach(function (q, n) { if (q[4]) skatepark_chair(p, q[0], q[1], q[2], q[3], dk, C); else put(q[0], q[1], q[2], q[3], [{c: 0.42, l: -0.1, look: 1, a: [[-17, 10], [15, 12]]}, {c: 0.1, l: 0.06, look: 1, a: [[-16, 14], [13, -23]]}, {c: 0.12, l: -0.08, look: 1, a: [[-18, 9], [15, -21]]}][n]); });
    if (!ph) put('puffs', out.kid[0], out.kid[1], out.kid[2] * out.sc, {c: 0.24, l: -0.1, look: -1, a: [[-20, -14], [17, 10]]});
    var fx = at(out.land, -0.03, ph ? 1.36 : 1.16); put('fox', fx[0] - (ph ? 16 : 18) * S, fx[1], fx[2] * out.sc * 1.12, {c: 0.92, l: 0.34, g: 1, gs: 1, a: [[-24, -15], [10, 8]], tail: 0.35}, -34); }
}

// ---------- things round the bowl ----------
// a palm's crown, its heart at 0 0, about 230 across; three different ones, each with a dead frond or two still hanging
function skatepark_crown(C, v) {
  var L = [], frond = function (a, len, dr, w, c1, c2) { var N = 8, rib = [], up = [], lo = [], i, u, x, y, dx, dy, l, k, j; for (i = 0; i <= N; i++) { u = i / N; rib.push([Math.cos(a) * len * u, Math.sin(a) * len * u + dr * u * u]); }
    for (i = 0; i < N; i++) { u = (i + 0.5) / N; j = 0.72 + 0.5 * Math.abs(Math.sin(i * 2.4 + a * 7 + v)); dx = rib[i + 1][0] - rib[i][0]; dy = rib[i + 1][1] - rib[i][1]; l = Math.sqrt(dx * dx + dy * dy); dx /= l; dy /= l; k = w * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.16)) * j; x = rib[i + 1][0] + dx * 8 * j; y = rib[i + 1][1] + dy * 8 * j; up.push(rib[i], [x + dy * k * 0.8, y - dx * k * 0.8]); lo.push(rib[i], [x - dy * k * 1.2, y + dx * k * 1.2]); }
    up.push(rib[N]); lo.push(rib[N]); L.push({d: skatepark_pg(up.concat(rib.slice().reverse())), f: c1}, {d: skatepark_pg(lo.concat(rib.slice().reverse())), f: c2}); };
  var F = [[[1.86, 62, 40, 9, 9], [-2.9, 96, 74, 15, 1], [-0.3, 84, 70, 15, 1], [-2.2, 92, 40, 15, 1], [-0.02, 106, 84, 17, 0], [-2.62, 112, 66, 17, 0], [-0.8, 98, 44, 16, 0], [-1.62, 78, 10, 14, 0]], [[1.3, 58, 44, 9, 9], [-3.06, 104, 82, 16, 1], [-0.62, 92, 62, 15, 1], [-2.5, 86, 40, 15, 0], [-0.16, 98, 92, 17, 0], [-1.1, 90, 22, 15, 0], [-1.98, 104, 34, 16, 0]], [[2.1, 54, 40, 8, 9], [1.5, 66, 30, 8, 9], [-2.7, 90, 70, 15, 1], [-0.5, 104, 74, 16, 1], [-1.4, 88, 20, 15, 1], [-3.1, 92, 86, 16, 0], [-0.94, 100, 40, 16, 0], [-2.14, 98, 42, 16, 0]]][v % 3];
  F.forEach(function (q) { frond(q[0], q[1], q[2], q[3], q[4] === 9 ? C.dead : C.palm[q[4]], q[4] === 9 ? C.trunk[1] : C.palm[q[4] + 1]); }); L.push({d: 'M-9 4Q-10 -4 -3 -5Q5 -7 9 0Q12 9 4 13Q-6 15 -9 4Z', f: C.trunk[1]}); return L;
}
// four decks, seen from underneath, standing on their tails with the foot at 0 0; each has been slid on
function skatepark_deck(p, i, C, dk) {
  var n = function (c) { return skatepark_n(c, dk, 0.06); }, w = [23, 27, 22, 24][i], h = [170, 158, 176, 166][i], k, s, j, d = i === 1 ? 'M-27 -22Q-26 0 -8 0H9Q26 -1 27 -22L26 -128Q25 -146 13 -158L-14 -157Q-26 -146 -26 -126Z' : 'M' + -w + ' -24Q' + -w + ' 0 0 0Q' + w + ' 0 ' + w + ' -24V' + (24 - h) + 'Q' + w + ' ' + -h + ' 0 ' + -h + 'Q' + -w + ' ' + -h + ' ' + -w + ' ' + (24 - h) + 'Z', wood = n('#C49763');
  p.g('translate(-3.4 1.6)', function () { p.f(d, n('#5B3D2E')); }); p.f(d, n([C.coral, C.mus, C.cream, C.ink][i]));
  p.clip(d, function () {
    if (i === 0) p.f('M-30 -96Q-14 -108 0 -94Q15 -80 30 -92V-52Q14 -40 -2 -53Q-16 -65 -30 -54Z', n(C.cream)).f('M-30 -42Q-10 -56 4 -41Q18 -28 30 -38V4H-30Z', n(C.ink)).f(skatepark_c(6, -134, 14), n(C.mus));
    if (i === 1) { p.f(skatepark_c(-14, -72, 50), n('#C98A2E')).f(skatepark_c(-14, -72, 44), n(C.cream)).f(skatepark_c(-13, -72, 39), n('#F0C860')); for (k = 0, s = ''; k < 9; k++) { var a = k * 0.7 + 0.2; s += skatepark_ln([[-13 + Math.cos(a) * 5, -72 + Math.sin(a) * 5], [-13 + Math.cos(a) * 38, -72 + Math.sin(a) * 38]]); } p.s(s, n(C.cream), 3); }
    if (i === 2) { p.f('M-3 -160Q-19 -142 -17 -98Q-15 -62 -4 -44L-13 -16Q-1 -22 3 -22Q8 -21 16 -15L7 -45Q17 -68 17 -100Q17 -142 -3 -160Z', n(C.teal[1])).f('M-17 -108Q-15 -62 -4 -44L-13 -16Q-6 -20 -1 -21L0 -44Q-9 -74 -8 -112Z', n(C.teal[0])).f(skatepark_c(-2, -138, 4.4), n(C.cream)).f(skatepark_c(-2, -138, 2), n(C.ink)).s('M-14 -124Q0 -116 15 -125M-10 -104L10 -101M-9 -90L9 -88M-8 -76L7 -74', n(C.cream), 2.4); }
    if (i === 3) { p.f(skatepark_c(-7, -128, 19), n(C.lil)).f('M-30 -86L-9 -74L6 -83L30 -66V-50L5 -65L-10 -57L-30 -69Z', n(C.cream)).f('M-30 -52L-8 -38L8 -49L30 -30V4H-30Z', n(C.coral)); }
    // scratches down to the wood across the middle
    for (k = 0, s = ''; k < 6; k++) { j = -h / 2 + 24 - k * 9 - (k % 2) * 3; s += 'M' + (-w - 2) + ' ' + j + 'L' + n1(-w + 14 + ((k * 7 + i * 5) % 11) * 2.4) + ' ' + n1(j - 3) + 'L' + n1(-w + 5 + (k * 5 % 9)) + ' ' + n1(j - 4.6) + 'L' + (-w - 2) + ' ' + (j - 3) + 'Z'; } p.f(s, wood); });
  var wh = n([C.cream, C.coral, C.mus, C.cream][i]), wd = n([C.wallD, '#A84A34', '#B9822C', C.wallD][i]); [-h + 38, -37].forEach(function (y) { p.f('M-9 ' + (y - 9) + 'H8L9 ' + (y + 8) + 'H-8Z', C.steel[1]).f(rect(-w - 2, y - 3, 2 * w + 4, 6), C.steel[2]).f(skatepark_rr(-w - 10, y - 8, 11, 16, 3.4) + skatepark_rr(w - 1, y - 7.4, 11, 16, 3.4), wh).f(rect(-w - 10, y + 2, 11, 5) + rect(w - 1, y + 2.6, 11, 5), wd); });
}
// the boombox: 200 x 112 with its handle up, standing on 0 0; somebody mended the aerial with tape
function skatepark_boom(p, C) {
  p.s('M-64 -110L-63 -135Q-62 -143 -52 -143L50 -145Q61 -145 62 -135V-110', C.ink, 8).s('M70 -110L96 -150L92 -186', C.steel[1], 3).f('M88 -146L97 -160L104 -155L95 -141Z', C.cream).f('M-84 -4H-60V3H-83ZM61 -4H85L84 3H62Z', C.ink);
  p.f('M-99 -103Q-99 -112 -90 -112L89 -113Q100 -113 100 -102L99 -11Q99 -2 89 -2L-91 -1Q-100 -1 -100 -11Z', C.coral).f('M-100 -26L100 -30L99 -11Q99 -2 89 -2L-91 -1Q-100 -1 -100 -11Z', C.ink, 0.2).f('M-92 -101L92 -102L91 -77L-91 -76Z', C.ink).f('M-85 -96L-28 -97V-82L-85 -81Z', C.mus).s('M-78 -84V-93M-66 -84V-90M-54 -84V-93M-42 -84V-90', C.ink, 2).s('M-62 -82L-60 -97', C.coral, 2.6);
  p.f('M-17 -96H-6V-82H-17ZM-3 -96H8V-82H-3ZM11 -97H22V-83H11ZM39 -96H50V-82H39Z', C.steel[0]).f('M25 -93H36V-79H25Z', C.steel[1]).f(skatepark_c(63, -89.6, 7.6), C.steel[0]).s('M63 -90L59 -95', C.ink, 2).f(skatepark_c(81, -89.6, 3.4), C.steel[2]);
  p.f('M-25 -68L25 -69L26 -33L-25 -32Z', C.ink).f('M-20 -63L20 -64V-39L-20 -38Z', C.cream).f('M-20 -55L20 -56V-50L-20 -49Z', C.teal[1]).f(skatepark_c(-9, -46, 4) + skatepark_c(9, -46.4, 4), C.ink).f('M-23 -27H-12V-18H-23ZM-10 -27H1V-18H-10ZM3 -28H14V-19H3Z', C.steel[1]).f('M16 -26H26V-17H16Z', C.mus);
  [-62, 62].forEach(function (x) { p.f(skatepark_c(x, -39, 32), C.steel[1]).f(skatepark_c(x, -39, 28.4), C.ink); });
}
function skatepark_cone(C) { return [{d: skatepark_c(0, 0, 24.6), f: C.steel[2]}, {d: skatepark_c(0, 0, 19), f: C.ink, o: 0.75}, {d: 'M-9 -1Q-9 -10 1 -10Q10 -9 10 1Q9 10 0 10Q-9 9 -9 -1Z', f: C.mus}]; }
function skatepark_sail(C, dk) { var n = function (c) { return skatepark_n(c, dk, 0.5); }; return [{d: 'M-26 0L23 -1L16 9L-17 10Z', f: n('#F4E8CF')}, {d: 'M-21 5L19 4L16 9L-17 10Z', f: n('#DB6749')}, {d: 'M1 -4Q14 -26 2 -54Q26 -32 23 -6Z', f: n('#F4E8CF')}, {d: 'M-2 -5V-45Q-10 -24 -20 -7Z', f: n('#E6AE45')}, {d: 'M0 0L1 -56', s: n('#5B3D2E'), w: 1.8}]; }
// a pair of shoes somebody threw over the wire, hanging from 0 0
function skatepark_shoes(C) { var S1 = function (x, y, r, m) { var c = Math.cos(r), s = Math.sin(r), t = function (d) { return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, function (q, a, b) { a = (+a - 12) * m; b = +b; return PT(x + a * c - b * s, y + a * s + b * c); }); }; return [{d: t('M-1 1L6 -2L13 0L17 9Q25 11 33 15Q39 18 38 24L1 26Q-3 12 -1 1Z'), f: C.coral}, {d: t('M29 13Q39 17 38 24L28 24Q26 18 29 13Z'), f: C.cream}, {d: t('M0 22L38 21Q41 25 37 29L2 30Q-2 27 0 22Z'), f: C.cream}, {d: t('M10 4L17 1M13 9L20 6M18 12L24 8'), s: C.cream, w: 1.8}, {d: t('M4 9L12 13L4 18Z'), f: C.mus}]; }; return [{d: 'M0 0Q-9 11 -11 25M0 0Q8 16 11 45', s: C.lace, w: 1.7}].concat(S1(-11, 26, 1.15, 1), S1(11, 46, -1.42, -1)); }
// where a skater's feet are over the park: on the rim at angle t, h over the deck
function skatepark_at(G, t, o, h) { var q = skatepark_plan(G, t, o); return skatepark_pr(G, q[0], h || 0, q[1]).concat([q[0], q[1]]); }

SCENES.skatepark = function (W, H, dk, rnd) {
  var C = skatepark_C[dk ? 'D' : 'L'], G = skatepark_geo(W, H), ph = G.ph, S = G.S, hz = G.hz, cx = G.cx, f = G.f, far = Lay(0), mid = Lay(0), near = Lay(0), still = !ANIM, i, k, p, d, u;
  var pr = function (X, Y, Z) { return skatepark_pr(G, X, Y, Z); }, inv = function (sx, Z) { return (sx - cx) * Z / f; }, hand = function (P, a, op) { return skatepark_hand(P, a * S, rnd, op); }, tf = function (x, y, s, r) { return 'translate(' + PT(x, y) + ')' + (r ? ' rotate(' + r + ')' : '') + ' scale(' + Math.round(s * 1000) / 1000 + ')'; };
  var sun = ph ? [W * 0.73, H * 0.215, 46 * S] : [W * 0.862, H * 0.235, 74 * S], lamp = ph ? [W * 0.9, H * 0.13] : [W * 0.952, H * 0.13];

  // ---- far: the sun, three clouds, the headland, the sea, the pier ----
  p = skatepark_pen('skf');
  if (dk) { d = ''; for (i = 0; i < (ph ? 22 : 40); i++) d += skatepark_c(rnd() * W, Math.pow(rnd(), 1.4) * hz * 0.66, (0.5 + rnd() * 0.9) * S); p.f(d, C.cream, 0.6); } else p.f(skatepark_c(sun[0], sun[1], sun[2]), C.sun);
  var cl = [['M0 30Q18 14 44 17Q52 2 78 5Q96 -11 121 0Q139 -7 150 8Q176 1 194 14L231 12Q262 17 300 31Q254 35 226 32Q199 43 167 36Q142 46 108 38Q76 45 52 36Q22 39 0 30Z', 'M34 33Q74 25 104 31Q141 22 178 28Q212 23 250 28L300 31Q254 35 226 32Q199 43 167 36Q142 46 108 38Q76 45 52 36Z'], ['M0 18Q40 6 74 11Q92 -4 126 3L168 0Q205 5 238 17Q206 22 184 19Q150 31 112 23Q66 30 38 22Q14 23 0 18Z', 'M58 22Q98 14 132 19Q164 13 204 18L238 17Q206 22 184 19Q150 31 112 23Q82 28 58 22Z'], ['M0 9Q60 -3 118 5Q170 -4 220 8Q180 12 150 10Q96 17 58 11Q24 13 0 9Z', 'M70 11Q110 6 150 10Q96 17 70 11Z']];
  (ph ? [[-0.16, 0.07, 1.0, 0], [0.56, 0.3, 0.8, 1]] : [[0.27, 0.075, 1.25, 0], [0.6, 0.215, 1.0, 1], [0.035, 0.24, 1.15, 2]]).forEach(function (q) { p.g(tf(W * q[0], H * q[1], q[2] * S), function () { p.f(cl[q[3]][0], C.cloud[0]).f(cl[q[3]][1], C.cloud[1]); }); });
  p.f('M-10 ' + n1(hz + 3) + 'V' + n1(hz - 30 * S) + 'L' + PT(W * 0.05, hz - 37 * S) + 'L' + PT(W * 0.1, hz - 31 * S) + 'Q' + PT(W * 0.16, hz - 34 * S) + ' ' + PT(W * 0.2, hz - 22 * S) + 'L' + PT(W * 0.27, hz - 18 * S) + 'Q' + PT(W * 0.33, hz - 8 * S) + ' ' + PT(W * 0.44, hz - 5 * S) + 'L' + PT(W * 0.49, hz + 3) + 'Z', C.land[0]).f('M-10 ' + n1(hz + 3) + 'V' + n1(hz - 18 * S) + 'L' + PT(W * 0.08, hz - 20 * S) + 'L' + PT(W * 0.13, hz - 11 * S) + 'L' + PT(W * 0.21, hz - 13 * S) + 'L' + PT(W * 0.25, hz - 5 * S) + 'L' + PT(W * 0.36, hz + 3) + 'Z', C.land[1]);
  if (dk) { d = ''; for (i = 0; i < 26; i++) { u = Math.pow(rnd(), 0.8) * 0.44; d += rect(W * u, hz - (2 + rnd() * 26 * (1 - u * 2)) * S, (1.6 + rnd() * 1.6) * S, 1.9 * S); } p.f(d, C.win, 0.85); }
  var seaB = hz + f / 8.4, sandY = hz + f / 6.4; p.f(rect(0, hz, W, seaB - hz + 14), {v: [hz, seaB, [[0, C.sea[0]], [1, C.sea[1]]]]});
  // the sun's road on the water, or the floodlight's; a few loose strokes elsewhere
  d = ''; u = dk ? lamp[0] - 30 * S : sun[0]; [[0, 70, 3], [5, 44, 0], [10, 92, -8], [16, 40, 14], [22, 78, -4], [29, 52, -16], [36, 96, 6]].forEach(function (q) { var y = hz + 3 * S + q[0] * S * (seaB - hz) / (44 * S), w = q[1] * S * (ph ? 0.6 : 1) * (dk ? 0.5 : 1), x = u + q[2] * S; d += 'M' + PT(x - w / 2, y) + 'L' + PT(x + w * 0.4, y - 1.2 * S) + 'L' + PT(x + w / 2, y + 1.6 * S) + 'L' + PT(x - w * 0.3, y + 2.6 * S) + 'Z'; }); p.f(d, C.seaHi, dk ? 0.7 : 0.9);
  d = ''; for (i = 0; i < (ph ? 7 : 15); i++) { k = rnd(); u = rnd() * W; d += skatepark_ln([[u, hz + 6 * S + k * (seaB - hz - 8 * S)], [u + (12 + rnd() * 30) * S, hz + 6.6 * S + k * (seaB - hz - 8 * S)]]); } p.s(d, C.cream, 1.2 * S, dk ? 0.18 : 0.5);
  var px0 = W * (ph ? -0.02 : 0.31), px1 = W * (ph ? 0.44 : 0.565), z = S * (ph ? 0.85 : 1.05), py = hz - 6 * z; d = ''; for (k = px0 + 8 * z, i = 0; k < px1 - 4 * z; k += (13 + (i++ * 7 % 5) * 3) * z) d += skatepark_pg([[k, py], [k + 2.8 * z, py], [k + 2.6 * z + (i % 3 - 1) * z, py + (19 + i % 4 * 2) * z], [k - 0.4 * z + (i % 3 - 1) * z, py + (19 + i % 4 * 2) * z]]); p.f(d, C.pier[0]).f(hand([[px0 - 6, py - 3 * z], [px1, py - 4 * z], [px1 + 1 * z, py + 1.4 * z], [px0 - 6, py + 2 * z]], 0.8), C.pier[1]).s(skatepark_ln([[px0, py - 10 * z], [px1 - 34 * z, py - 11 * z]]), C.pier[1], 1.1 * z);
  // the bait hut at the end, with its one lit window
  u = px1 - 24 * z; p.f(skatepark_pg([[u - 15 * z, py - 3 * z], [u - 14 * z, py - 21 * z], [u + 13 * z, py - 22 * z], [u + 14 * z, py - 3.6 * z]]), dk ? C.pier[1] : C.cream).f(skatepark_pg([[u - 15 * z, py - 3 * z], [u - 14 * z, py - 21 * z], [u - 6 * z, py - 21.4 * z], [u - 6 * z, py - 3.2 * z]]), C.shade, 0.25).f(skatepark_pg([[u - 19 * z, py - 20 * z], [u - 9 * z, py - 33 * z], [u + 12 * z, py - 32 * z], [u + 17 * z, py - 21 * z]]), dk ? C.pier[0] : C.coral).f(rect(u + 1 * z, py - 16 * z, 6 * z, 6.4 * z), C.win);
  if (still) p.g(tf(W * (ph ? 0.8 : 0.72), hz + 10 * S, S * (ph ? 0.62 : 0.86)), function () { p.parts(skatepark_sail(C, dk)); });
  p.f('M-5 ' + n1(seaB + 3 * S) + 'Q' + PT(W * 0.2, seaB - 2 * S) + ' ' + PT(W * 0.45, seaB + 4 * S) + 'T' + PT(W + 5, seaB + 1 * S) + 'V' + n1(sandY + 9) + 'H-5Z', C.sand); far.raw = p.out();

  // ---- mid: the park ----
  p = skatepark_pen('skm'); var gY = pr(0, 0, 6.4)[1], env = {W: W, H: H, G: G, C: C, dk: dk, S: S, ph: ph, still: still, pr: pr, inv: inv, hand: hand, tf: tf, sun: sun, lamp: lamp, rnd: rnd};
  p.f(hand([[-6, gY], [W + 6, gY - 1], [W + 6, H + 6], [-6, H + 6]], 1.4), C.deck).f('M-6 ' + n1(gY) + 'H' + (W + 6) + 'V' + n1(gY + 7 * S) + 'L' + PT(W * 0.6, gY + 5 * S) + 'L' + PT(W * 0.3, gY + 9 * S) + 'L-6 ' + n1(gY + 6 * S) + 'Z', C.deck2);
  if (C.pool) p.f(skatepark_sm([[-30, pr(0, 0, 3.3)[1]], [W * 0.1, pr(0, 0, 4.05)[1]], [W * 0.36, pr(0, 0, 4.5)[1]], [W * 0.66, pr(0, 0, 4.7)[1]], [W * 0.9, pr(0, 0, 4.3)[1]], [W * 1.02, pr(0, 0, 3.4)[1]], [W * 1.06, H * 0.86], [W * 0.9, H + 40], [W * 0.3, H + 60], [-60, H + 30]], 1), C.pool);
  // poured slabs, no two the same size, and one that was mended in another grey
  var ln = C.pool ? C.wax : C.seam; d = ''; [-7.1, -5.2, -3.9, -2.4, -1.5, 0.2, 1.3, 2.9, 3.8, 5.6].forEach(function (x) { d += skatepark_ln([pr(x, 0, 6.4), pr(x + 0.04, 0, 0.9)]); }); [4.9, 3.95, 3.1, 2.2, 1.5, 1.08].forEach(function (q) { k = pr(0, 0, q)[1]; d += 'M-4 ' + n1(k - 1 * S) + 'L' + PT(W * 0.5, k + 0.6 * S) + 'L' + PT(W + 4, k - 0.6 * S); }); p.s(d, ln, 1.1 * S, C.pool ? 0.22 : 0.55);
  p.f(skatepark_pg([pr(1.3, 0, 4.9), pr(2.9, 0, 4.9), pr(2.9, 0, 3.95), pr(1.3, 0, 3.95)]), C.patch, C.pool ? 0.4 : 0.8);
  var PK = skatepark_park(p, env); mid.raw = p.out();

  // ---- near: a ledge with decks leaning on it, the boombox, and the broom that swept the puddle out ----
  p = skatepark_pen('skn'); var bl = ph ? W * 0.46 : W * 0.755, bb = H - (ph ? 16 : 10) * S, y0; z = (ph ? 0.78 : 1) * S; var bt = bb - 92 * z, bm = [bl - (ph ? 74 : 60) * z, bb + 3 * S, (ph ? 0.8 : 0.98) * S];
  // an agave behind the ledge, half out of the picture
  u = ph ? W * 0.93 : W * 0.95; d = ['', '']; [[-1.25, 84, 0], [-0.86, 118, 1], [-0.5, 104, 0], [-0.12, 138, 1], [0.22, 112, 0], [0.62, 126, 1], [1.02, 90, 0]].forEach(function (q) { var a = q[0], l = q[1] * z, c = Math.cos(a), s = Math.sin(a), g = function (x, y) { return PT(u + s * y * l + c * x * z, bt + 10 * z - c * y * l + s * x * z); }; d[q[2]] += 'M' + g(-12, 0) + 'Q' + g(-14, 0.5) + ' ' + g(2, 1) + 'Q' + g(13, 0.45) + ' ' + g(10, 0) + 'Z'; }); p.f(d[0], C.palm[2]).f(d[1], C.palm[1]);
  p.f(skatepark_pg([[bl - 120 * z, bb + 12 * z], [bl + 6 * z, bb - 16 * z], [W + 10, bb - 16 * z], [W + 10, bb + 12 * z]]), C.shade, 0.3).f(hand([[bl, bt + 6 * z], [W + 12, bt + 2 * z], [W + 12, bb + 2 * z], [bl + 3 * z, bb]], 2), C.wall).f(hand([[bl + 1 * z, bt + 40 * z], [bl + 46 * z, bt + 34 * z], [bl + 60 * z, bb], [bl + 3 * z, bb]], 3), C.wallD).f(hand([[bl - 5 * z, bt - 5 * z], [W + 12, bt - 9 * z], [W + 12, bt + 9 * z], [bl - 4 * z, bt + 12 * z]], 1.6), C.cope[0]).f(hand([[bl - 4 * z, bt + 6 * z], [W + 12, bt + 3 * z], [W + 12, bt + 11 * z], [bl - 3 * z, bt + 13 * z]], 1.6), C.cope[1]);
  p.f('M' + PT(bl + 8 * z, bt - 5 * z) + 'L' + PT(bl + 58 * z, bt - 7 * z) + 'L' + PT(bl + 96 * z, bt - 5 * z) + 'L' + PT(bl + 82 * z, bt - 1 * z) + 'L' + PT(bl + 44 * z, bt + 1 * z) + 'L' + PT(bl + 20 * z, bt - 1 * z) + 'Z', C.wax, 0.75);
  (ph ? [[70, 0, -5, 0], [138, 1, 3, 4], [194, 3, -8, 0]] : [[74, 0, -5, 0], [136, 2, 4, -3], [212, 1, -3, 3], [284, 3, 9, 0]]).forEach(function (q) { var x = bl + q[0] * z; p.f(skatepark_pg([[x - 34 * z, bb], [x + 14 * z, bb], [x - 8 * z, bt + 8 * z], [x - 58 * z, bt + 8 * z]]), C.shade, 0.26); p.g(tf(x, bb + q[3] * z, z, q[2]), function () { skatepark_deck(p, q[1], C, dk); }); });
  p.f('M' + PT(bm[0] - 170 * bm[2], bm[1] + 2 * S) + 'L' + PT(bm[0] - 92 * bm[2], bm[1] - 14 * S) + 'L' + PT(bm[0] + 96 * bm[2], bm[1] - 8 * S) + 'L' + PT(bm[0] + 94 * bm[2], bm[1] + 5 * S) + 'Z', C.shade, 0.34); p.g(tf(bm[0], bm[1], bm[2], -1.2), function () { skatepark_boom(p, C); if (still) [-62, 62].forEach(function (x) { p.g('translate(' + x + ' -39)', function () { p.parts(skatepark_cone(C)); }); }); });
  // the broom
  if (!ph) { u = W * 0.158; y0 = H * 0.955; p.f(skatepark_pg([[u - 58 * S, y0 + 16 * S], [u + 40 * S, y0 + 20 * S], [u + 30 * S, y0 + 28 * S], [u - 80 * S, y0 + 22 * S]]), C.shade, 0.3).s(skatepark_ln([[u - 4 * S, y0], [u - 150 * S, y0 - 118 * S], [u - 230 * S, y0 - 184 * S]]), C.wood[1], 7 * S).s(skatepark_ln([[u - 6 * S, y0 + 1.6 * S], [u - 230 * S, y0 - 181 * S]]), C.wood[2], 2 * S).f(hand([[u - 50 * S, y0 - 9 * S], [u + 42 * S, y0 - 3 * S], [u + 41 * S, y0 + 8 * S], [u - 51 * S, y0 + 3 * S]], 1), C.coral); d = 'M' + PT(u - 51 * S, y0 + 2 * S); for (i = 0; i <= 15; i++) d += 'L' + PT(u + (-56 + i * 6.8) * S, y0 + (i % 2 ? 19 : 25 - i % 3 * 3 + i * 0.2) * S); p.f(d + 'L' + PT(u + 41 * S, y0 + 7 * S) + 'Z', C.dead); }
  near.raw = p.out();
  PK.lamp = lamp; if (ANIM) { ANIM.W = W; ANIM.G = G; ANIM.S = S; ANIM.bm = bm; ANIM.sun = sun; ANIM.sea = [hz, seaB]; ANIM.boat = [W * (ph ? 0.8 : 0.72), hz + 10 * S, S * (ph ? 0.62 : 0.86)]; ANIM.pk = PK; }
  return {sky: 'linear-gradient(180deg,' + C.sky.map(function (q) { return q[1] + ' ' + n1(q[0] * hz / H * 100) + '%'; }).join(',') + ')', far: far, mid: mid, near: near};
};
