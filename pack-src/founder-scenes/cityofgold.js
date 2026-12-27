/* City of Gold: a lost golden city in a jungle gorge, for the first ten Founders.
   A great stepped pyramid stands on its plaza; raised white limestone roads (the Maya built exactly these, the sacbeob) run from its
   stair through the terraced city, over the river and out to the falls, where a gold sun mask is set in the cliff. The Founder's
   number is carved on a gold stela beside the road.

   Everything on the ground is placed in one simple perspective: X across, Y up and D away from us, all in the same units, and
   V.p(X, Y, D) says where that is in the picture. The wide picture and the tall one (phones) are the same parts with another camera. */
const K = require("./kit.js");
const {W, H, poly, rect, circ, ell, seg, smooth, P, Sk, lin, rad, AN, n1, PT} = K;

// ---------- colour ----------
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const B = hex(b); return "#" + hex(a).map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("").toUpperCase(); };
// each material has a top (t), a lit side (l), a front (f), a shaded side (s) and a deep tone (d)
const C = {
  L: {sky: [[0, "#FAD78E"], [.3, "#FDE7B0"], [.55, "#FFF3D2"], [1, "#FFF9E8"]], sun: "#FFFBE4", sunG: "#FFE48C", star: "#FFFFFF", cloud: "#FFF9EA", cloudS: "#F9DDA6",
    m1: "#C3D6BE", m2: "#A4C6A6", m3: "#83B48C", haze: "#EFE6BC", mist: "#FFF6DA",
    stone: {t: "#FFF9E8", l: "#FFF2D6", f: "#F3DEB4", s: "#D0AC78", d: "#8E683C"}, gold: {t: "#FFF2AE", l: "#FFE07A", f: "#F0B63C", s: "#C58420", d: "#7E4A12"},
    pyr: {t: "#FFEFA6", l: "#FFDD7C", f: "#EFB645", s: "#B97B22", d: "#7E4A12"}, path: {t: "#FFF6E0", a: "#FBEACB", b: "#EBD2A4", j: "#D3B27C", k: "#FFFDF4", s: "#B8935C"},
    leaf: {h: "#A9D573", l: "#74B95C", f: "#46985A", s: "#2C764E", d: "#1B5742"}, lawn: "#9FCB72", lawnS: "#7DB463", earth: "#D9BE84",
    water: [[0, "#4FB8AC"], [.5, "#3AA6A2"], [1, "#24868E"]], wHi: "#C4F0E2", wSh: "#1B6F7A", cliff: {l: "#B9BE97", f: "#8FA07E", s: "#667F68", d: "#456252"},
    fall: {b: "#D68E22", m: "#F5BE40", f: "#FFE28A", w: "#FFFAE6"}, door: "#5C3818", win: "#7C4F22", coral: "#E4573F", teal: "#1F9E93", jade: "#25B07C", cream: "#FFF3D6", thatch: {l: "#EBC274", f: "#CF9C4C", s: "#A4712F"},
    wood: {l: "#C58E52", f: "#9A6533", s: "#6C421E"}, ink: "#4A2A08", shade: "#6B3E10", sh: .2},
  D: {sky: [[0, "#070C24"], [.4, "#101A42"], [.72, "#243063"], [1, "#4A4678"]], sun: "#FFF3D2", sunG: "#FFD88A", star: "#FFF6DE", cloud: "#2C3869", cloudS: "#3B4679",
    m1: "#2C3967", m2: "#232F5A", m3: "#1B2A4E", haze: "#2B3767", mist: "#5A639C",
    stone: {t: "#8E92C0", l: "#8387B6", f: "#5D6294", s: "#3C416F", d: "#1F2348"}, gold: {t: "#FFE9A4", l: "#FFD873", f: "#CF9636", s: "#7F5426", d: "#3E2720"},
    pyr: {t: "#FFE08A", l: "#F2BE58", f: "#A87432", s: "#5C4032", d: "#2F2230"}, path: {t: "#C9B7C4", a: "#AF9FB6", b: "#94859F", j: "#665B80", k: "#E2CDC6", s: "#40406A"},
    leaf: {h: "#3F7A6A", l: "#2B5E58", f: "#1D474A", s: "#12323C", d: "#0A2030"}, lawn: "#28514F", lawnS: "#1F4346", earth: "#4C4A6E",
    water: [[0, "#1D4C6C"], [.5, "#153C5C"], [1, "#0C2644"]], wHi: "#8FC4D8", wSh: "#081C36", cliff: {l: "#4C5B78", f: "#35445F", s: "#223049", d: "#141F36"},
    fall: {b: "#9E6A24", m: "#E8AC3E", f: "#FFDF8E", w: "#FFF6DA"}, door: "#FFC65A", win: "#FFC65A", coral: "#B8433F", teal: "#1C7C80", jade: "#35D79A", cream: "#C9BFC0", thatch: {l: "#8C7A78", f: "#665A6C", s: "#443E58"},
    wood: {l: "#7C5F5C", f: "#553F4C", s: "#352A40"}, ink: "#2C1806", shade: "#04081C", sh: .42}};

// ---------- small drawing helpers ----------
// a random number maker of its own for each part, so changing one part never moves another
const rng = s => { let q = s * 7919 % 2147483647 || 7; const f = () => (q = q * 16807 % 2147483647) / 2147483647; f(); f(); return (a, b) => a + (b - a) * f(); };
const G = (inner, tf = "", ex = "") => inner ? `<g${tf ? ` transform="${tf}"` : ""}${ex ? " " + ex : ""}>${inner}</g>` : "";
const use = (id, x, y, s = 1, sy = s, ex = "") => `<use href="#${id}" transform="translate(${n1(x)} ${n1(y)}) scale(${+s.toFixed(3)}${sy !== s ? " " + (+sy.toFixed(3)) : ""})"${ex ? " " + ex : ""}/>`;
const op = v => `opacity="${+v.toFixed(2)}"`;
const lerp = (a, b, t) => a + (b - a) * t;
const pl = (pts, close) => "M" + pts.map(p => PT(p[0], p[1])).join("L") + (close ? "Z" : "");
// a leafy outline: small round lobes all the way round an oval
const leafy = (x, y, rx, ry, n, r, flat = 0) => { let d = "", p0; for (let i = 0; i <= n; i++) { const a = -Math.PI + i / n * 2 * Math.PI + (i && i < n ? r(-.12, .12) : 0), q = i && i < n ? r(.9, 1.08) : 1, px = x + Math.cos(a) * rx * q, py = y + Math.sin(a) * ry * q * (Math.sin(a) > 0 ? 1 - flat : 1);
  if (!i) d = "M" + PT(px, py); else { const c = Math.hypot(px - p0[0], py - p0[1]) * .56; d += `A${n1(c)} ${n1(c)} 0 0 1 ${PT(px, py)}`; } p0 = [px, py]; } return d + "Z"; };

// carved patterns, as strokes in a strip from x0 to x1, y down, h high: each returns path data
const MOTIF = {
  // the stepped fret of Mitla and the Puuc cities: a stair, then a square hook turning in on itself
  fret: (x0, x1, y, h) => { const u = h * 1.35, n = Math.max(1, Math.floor((x1 - x0) / u)), g = (x1 - x0 - n * u) / 2, k = h / 16; let d = ""; for (let i = 0; i < n; i++) { const x = x0 + g + i * u + k; d += `M${PT(x, y + h)}v${n1(-5 * k)}h${n1(3 * k)}v${n1(-5 * k)}h${n1(3 * k)}V${n1(y + k)}h${n1(12 * k)}v${n1(10 * k)}h${n1(-8 * k)}v${n1(-5 * k)}h${n1(4 * k)}`; } return d; },
  // the same, turned the other way up
  fret2: (x0, x1, y, h) => { const u = h * 1.2, n = Math.max(1, Math.floor((x1 - x0) / u)), g = (x1 - x0 - n * u) / 2, k = h / 14; let d = ""; for (let i = 0; i < n; i++) { const x = x0 + g + i * u + k; d += `M${PT(x, y)}V${n1(y + h - k)}h${n1(13 * k)}V${n1(y + 2 * k)}h${n1(-8 * k)}v${n1(6 * k)}h${n1(4 * k)}`; } return d; },
  disc: (x0, x1, y, h) => { const u = h * 1.5, n = Math.max(1, Math.floor((x1 - x0) / u)), g = (x1 - x0 - n * u) / 2; let d = ""; for (let i = 0; i < n; i++) { const x = x0 + g + (i + .5) * u; d += circ(x, y + h / 2, h * .42) + circ(x, y + h / 2, h * .13); } return d; },
  lattice: (x0, x1, y, h) => { const u = h * .9, n = Math.max(1, Math.round((x1 - x0) / u)), w = (x1 - x0) / n; let a = `M${PT(x0, y)}`, b = `M${PT(x0, y + h)}`; for (let i = 1; i <= n; i++) { a += "L" + PT(x0 + i * w, i % 2 ? y + h : y); b += "L" + PT(x0 + i * w, i % 2 ? y : y + h); } return a + b; },
  serpent: (x0, x1, y, h) => { const u = h * 1.9, n = Math.max(1, Math.round((x1 - x0) / u)), w = (x1 - x0) / n; let d = `M${PT(x0, y + h * .5)}`, e = ""; for (let i = 0; i < n; i++) { const x = x0 + i * w; d += `Q${PT(x + w * .25, y - h * .32)} ${PT(x + w * .5, y + h * .5)}T${PT(x + w, y + h * .5)}`; e += circ(x + w * .25, y + h * .72, h * .1) + circ(x + w * .75, y + h * .26, h * .1); } return d + e; },
  step: (x0, x1, y, h) => { const u = h * 1.7, n = Math.max(1, Math.floor((x1 - x0) / u)), g = (x1 - x0 - n * u) / 2, k = h / 3, w = u / 7; let d = ""; for (let i = 0; i < n; i++) { const x = x0 + g + i * u + w; d += `M${PT(x, y + h)}v${n1(-k)}h${n1(w)}v${n1(-k)}h${n1(w)}v${n1(-k)}h${n1(w)}v${n1(k)}h${n1(w)}v${n1(k)}h${n1(w)}v${n1(k)}`; } return d; }
};

module.exports = (dk, o = {}) => {
  const NO = o.no || "03", OF = o.of || 10, KIND = o.kind || "FOUNDER", tall = !!o.tall, c = C[dk ? "D" : "L"], id = "cg" + (dk ? "d" : "l") + (tall ? "t" : ""), U = x => `url(#${id}${x})`;
  let defs = "";
  const def = s => { defs += s; };
  const sym = (name, inner) => { def(`<g id="${id}${name}">${inner}</g>`); return id + name; };
  // carving: the same lines twice, first as their own shadow (a little down and right), then in the light
  let relN = 0; const relief = (d, w, dark, a, light, dx = .6, dy = .8) => { if (!d) return ""; const n = id + "r" + relN++; return `<g fill="none" stroke-width="${w}"><g stroke="${dark}" ${op(a)} transform="translate(${dx} ${dy})"><path id="${n}" d="${d}"/></g><use href="#${n}" stroke="${light}"/></g>`; };
  // the camera: the ground under D = 0 is at V.hz + V.k * V.E; things shrink with distance (V.F)
  const V = tall ? {vx: 195, hz: 366, E: 158, F: 850, k: .8} : {vx: 800, hz: 355, E: 247, F: 850, k: 1};
  V.z = D => 1 + D / (D < 0 ? V.F : V.F * (tall ? 1 : 1.24)); V.s = D => V.k / V.z(D); let cam = V; V.p = (x, y, D) => { const s = V.s(D); return [V.vx + x * s, V.hz + (V.E - y) * s]; };
  const p = (x, y, D) => cam.p(x, y, D), Tf = (x, y, D) => { const q = p(x, y, D); return `translate(${n1(q[0])} ${n1(q[1])}) scale(${+cam.s(D).toFixed(3)})`; };
  // distance pales a colour toward the haze
  const hz = (col, D) => mix(col, c.haze, Math.max(0, Math.min(.62, (D - 120) / (dk ? 2300 : 2000)))), far = (m, D) => { const q = {}; Object.keys(m).forEach(k => { q[k] = hz(m[k], D); }); return q; };
  const quad = (a, b, d, e) => poly([a, b, d, e]);
  // the things that light up: by night, and one after another in the finish moment
  const LT = {lamps: [], doors: [], roads: [], fires: [], occ: []};
  // the finish moment's lights are drawn where the lit thing itself is drawn, so whatever stands in front of it stands in front of its light
  // too: mark leaves a place in the drawing, and finish() puts the light there. o: a lamp, a door, or {k: what}
  const MK = [], mark = o => `\u0001${MK.push(o) - 1}\u0001`;
  // a light behind something built in front of it stays dark: every wall is kept with its place in the order of drawing (seen: is the
  // point x, y still in view, for a light that was drawn when there were n walls)
  const seen = (x, y, n) => !LT.occ.some(([a, b, t, u], i) => i >= n && x > a && x < b && y > t && y < u);
  // the finish moment's clock, and a stretch of paving that turns to gold light at time t and stays lit to the end
  const when = t => 1.5 + (t - 1.6) * .8, on = (t, inner) => `<g class="s-f-on s-cg-lit" opacity="0" style="--t:${n1(t * 10) / 10}s">${inner}</g>`, glowUp = (t, d, w) => on(t, `<path d="${d}" fill="${dk ? "#FFDC8A" : "#FFC62E"}" stroke="#FFB52E" stroke-width="${n1(w)}" stroke-opacity=".3" fill-opacity="${dk ? .8 : .72}"/>`);

  def(lin(id + "sky", c.sky) + rad(id + "sung", dk ? [[.2, "#FFE3A8", .6], [.36, "#A593B8", .42], [.62, "#5A62A2", .2], [.82, "#44508E", .07], [1, "#3A4580", 0]] : [[0, c.sunG, 1], [.35, c.sunG, .55], [1, c.sunG, 0]])
    + rad(id + "lamp", [[0, "#FFE7A0", .95], [.3, "#FFC458", .5], [1, "#FF9E30", 0]]) + rad(id + "pool", [[0, "#FFE2A0", .85], [.5, "#FFC060", .4], [1, "#FFA840", 0]])
    + lin(id + "warm", [[0, "#FFB04A", 0], [.4, "#FFB04A", .1], [1, "#FFB850", .62]]) + rad(id + "vig", [[.6, "#000000", 0], [1, dk ? "#02040F" : "#7A4408", dk ? .42 : .14]], ` cx=".5" cy=".45" r=".78"`)
    + lin(id + "goldg", [[0, c.gold.t], [.35, c.gold.l], [.7, c.gold.f], [1, c.gold.s]], 1, 1));

  // ---------- solids ----------
  // a block with straight or leaning walls (b: how far they lean in): the faces we can see, each in its own tone
  const blk = (x0, x1, y0, y1, d0, d1, m, b = 0) => { const fb = [p(x0, y0, d0), p(x1, y0, d0)], ft = [p(x0 + b, y1, d0 + b), p(x1 - b, y1, d0 + b)], bt = [p(x0 + b, y1, d1 - b), p(x1 - b, y1, d1 - b)], bb = [p(x0, y0, d1), p(x1, y0, d1)]; let s = "";
    if (bt[1][0] > ft[1][0] + .15) s += P(quad(fb[1], ft[1], bt[1], bb[1]), m.s); if (bt[0][0] < ft[0][0] - .15) s += P(quad(fb[0], ft[0], bt[0], bb[0]), m.l);
    if (y1 < V.E) s += P(quad(ft[0], ft[1], bt[1], bt[0]), m.t); LT.occ.push([fb[0][0], fb[1][0], ft[0][1], fb[0][1]]); return s + P(quad(fb[0], fb[1], ft[1], ft[0]), m.f); };
  // its shadow on the ground, thrown to the right and a little back
  const cast = (x0, x1, y, d0, d1, h, a = 1) => { const u = h * .62, v = h * .3; return P(poly([p(x0, y, d0), p(x1, y, d0), p(x1 + u, y, d0 + v), p(x1 + u, y, d1 + v), p(x1, y, d1)]), c.shade, op(c.sh * a)); };
  // a flight of steps facing us, from y0 up to y1, its foot at depth D (each step runs back); cheeks: low walls at both sides
  const flight = (x, y0, y1, D, w, n, m, run = 3, cheek = 5) => { let tr = "", ri = ""; const h = (y1 - y0) / n; for (let i = 0; i < n; i++) { const a = p(x - w / 2, y0 + i * h, D + i * run), b = p(x + w / 2, y0 + (i + 1) * h, D + i * run), e = p(x + w / 2, y0 + (i + 1) * h, D + (i + 1) * run), f = p(x - w / 2, y0 + (i + 1) * h, D + (i + 1) * run);
      ri += poly([a, [b[0], a[1]], b, [a[0], b[1]]]); tr += poly([[a[0], b[1]], b, e, f]); }
    const s = P(ri, m.s) + P(tr, m.t); if (!cheek) return s; const L = blk(x - w / 2 - cheek, x - w / 2, y0, y1 + 3, D - 2, D + n * run, m), Q = blk(x + w / 2, x + w / 2 + cheek, y0, y1 + 3, D - 2, D + n * run, m); return x < 0 ? L + s + Q : Q + s + L; };

  // ---------- roads ----------
  // a raised road along points [X, D] at height y: a kerb face, the paving with its joints and a few paler and darker slabs, and
  // dressed kerb stones down both sides. q.flat: a road that runs away from us, cut square across at both ends so it meets a stair, a
  // lane or a doorstep edge to edge
  const road = (pts, y, w, q = {}) => { const g = i => pts[Math.max(0, Math.min(pts.length - 1, i))], mid = [], r = rng(q.seed || 5), st = q.st || 9;
    for (let i = 0; i < pts.length - 1; i++) { const a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2), n = Math.max(2, Math.round(Math.hypot(d[0] - b[0], d[1] - b[1]) / st)); for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, cr = j => .5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t * t * t); mid.push([cr(0), cr(1)]); } }
    const kf = .5 - Math.max(.08, 1.8 / w), nor = mid.map((m, i) => { if (q.flat) return [-1, 0]; const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
    const at = (i, t) => p(mid[i][0] + nor[i][0] * w * t, y, mid[i][1] + nor[i][1] * w * t), side = t => mid.map((_, i) => at(i, t)), L = side(-.5), Rr = side(.5), Li = side(-kf), Ri = side(kf), D0 = mid.reduce((s, m) => s + m[1], 0) / mid.length, m = far(c.path, D0), sc = V.s(D0), up = q.up == null ? 3 : q.up;
    const low = a => a.map(([x, v]) => [x, v + up * sc]);
    let s = q.flat ? P(pl(L.map(([x, v]) => [x + Math.min(2.4, 2.2 * sc), v]).concat(L.slice().reverse()), 1), m.s, op(.8)) : up ? P(pl(low(L).concat(low(Rr).reverse()), 1), m.s) : ""; s += P(pl(L.concat(Rr.slice().reverse()), 1), m.a);
    // slabs: rows across the road, each split at its own places
    let jo = "", hi = "", lo = ""; const nn = Math.max(2, Math.round(w / 15)); if (sc > .5) for (let i = 0; i < mid.length - 1; i++) { if (i && (sc > .72 || i % 2)) jo += seg(...at(i, -kf), ...at(i, kf)); if (sc < .72) continue; const off = (i % 2) * .5; for (let k = 0; k < nn; k++) { const t = -kf + 2 * kf * (k + off) / nn, t2 = -kf + 2 * kf * Math.min(nn, k + off + 1) / nn; if (k + off > 0) jo += seg(...at(i, t), ...at(i + 1, t)); const v = r(0, 1); if (v < .13) hi += quad(at(i, t), at(i, t2), at(i + 1, t2), at(i + 1, t)); else if (v > .87) lo += quad(at(i, t), at(i, t2), at(i + 1, t2), at(i + 1, t)); } }
    s += P(hi, m.t) + P(lo, m.b) + Sk(jo, m.j, n1(Math.max(.5, .9 * sc)), op(dk ? .75 : .8));
    // kerbs
    const kb = P(pl(L.concat(Li.slice().reverse()), 1) + pl(Rr.concat(Ri.slice().reverse()), 1), m.k); let kj = ""; if (sc > .72) for (let i = 0; i < mid.length; i += 2) kj += seg(...at(i, -.5), ...at(i, -kf)) + seg(...at(i, .5), ...at(i, kf)); s += kb + Sk(kj, m.j, n1(Math.max(.5, .8 * sc)));
    // its light in the finish moment: stretch by stretch from where the light comes in (q.o = that X, or the road's start)
    if (q.t0 != null) { const SL = sc > .6 ? .26 : .36, N = mid.length - 1, i0 = q.o == null ? 0 : mid.reduce((b, m, i) => Math.abs(m[0] - q.o) < Math.abs(mid[b][0] - q.o) ? i : b, 0), far2 = Math.max(i0, N - i0), tm = i => when(q.t0 + (q.t1 - q.t0) * Math.abs(i - i0) / far2), run = [];
      for (let i = 0; i < N; i++) { const u = Math.floor(tm(i + .5) / SL), l = run[run.length - 1]; if (l && l.u === u) l.b = i + 1; else run.push({u, a: i, b: i + 1}); }
      s += run.map(({u, a, b}) => glowUp(u * SL, pl(L.slice(a, b + 1).concat(Rr.slice(a, b + 1).reverse()), 1), 9 * sc)).join(""); mid.forEach((_, i) => LT.roads.push([...at(i, 0), tm(i)])); }
    return s; };
  // paved ground: a polygon in the ground plane with rows of slabs
  const pave = (x0, x1, y, d0, d1, q = {}) => { const m = q.D ? far(c.path, q.D) : c.path, r = rng(q.seed || 3), rows = q.rows || 6, sw = q.sw || 26; let jo = "", hi = "", lo = ""; const cor = [p(x0, y, d0), p(x1, y, d0), p(x1, y, d1), p(x0, y, d1)];
    for (let i = 0; i < rows; i++) { const a = lerp(d0, d1, i / rows), b = lerp(d0, d1, (i + 1) / rows); if (i) jo += seg(...p(x0, y, a), ...p(x1, y, a)); for (let x = x0 + (i % 2 ? sw / 2 : sw); x < x1 - 4; x += sw) { jo += seg(...p(x, y, a), ...p(x, y, b)); const v = r(0, 1), e = Math.min(x1, x + sw), f = quad(p(x, y, a), p(e, y, a), p(e, y, b), p(x, y, b)); if (v < .12) hi += f; else if (v > .88) lo += f; } }
    return P(poly(cor), m.a) + P(hi, m.t) + P(lo, m.b) + Sk(jo, m.j, .8, op(.7)) + (q.lit || []).map(([t, a, b]) => { LT.roads.push([...p((a + b) / 2, y, (d0 + d1) / 2), t]); return glowUp(t, poly([p(a, y, d0), p(b, y, d0), p(b, y, d1), p(a, y, d1)]), 3); }).join(""); };
  // when the light reaches a place on the ground: with the nearest stretch of road
  const litAt = (X, y, D) => { const [x, v] = p(X, y, D); let b = 1e9, t = 2; LT.roads.forEach(([a, u, z]) => { const e = Math.hypot(a - x, (u - v) * 1.6); if (e < b) { b = e; t = z; } }); return t; };
  // where a street crosses a lane: one square of paving, no kerbs across the way
  const cross = (X, y, D, w, lw) => pave(X - w / 2 - .4, X + w / 2 + .4, y, D - lw / 2 - .6, D + lw / 2 + .6, {D, rows: Math.max(2, Math.round(lw / 14 * V.s(D) * 1.3)), sw: 17 / Math.max(.6, V.s(D)), seed: Math.round(D) + 7, lit: [[litAt(X, y, D), X - w / 2, X + w / 2]]});
  // the short path from a lane to a doorstep or the foot of a building's stair (it runs on a little under the step, which is drawn after it)
  const spur = (X, y, d0, d1, w) => { d1 += 3; const t = (litAt(X, y, d0) - 1.5) / .8 + 1.6; return road([[X, d0], [X, (d0 + d1) / 2], [X, d1]], y, w, {flat: 1, seed: Math.round(X + d0) % 90 + 100, st: 9, t0: t + .1, t1: t + .3}); };
  // a stretch of the street, from the top of one stair (x0) to the foot of the next (x1): straight over the lane, then a gentle bend
  const street = (x0, x1, y, d0, lf, d1, w, sd, t0, t1) => { const e = d1 - 26, pt = [[x0, d0], [x0, (d0 + lf) / 2], [x0, lf]]; for (let i = 1; i < 5; i++) { const t = i / 5; pt.push([lerp(x0, x1, t * t * (3 - 2 * t)), lerp(lf, e, t)]); } pt.push([x1, e], [x1, d1]); return road(pt, y, w, {flat: 1, seed: sd, t0, t1, st: 12}); };
  // ---------- fire and lamps ----------
  const FL = [["M-6 0C-10 -6 -6 -11 -4.4 -15C-3 -11 -1.4 -12 0 -22C4 -17 3 -12 5 -11C6 -13 6 -14 6.4 -16C9.4 -10 10 -5 6 0Z", "M-3.6 0C-6 -4 -3 -8 -1.2 -13C.8 -9 2 -8 3.4 -7C5.4 -3 4.6 -1 3.4 0Z", "M-1.8 0C-3.2 -2.4 -1 -4.6 .2 -7.4C1.8 -4.4 2.8 -2 1.6 0Z"],
    ["M-6 0C-9.4 -5 -8.4 -9 -5.6 -12.4C-5.4 -9.4 -4 -8.4 -3 -9.4C-3.4 -15 1 -18 1.8 -25C5.4 -19 4 -14 5.4 -11C8.4 -8 9.4 -3 6 0Z", "M-3.8 0C-5.6 -4 -3.6 -6 -2 -8C-1.6 -11 1 -12 1.4 -15.6C3.8 -11 3 -8 4 -6C5.4 -3 4.4 -1 3.4 0Z", "M-1.6 0C-2.8 -3 -.4 -5 .8 -8C2 -5 2.8 -2 1.8 0Z"],
    ["M-6 0C-10.4 -5 -9 -11 -6.8 -17.6C-5 -13 -4.4 -11 -2.8 -11C-1.6 -13 -1 -15 -1.2 -19C3 -15 4 -11 4.4 -8.6C5.6 -9.4 6 -10.4 6.2 -12C9 -8 9.2 -3 6 0Z", "M-3.8 0C-6.4 -4 -5 -7.4 -4 -10.4C-2.4 -7 -.8 -7.4 .2 -10.4C2.6 -7 3 -5 3.6 -3.6C4.6 -2 4 -.8 3.2 0Z", "M-2.2 0C-3.2 -2.6 -2 -4 -1.2 -6C.6 -4 2.4 -2 1.4 0Z"]];
  const flame = (x, y, s, v = 0) => G(`<g class="sa s-cg-lick" style="animation-duration:${[1.7, 2.3, 1.3][v % 3]}s;animation-delay:-${[.4, 1.1, .8][v % 3]}s">${P(FL[v % 3][0], "#F26A2C")}${P(FL[v % 3][1], "#FFAE3C")}${P(FL[v % 3][2], "#FFF0AE")}</g>`, `translate(${n1(x)} ${n1(y)}) scale(${n1(s)} ${n1(s)})`);
  const mg = c.gold, ms = c.stone;
  // a roadside lamp: a squared stone post with a gold fire bowl. Unlit by day; by night a small flame, and its light on the road
  const lampArt = v => P("M-4.4 0V-3H4.4V0Z", ms.s) + P("M-3 -3L-2.4 -17H2.4L3 -3Z", ms.f) + P("M-3 -3L-2.4 -17H-.8L-1 -3Z", ms.l) + P("M1.2 -17H2.4L3 -3H1.4Z", ms.s) + P("M-3.6 -17H3.6V-19H-3.6Z", ms.t) + Sk("M-2.6 -10H2.6", ms.d, .7, op(.5))
    + (dk ? flame(0, -23.4, .5, v) : P("M-3.6 -24.6Q0 -26.6 3.6 -24.6Z", "#5A3A1E")) + P("M-5.4 -24.6H5.4C5 -21 2.8 -19 0 -19C-2.8 -19 -5 -21 -5.4 -24.6Z", mg.f) + P("M-5.4 -24.6H-1.4C-2 -21.6 -1.6 -20 -.8 -19C-3.2 -19.2 -5 -21.4 -5.4 -24.6Z", mg.l) + P("M-5.9 -25.4H5.9V-24H-5.9Z", mg.t);
  sym("lm0", lampArt(0)); sym("lm1", lampArt(1)); sym("lm2", lampArt(2));
  // lamps stand at X, D on ground y; their glows go on later, over the buildings beside them
  let lampN = 0; const lamp = (X, y, D, s = 1) => { const q = p(X, y, D), k = V.s(D) * s; const o = [q[0], q[1], k, 0, LT.occ.length]; LT.lamps.push(o); return use(id + "lm" + (lampN++ % 3), q[0], q[1], k) + mark(o); };
  // a big fire bowl on a stepped stone foot: burning by day and by night
  const brazier = (x, y, s, v) => { const o = [x, y, s]; LT.fires.push(o); return brazierArt(x, y, s, v) + mark(o); }, brazierArt = (x, y, s, v) => P(`M${n1(x + 10 * s)} ${n1(y)}l${n1(26 * s)} ${n1(-4 * s)}l${n1(-4 * s)} ${n1(-3 * s)}h${n1(-20 * s)}Z`, c.shade, op(c.sh)) + G(P("M-12 0V-4H12V0Z", ms.s) + P("M-12 -4H12V-5H-12Z", ms.t) + P("M-8.6 -5V-10H8.6V-5Z", ms.f) + P("M-8.6 -5V-10H-3V-5Z", ms.l) + P("M4 -5V-10H8.6V-5Z", ms.s) + flame(0, -21, 1, v) + P("M-13 -22H13C12.4 -14 7 -10 0 -10C-7 -10 -12.4 -14 -13 -22Z", mg.f) + P("M-13 -22H-5C-6 -15 -5 -12 -2.4 -10C-8 -10.6 -12.6 -14.6 -13 -22Z", mg.l) + P("M7 -22H13C12.4 -14.6 8 -10.8 3 -10.2C6 -13 7 -17 7 -22Z", mg.s)
    + P("M-14 -23.6H14V-21.4H-14Z", mg.t) + Sk("M-10.6 -17.6Q0 -13 10.6 -17.6", mg.d, .9, op(.6)) + P(circ(0, -15.6, 1.7), c.jade), `translate(${n1(x)} ${n1(y)}) scale(${+s.toFixed(2)})`);
  // the light a fire throws: a halo in the air and a pool on the ground
  const halo = (x, y, r, a = 1) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${U("lamp")}" ${op(a)}/>`, pool = (x, y, rx, ry, a = 1) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${U("pool")}" ${op(a)}/>`;

  // ---------- plants ----------
  const treeArt = (sd, m) => { const r = rng(sd); return P(leafy(0, 0, 22, 17, 13, r, .25), m.s) + P(leafy(-3, -3, 17, 12, 11, r, .1), m.f) + P(leafy(-7, -7, 10, 6.6, 8, r) + leafy(7, -5, 7, 4.4, 7, r), m.l) + P(leafy(-9, -9.4, 5, 2.8, 6, r), m.h); };
  [21, 34, 55].forEach((sd, i) => { sym("tr" + i, treeArt(sd, c.leaf)); sym("tf" + i, treeArt(sd + 3, far(c.leaf, 900))); });
  const tree = (x, y, s, i = 0, fr = false) => use(id + (fr ? "tf" : "tr") + i % 3, x, y, s);
  // a low bush, with or without flowers
  sym("bu", P(leafy(0, -4, 11, 6.4, 9, rng(8), .4), c.leaf.s) + P(leafy(-2, -5.4, 8, 4.2, 8, rng(9), .2), c.leaf.f) + P(leafy(-4, -7, 4.4, 2.2, 6, rng(10)), c.leaf.l));
  sym("bf", P(leafy(0, -4, 11, 6.4, 9, rng(18), .4), c.leaf.s) + P(leafy(-2, -5.4, 8, 4.2, 8, rng(19), .2), c.leaf.f) + P([[-7, -6], [-3, -9], [2, -7], [6, -4.6], [-1, -4], [-5, -2.6], [4, -9]].map(([x, y], i) => circ(x, y, i % 2 ? 1.5 : 1.9)).join(""), dk ? "#C0527A" : "#F0638A") + P(circ(-3.4, -9.4, .7) + circ(1.6, -7.4, .7), "#FFD0DC", op(dk ? .4 : .9)));
  // a tuft: long blades from one root
  const blades = (x, y, n, h, w, r, lean = 0) => { let d = ""; for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) / n * 2.2 + r(-.15, .15) + lean, L = h * r(.75, 1.05), tx = x + Math.sin(a) * L, ty = y - Math.cos(a) * L * .92, qx = x + Math.sin(a * .4) * L * .6, qy = y - L * .72; d += `M${PT(x - w, y)}Q${PT(qx - w * .7, qy)} ${PT(tx, ty)}Q${PT(qx + w * .9, qy + w)} ${PT(x + w, y)}Z`; } return d; };
  // a trailing vine: four thin stems with small paired leaves
  { let v = "", l = "", d = ""; [[-5.4, 15], [-1.8, 24], [2, 12], [5.6, 19]].forEach(([x, L], u) => { v += `M${x} -1q${u % 2 ? 1.4 : -1.4} ${n1(L / 2)} 0 ${L}`; for (let w = 1, z = u; w < L + 1; w += 3, z++) { const g = z % 2 ? 1 : -1, y = n1(w), t = `M${n1(x)} ${y}q${n1(g * 1.2)} -2 ${n1(g * 4)} -.6q${n1(g * -1)} 3 ${n1(g * -4)} .6Z`; if (z % 3) l += t; else d += t; } }); sym("vn", Sk(v, c.leaf.s, 1) + P(d, c.leaf.f) + P(l, c.leaf.l)); }
  sym("tu", P(blades(0, 0, 7, 13, .9, rng(4)), c.leaf.s) + P(blades(-1, 0, 5, 11, .8, rng(6)), c.leaf.l));
  // a palm: a ringed trunk that curves up to its crown, and feathery fronds, the back ones darker
  const palmArt = (h, lean, sd) => { const r = rng(sd), tx = lean, ty = -h, cx = lean * .2, cy = -h * .6, at = t => { const u = 1 - t; return [2 * u * t * cx + t * t * tx, 2 * u * t * cy + t * t * ty]; }, tw = t => 3.4 - 1.5 * t, Lp = [], Rp = [], Mp = []; let rings = "";
    for (let i = 0; i <= 8; i++) { const t = i / 8, [x, y] = at(t); Lp.push([x - tw(t), y]); Rp.push([x + tw(t), y]); Mp.push([x - tw(t) * .2, y]); } for (let t = .08; t < .95; t += .1) { const [x, y] = at(t); rings += `M${PT(x - tw(t), y)}q${n1(tw(t))} 1.6 ${n1(tw(t) * 2)} 0`; }
    const frond = (a, L) => { const ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * .5 + L * .42, qx = (tx + ex) / 2, qy = (ty + ey) / 2 - L * .34, pt = t => { const u = 1 - t; return [u * u * tx + 2 * u * t * qx + t * t * ex, u * u * ty + 2 * u * t * qy + t * t * ey]; }, A = [], B = [], N = 11;
      for (let i = 1; i < N; i++) { const t = i / N, [x, y] = pt(t), [x1, y1] = pt(t - .02), dx = x - x1, dy = y - y1, l = Math.hypot(dx, dy) || 1; let nx = -dy / l, ny = dx / l; if (ny > 0) { nx = -nx; ny = -ny; } const w = L * .21 * Math.pow(Math.sin(Math.PI * t), .8), up = L * .05 * Math.sin(Math.PI * t), f = i % 2 ? 1 : .3; A.push([x + nx * up, y + ny * up]); B.push([x - nx * w * f, y - ny * w * f + w * .3 * f]); }
      return {d: poly([[tx, ty], ...A, [ex, ey], ...B.reverse()]), hi: pl([[tx, ty], ...A, [ex, ey]])}; };
    const back = [-2.85, -2.3, -1.8, -1.3, -.8, -.25].map(a => frond(a + r(-.08, .08), h * r(.46, .54))), front = [-2.65, -2.02, -1.5, -.98, -.45].map(a => frond(a + r(-.08, .08), h * r(.54, .62)));
    return P(poly(Lp.concat(Rp.slice().reverse())), dk ? "#3A2E44" : "#A2713C") + P(poly(Lp.concat(Mp.slice().reverse())), dk ? "#5E4C5C" : "#CB9A5A") + Sk(rings, dk ? "#241C30" : "#7E5226", .8, op(.6))
      + AN("s-swayb", P(back.map(f => f.d).join(""), c.leaf.s) + P(circ(tx - 3, ty + 4, 3.2) + circ(tx + 3, ty + 5, 3) + circ(tx, ty + 7.4, 2.8), dk ? "#3E2C2C" : "#8C5A26") + P(front.map(f => f.d).join(""), c.leaf.f) + Sk(front.map(f => f.hi).join(""), c.leaf.h, 1.3, op(.85)), `--a:2.4deg;animation-duration:${n1(r(4.6, 6.4))}s;transform-origin:50% 40%`); };
  sym("pa0", palmArt(80, 9, 12)); sym("pa1", palmArt(72, -11, 47)); sym("pa2", palmArt(92, 4, 83));
  const palm = (X, y, D, i = 0, s = 1) => { const q = p(X, y, D), k = V.s(D) * s; return P(ell(q[0] + 6 * k, q[1], 12 * k, 2.6 * k), c.shade, op(c.sh)) + use(id + "pa" + i, q[0], q[1], k); };
  const plant = (nm, X, y, D, s = 1) => { const q = p(X, y, D); return use(id + nm, q[0], q[1], V.s(D) * s); };
  // a ceiba, the sacred tree: a tall pale trunk with buttress roots and a wide flat crown in tiers
  sym("ce", P("M-15 0C-8 -4 -5.4 -12 -4.6 -26L-3.6 -78H3.4L4.6 -26C5.4 -12 8 -4 16 0L8 1L3 -5L-1 1.4L-5 -5Z", dk ? "#6A6A8E" : "#D8C49C") + P("M1 -78H3.4L4.6 -26C5.4 -12 8 -4 16 0L8 1C3 -8 1.4 -20 1 -78Z", dk ? "#42436A" : "#A98F64") + Sk("M0 -66L-22 -84M0 -72L20 -90M-2 -76L-8 -96", dk ? "#54557C" : "#C2AB80", 3)
    + P(leafy(2, -92, 46, 15, 19, rng(71), .3), c.leaf.s) + P(leafy(-24, -86, 24, 9, 12, rng(72), .3) + leafy(27, -94, 22, 9, 12, rng(73), .3), c.leaf.f) + P(leafy(-4, -102, 28, 10, 13, rng(74), .2), c.leaf.f) + P(leafy(-29, -90, 14, 4.4, 9, rng(75)) + leafy(-12, -106, 15, 5, 9, rng(76)) + leafy(23, -98, 11, 4, 8, rng(77)), c.leaf.l) + P(leafy(-16, -108.6, 8, 2.4, 7, rng(78)), c.leaf.h));

  // ---------- the city's buildings ----------
  // drawn on the building's front, in its own units: x from its middle, y up from its foot (negative)
  const onF = (X, y, D, inner) => G(inner, Tf(X, y, D));
  // a doorway: leaning jambs (or the T shape of Palenque), a gold lintel, the far jamb in the light; dark by day, lamplit by night
  const door = (x, w, h, g, T = 0) => { const a = w / 2, b = a * .8, f = T ? `M${PT(x - a * .62, 0)}V${n1(-h * .55)}H${n1(x - a)}V${n1(-h)}H${n1(x + a)}V${n1(-h * .55)}H${n1(x + a * .62)}V0Z` : `M${PT(x - a, 0)}L${PT(x - b, -h)}H${n1(x + b)}L${PT(x + a, 0)}Z`, e = Math.max(1, w * .1);
    const fr = T ? "" : P(`M${PT(x - a - e * 1.5, 0)}L${PT(x - b - e * 1.5, -h - e * 1.6)}H${n1(x + b + e * 1.5)}L${PT(x + a + e * 1.5, 0)}Z`, g.f) + P(`M${PT(x - b - e * 2.4, -h)}h${n1(2 * b + e * 4.8)}v${n1(-e * 1.8)}h${n1(-2 * b - e * 4.8)}Z`, g.l);
    return fr + P(f, dk ? c.door : c.door) + (dk ? P(`M${PT(x - a * .5, 0)}L${PT(x - b * .5, -h * .7)}Q${PT(x, -h * .95)} ${PT(x + b * .5, -h * .7)}L${PT(x + a * .5, 0)}Z`, "#FFE9A6", op(.8)) : T ? "" : P(`M${PT(x + a, 0)}L${PT(x + b, -h)}h${n1(-e)}L${PT(x + a - e * 1.2, 0)}Z`, g.l, op(.55))); };
  const lit = (X, y, D, w, h) => { const q = p(X, y, D), k = V.s(D); const o = [q[0], q[1], w * k, h * k, LT.occ.length]; LT.doors.push(o); return mark(o); };
  // a carved band: a strip of darker ground with its pattern standing out of it, lit above and shaded below
  const band = (x0, x1, y, h, kind, m, g = c.gold, bg = null) => P(rect(x0, y, x1 - x0, h), bg || m.s, op(bg ? 1 : .75)) + relief(MOTIF[kind](x0 + 1.4, x1 - 1.4, y + h * .16, h * .68), n1(h * .15), g.d, .55, g.l, .5, .7);
  // a roof comb: a tall pierced crest along the roof, stepped at both ends, gold along its edges
  const comb = (w, h, g, m, n = 5) => { const a = w / 2, st = 3, k = h / st, dx = w * .07; let L = `M${-a} 0`, R2 = ""; for (let i = 0; i < st; i++) { L += `V${n1(-k * (i + 1))}h${n1(dx)}`; } L += `H${n1(a - dx * st)}`; for (let i = st - 1; i >= 0; i--) { R2 += `h${n1(dx)}V${n1(-k * i)}`; } let ho = ""; const iw = (w - dx * st * 2) / n; for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) ho += rect(-a + dx * st + i * iw + iw * .24, -h * .84 + r * h * .4, iw * .52, h * .26);
    return P(L + R2 + "Z", g.f) + P(`M${-a} 0V${n1(-k)}h${n1(dx)}V${n1(-2 * k)}h${n1(dx)}V${n1(-h)}h${n1(dx)}V0Z`, g.l, op(.7)) + P(ho, dk ? mix(c.gold.d, "#FFB84A", .25) : g.d, op(.8)) + P(`M${n1(-a + dx * 2)} ${n1(-h)}H${n1(a - dx * 2)}V${n1(-h + 2)}H${n1(-a + dx * 2)}Z`, g.t) + P(ho.replace(/v[\d.]+h/g, "v1h"), g.d, op(.5)); };
  const wash = (x0, x1, h) => dk ? `<rect x="${n1(x0)}" y="${n1(-h)}" width="${n1(x1 - x0)}" height="${n1(h)}" fill="${U("warm")}"/>` : "";
  const courses = (x0, x1, h, st, m, r) => { let d = ""; for (let y = st, i = 0; y < h - 1; y += st, i++) for (let x = x0 + (i % 2 ? 6 : 12); x < x1 - 3; x += r(12, 26)) if (r(0, 1) < .5) d += `M${PT(x, -y)}h${n1(r(3, 8))}`; return Sk(d, m.s, .8, op(.8)); };

  // a palace: long, flat-roofed, on its own platform with a short stair; doorways, a carved band all along the top, a roof comb
  const palace = (X, y, D, w, h, q = {}) => { const m = far(c.stone, D), g = far(c.gold, D), a = w / 2, ph = q.ph || 9, dp = q.dp || 60, r = rng(X + D + 900), nd = q.doors || 3, fh = h * .34, out = [];
    out.push(cast(X - a - 8, X + a + 8, y, D - 8, D + dp, h + ph), blk(X - a - 8, X + a + 8, y, y + ph, D - 9, D + dp + 5, m, 1.5), onF(X, y, D - 9, Sk(`M${-a - 6} -3.4H${a + 6}`, m.s, .9)));
    out.push(flight(X + (q.sx || 0), y, y + ph, D - 22, w * .24, 4, m, 3.2, 3));
    out.push(blk(X - a, X + a, y + ph, y + ph + h, D, D + dp, m, 1));
    let lk = "", f = courses(-a + 2, a - 2, h - fh - 3, 6, m, r) + P(rect(-a, -3, w, 3), m.t, op(.7)); const gap = w / nd; for (let i = 0; i < nd; i++) { const dx = -a + gap * (i + .5), dw = q.dw || 11; f += door(dx, dw, h - fh - 6, g, q.T && i % 2); if (i === (nd >> 1)) lk = lit(X + dx, y + ph, D, dw, h * .6); }
    f += P(rect(-a - 1.5, -h + fh, w + 3, 2.4), m.t) + P(rect(-a, -h + fh + 2.4, w, 1.8), m.s, op(.7)) + band(-a + .6, a - .6, -h + 2.4, fh - 4, q.band || "fret", m, g, q.bg ? hz(q.bg, D) : null) + wash(-a, a, h * .8);
    out.push(onF(X, y + ph, D, f), lk, blk(X - a - 3, X + a + 3, y + ph + h, y + ph + h + 4, D - 3, D + dp + 3, g));
    if (q.comb) { const cw = w * q.comb; out.push(blk(X - cw / 2, X - cw / 2 + 1, y + ph + h + 4, y + ph + h + 6, D + dp * .5, D + dp * .6, g), onF(X, y + ph + h + 4, D + dp * .45, comb(cw, q.ch || h * .62, g, m, q.cn || 6))); }
    if (q.garden) for (let i = 0; i < 4; i++) out.push(plant(i % 2 ? "bf" : "bu", X - a * .75 + i * a * .5, y + ph + h + 4, D + 14, .8));
    return out.join(""); };
  // a small stepped temple: tiers with leaning walls, a stair up the front, a shrine and its gold comb
  const temple = (X, y, D, w, tiers, th, q = {}) => { const m = far(c.stone, D), g = far(c.gold, D), out = [cast(X - w / 2, X + w / 2, y, D, D + w * .8, tiers * th * 1.2)], sb = q.sb || w * .1, dd = q.dp || w * .75; let y1 = y;
    for (let i = 0; i < tiers; i++) { const a = w / 2 - i * sb, d0 = D + i * sb, d1 = D + dd - i * sb * .6; out.push(blk(X - a, X + a, y1, y1 + th, d0, d1, m, 2), onF(X, y1, d0, P(rect(-a + 2, -th * .62, 2 * a - 4, th * .3), m.s, op(.5)) + (i % 2 === 0 ? Sk(MOTIF.fret2(-a + 6, a - 6, -th * .6, th * .26), g.l, 1.1) : P([...Array(9)].map((_, k) => circ(-a + 8 + k * (2 * a - 16) / 8, -th * .47, 1.3)).join(""), g.l)) + wash(-a, a, th * .8)), blk(X - a - .6, X + a + .6, y1 + th, y1 + th + 2.4, d0 + 1, d1, i === tiers - 1 ? g : {...m, f: m.l})); y1 += th + 2.4; }
    const sw = w * .2, ns = tiers * 4; out.push(flight(X, y, y1, D - 10, sw, ns, m, (tiers * sb + 8) / ns, 3.4));
    const s = w * .5 - tiers * sb * .8, sh = q.sh || th * 1.7, ds = D + tiers * sb + 4; out.push(blk(X - s, X + s, y1, y1 + sh, ds, ds + s * 1.2, m, 1.5));
    out.push(onF(X, y1, ds, door(0, sw * .72, sh * .62, g, q.T) + band(-s + 1.4, s - 1.4, -sh + 1.4, sh * .22, "step", m, g) + wash(-s, s, sh)), lit(X, y1, ds, 10, sh * .62), blk(X - s - 3, X + s + 3, y1 + sh, y1 + sh + 3.4, ds - 3, ds + s * 1.2 + 2, g), onF(X, y1 + sh + 3.4, ds + s * .5, comb(s * 1.7, q.ch || sh * 1.05, g, m, 4)));
    return out.join(""); };
  // a square tower of stacked storeys, each a little smaller, with openings on every side (as at Palenque)
  const tower = (X, y, D, w, fl, h) => { const m = far(c.stone, D), g = far(c.gold, D), out = [cast(X - w / 2 - 6, X + w / 2 + 6, y, D - 6, D + w, fl * h * .8), blk(X - w / 2 - 7, X + w / 2 + 7, y, y + 8, D - 7, D + w + 6, m, 1)]; let y1 = y + 8; for (let i = 0; i < fl; i++) { const a = w / 2 - i * 2.2, dd = D + i * 2.2, ow = a * .46; out.push(blk(X - a, X + a, y1, y1 + h, dd, dd + 2 * a, m, .8), onF(X, y1, dd, (i ? P(rect(-a * .62 - ow / 2, -h * .72, ow, h * .5) + rect(a * .62 - ow / 2, -h * .72, ow, h * .5) + rect(-ow / 2, -h * .72, ow, h * .5), dk ? c.win : m.d, op(dk ? .9 : .85)) + P(rect(-a * .62 - ow / 2, -h * .22, ow, 1) + rect(a * .62 - ow / 2, -h * .22, ow, 1) + rect(-ow / 2, -h * .22, ow, 1), m.t) : door(0, a * .62, h * .7, g)) + P(rect(-a, -h * .92, 2 * a, h * .1), m.s, op(.5)) + wash(-a, a, i ? h * .4 : h)), blk(X - a - 2.4, X + a + 2.4, y1 + h, y1 + h + 2.6, dd - 2.4, dd + 2 * a + 2, i === fl - 1 ? g : {...m, f: m.l})); y1 += h + 2.6; }
    out.push(lit(X, y + 8, D, 8, h)); const a = w / 2 - fl * 2.2, dd = D + fl * 2.2; out.push(blk(X - a, X + a, y1, y1 + 9, dd, dd + 2 * a, g, a * .42), blk(X - a * .5, X + a * .5, y1 + 9, y1 + 13, dd + a * .5, dd + a * 1.5, g, 1.4)); return out.join(""); };
  // the observatory: a round tower with a stepped dome on two square terraces (the Caracol at Chichen Itza)
  const observatory = (X, y, D, R2) => { const m = far(c.stone, D), g = far(c.gold, D), out = [cast(X - R2 * 1.7, X + R2 * 1.7, y, D, D + R2 * 2.6, 60)]; out.push(blk(X - R2 * 1.75, X + R2 * 1.75, y, y + 11, D, D + R2 * 3.2, m, 1.5), onF(X, y, D, P(rect(-R2 * 1.75, -8, R2 * 3.5, 2.4), m.s, op(.6)) + wash(-R2 * 1.75, R2 * 1.75, 10)), flight(X, y, y + 11, D - 12, R2 * .7, 5, m, 3, 3), blk(X - R2 * 1.3, X + R2 * 1.3, y + 11, y + 20, D + 9, D + R2 * 2.8, m, 1.2));
    const d0 = D + R2 * 1.5, tb = y + 20, e = q => { const v = p(X, q, d0); return [v[0], v[1], (V.E - q) / V.E * .3 * (V.k / V.z(d0))]; }, ks = V.s(d0);
    def(lin(id + "cyl" + Math.round(D), [[0, m.l], [.35, m.f], [.72, m.s], [1, mix(m.s, m.d, .35)]], 1, 0) + lin(id + "cyg" + Math.round(D), [[0, g.t], [.3, g.l], [.62, g.f], [1, g.s]], 1, 0));
    const cy = U("cyl" + Math.round(D)), gy = U("cyg" + Math.round(D)), drum = (y0, y1, r0, r1, fill) => { const a = e(y0), b = e(y1), ra = r0 * ks, rb = r1 * ks, va = Math.max(0, a[2] * r0 * .9), vb = Math.max(0, b[2] * r1 * .9); return (y1 < V.E ? P(ell(b[0], b[1], rb, vb), fill === gy ? g.t : m.t) : "") + P(`M${PT(a[0] - ra, a[1])}L${PT(b[0] - rb, b[1])}A${n1(rb)} ${n1(vb)} 0 0 0 ${PT(b[0] + rb, b[1])}L${PT(a[0] + ra, a[1])}A${n1(ra)} ${n1(va)} 0 0 1 ${PT(a[0] - ra, a[1])}Z`, fill); };
    const T2 = [[0, 24, R2, R2 * .97, cy], [24, 28, R2 * 1.08, R2 * 1.08, gy], [28, 44, R2 * .88, R2 * .85, cy], [44, 47, R2 * .95, R2 * .95, gy], [47, 53, R2 * .8, R2 * .66, cy], [53, 58, R2 * .6, R2 * .44, cy], [58, 63, R2 * .42, R2 * .16, gy]];
    T2.forEach(([a, b, r0, r1, f], i) => { out.push(drum(tb + a, tb + b, r0, r1, f)); if (i === 0) { const q = onF(X, tb, d0 - R2 * .9, door(-R2 * .1, 9, 17, g)); out.push(q, lit(X, tb, d0 - R2, 9, 17)); } if (i === 2) out.push(onF(X, tb + 30, d0 - R2 * .8, P(rect(-R2 * .62, -11, 4, 8) + rect(-R2 * .16, -11, 5, 8) + rect(R2 * .36, -11, 4, 8), dk ? c.win : m.d))); });
    return out.join(""); };
  // a colonnade: a flat roof on a row of round columns, deep shade behind them, stepped battlements of cut stone along the roof
  const colonnade = (X, y, D, w, h, n) => { const m = far(c.stone, D), g = far(c.gold, D), a = w / 2, out = [cast(X - a - 6, X + a + 6, y, D - 6, D + 50, h), blk(X - a - 6, X + a + 6, y, y + 6, D - 7, D + 56, m, 1), flight(X, y, y + 6, D - 16, w * .3, 3, m, 3, 3), blk(X - a, X + a, y + 6, y + 6 + h, D, D + 50, m)]; const step = w / n, hh = h * .74; let cs = "", cl = "", cd = "";
    out.push(onF(X, y + 6, D, P(rect(-a, -hh, w, hh), dk ? "#3B2430" : m.d) + (dk ? `<rect x="${-a}" y="${n1(-hh)}" width="${w}" height="${n1(hh)}" fill="#FFB64C" opacity=".62"/>` : P(rect(-a, -hh * .34, w, hh * .34), m.s, op(.5)))));
    for (let i = 0; i <= n; i++) { const x = -a + i * step, r = 3.2; const cx = Math.max(-a + r, Math.min(a - r, x)); cs += rect(cx - r, -hh, 2 * r, hh); cl += rect(cx - r, -hh, 2.2, hh); cd += rect(cx + 1.2, -hh, 2, hh) + rect(cx - r - .8, -hh, 2 * r + 1.6, 2) + rect(cx - r - .8, -2.4, 2 * r + 1.6, 2.4); }
    out.push(lit(X, y + 6, D, w * .7, hh), onF(X, y + 6, D, P(cs, m.f) + P(cl, m.l) + P(cd, m.s) + P(rect(-a, -h, w, h - hh), m.f) + band(-a + 1, a - 1, -h + 1, h - hh - 2.4, "disc", m, g) + P(rect(-a, -hh - 1.2, w, 1.2), m.d, op(.4))), blk(X - a - 2.4, X + a + 2.4, y + 6 + h, y + 6 + h + 3.4, D - 2.4, D + 52, g));
    let mer = ""; for (let i = 0; i < n + 1; i++) { const x = -a + 4 + i * (w - 8) / n; mer += `M${n1(x - 4)} 0V-3.4H${n1(x - 2.4)}V-6.4H${n1(x + 2.4)}V-3.4H${n1(x + 4)}V0Z`; } out.push(onF(X, y + h + 9.4, D, P(mer, m.f) + P(mer.replace(/M([-\d.]+) 0V-3\.4H([-\d.]+)V-6\.4H[-\d.]+V-3\.4H[-\d.]+V0Z/g, (_, u, v) => `M${u} 0V-3.4H${v}V-6.4h1.5V0Z`), m.t))); return out.join(""); };
  // the people's houses: white plaster walls on a stone footing under a steep palm thatch with a gold ridge
  const house = (X, y, D, w, h, q = {}) => { const m = far(c.stone, D), g = far(c.gold, D), t = far(c.thatch, D), a = w / 2, dp = q.dp || w * .7, rh = q.rh || h * 1.15, ov = w * .09, r = rng(X * 3 + D + 500), out = [cast(X - a, X + a, y, D, D + dp, h + rh * .6), blk(X - a - 3, X + a + 3, y, y + 4, D - 4, D + dp + 2, m), blk(X - a, X + a, y + 4, y + 4 + h, D, D + dp, {...m, f: mix(m.f, m.t, .5)})];
    out.push(blk(X + (q.dx || 0) - w * .15, X + (q.dx || 0) + w * .15, y, y + 2, D - 9, D - 4, m), onF(X, y + 4, D, P(rect(-a, -4, w, 4), m.s, op(.5)) + door(q.dx || 0, w * .2, h * .74, g) + (q.win === 0 ? "" : P(rect(a * .52, -h * .66, w * .1, h * .28) + rect(-a * .52 - w * .1, -h * .66, w * .1, h * .28), dk ? c.win : m.d, op(.85))) + P(rect(-a, -h, w, 2.4), m.s, op(.8)) + wash(-a, a, h)), lit(X + (q.dx || 0), y + 4, D, w * .2, h * .74));
    // the thatch: front slope and the end slope we can see, combed straw lines, a fringe along the eave
    const e = y + 3 + h, x0 = X - a - ov, x1 = X + a + ov, d0 = D - ov * 1.4, d1 = D + dp + ov, dm = (d0 + d1) / 2, ri = a * .52, A = p(x0, e, d0), B = p(x1, e, d0), Cc = p(X + ri, e + rh, dm), Dd = p(X - ri, e + rh, dm), Bb = p(x1, e, d1), Ab = p(x0, e, d1);
    LT.occ.push([lerp(A[0], Dd[0], .5), lerp(B[0], Cc[0], .5), Dd[1], A[1]]);
    if (Bb[0] > Cc[0] && X < 0) out.push(P(poly([B, Cc, Bb]), t.s)); if (Ab[0] < Dd[0] && X > 0) out.push(P(poly([A, Dd, Ab]), t.l));
    let st = "", fr = "", fl = pl([A, Dd, Cc, B]); const n = Math.max(5, Math.round(w / 5)); for (let i = 1; i < n; i++) { const u = i / n; st += seg(lerp(Dd[0], Cc[0], u), lerp(Dd[1], Cc[1], u) + 1, lerp(A[0], B[0], u + r(-.02, .02)), lerp(A[1], B[1], u) - r(1, 4) * V.s(D)); } for (let i = 0; i < n; i++) { const u = (i + .5) / n, u1 = (i + 1) / n; fr += `L${PT(lerp(A[0], B[0], 1 - u), A[1] + 2.4 * V.s(D))}L${PT(lerp(A[0], B[0], 1 - u1), A[1])}`; }
    out.push(P(fl + fr + "Z", t.f), P(poly([A, Dd, [lerp(Dd[0], Cc[0], .22), Dd[1]], [lerp(A[0], B[0], .2), A[1]]]), t.l, op(.8)), Sk(st, t.s, n1(Math.max(.5, .9 * V.s(D))), op(.7)));
    const k = V.s(dm); out.push(P(`M${PT(Dd[0] - 3 * k, Dd[1] + 1)}L${PT(Dd[0] - 2 * k, Dd[1] - 3.4 * k)}L${PT(Cc[0] + 2 * k, Cc[1] - 3.4 * k)}L${PT(Cc[0] + 3 * k, Cc[1] + 1)}Z`, g.f), P(rect(Dd[0] - 2 * k, Dd[1] - 3.6 * k, Cc[0] - Dd[0] + 4 * k, 1.4 * k), g.t)); return out.join(""); };
  // market shades: woven cloth stretched on poles, over baskets and jars
  const market = (X, y, D, list) => { const k = far(c.wood, D); return list.map(([dx, w, h, col, st, v]) => { const x = X + dx, a = w / 2, dp = 34, A = p(x - a, y + h, D), B = p(x + a, y + h, D), E = p(x + a - 2, y + h + 9, D + dp), F = p(x - a + 2, y + h + 9, D + dp), q = hz(col, D); let s = cast(x - a, x + a, y, D, D + dp, 10, .8); s += [[x - a + 2, D + dp - 3], [x + a - 2, D + dp - 3]].map(([u, d]) => Sk(seg(...p(u, y, d), ...p(u, y + h + 7, d)), k.s, n1(2 * V.s(d)))).join("");
      // what's for sale
      s += onF(x, y, D + 14, (v === 0 ? P(ell(-a * .5, -4, 6, 4.6) + ell(0, -4, 5, 5) + ell(a * .5, -3.6, 5.6, 4), "#B97F42") + P(ell(-a * .5, -7, 5, 1.8), c.coral) + P(ell(0, -8, 4.2, 1.6), "#F0C04A") + P(ell(a * .5, -6.8, 4.6, 1.6), c.leaf.l) : v === 1 ? P(`M${-a * .5 - 4} 0C${-a * .5 - 8} -5 ${-a * .5 - 5} -9 ${-a * .5 - 2} -11H${-a * .5 + 2}C${-a * .5 + 5} -9 ${-a * .5 + 8} -5 ${-a * .5 + 4} 0Z`, "#C4683C") + P("M-3 0C-7 -4 -5 -8 -2 -9.4H3C6 -8 8 -4 4 0Z", c.teal) + P(`M${a * .5 - 5} 0V-6H${a * .5 + 6}V0Z`, "#A8743C") + P(ell(a * .5, -6.4, 5.4, 2), "#7A4A22") : P(rect(-a * .6, -5, a * 1.2, 5), "#9A6838") + P(rect(-a * .6, -7, a * .4, 2.4), c.coral) + P(rect(-a * .14, -7.6, a * .34, 3), c.cream) + P(rect(a * .24, -7, a * .36, 2.4), c.teal)));
      s += [[x - a + 1, D + 1], [x + a - 1, D + 1]].map(([u, d]) => Sk(seg(...p(u, y, d), ...p(u, y + h, d)), k.f, n1(2.2 * V.s(d)))).join("");
      const mid = [(A[0] + B[0]) / 2, A[1] + 3 * V.s(D)]; s += P(`M${PT(...A)}Q${PT(...mid)} ${PT(...B)}L${PT(...E)}L${PT(...F)}Z`, q); let bs = ""; for (let i = 1; i < 6; i += 2) { const u = i / 6, u2 = (i + 1) / 6, dy = u => 3 * V.s(D) * 2 * u * (1 - u); bs += poly([[lerp(A[0], B[0], u), A[1] + dy(u)], [lerp(A[0], B[0], u2), A[1] + dy(u2)], [lerp(F[0], E[0], u2), E[1]], [lerp(F[0], E[0], u), E[1]]]); } s += P(bs, st, op(dk ? .55 : .9));
      let fr = `M${PT(...A)}Q${PT(...mid)} ${PT(...B)}`; const n = 7, hh = 4.6 * V.s(D); fr += `v${n1(hh * .7)}`; for (let i = 0; i < n; i++) { const u = 1 - (i + 1) / n, dy = 3 * V.s(D) * 2 * u * (1 - u); fr += `Q${PT(lerp(A[0], B[0], u + .5 / n), A[1] + dy + hh * 1.7)} ${PT(lerp(A[0], B[0], u), A[1] + dy + hh * .7)}`; } return s + P(fr + "Z", mix(q, "#000000", .16)); }).join(""); };
  // ---------- the great pyramid ----------
  // Seven leaning tiers of gold-faced stone, each with a cornice that throws a shadow, a sunk band of carving of its own, worn corners
  // and plants in its joints; a broad stair down the front between gold balustrades, jaguar heads at its foot, and the temple of the
  // sun on top. cx: the middle of its base; ox: how much of its right side we see
  const pyramid = (cx, q = {}) => { const vs = q.vs || 1, ox = q.ox || 0, k = V.k * (q.k || 1), Fp = 5200, old = cam, r = rng(61), mp = c.pyr, H0 = [47, 45, 43, 41, 39, 37, 35].map(h => h * vs), A0 = 235, SB = 27;
    cam = {s: D => k / (1 + D / Fp), p: (x, y, D) => { const s = k / (1 + D / Fp); return [cx + x * s + D * ox * k, V.hz + (V.E - y * (q.k || 1)) * V.k / (1 + D / Fp)]; }};
    let s = "", glow = []; const Hs = H0.reduce((a, b) => a + b, 0), Dt = SB * 7, sw = 43, bw = 12, Db = -64;
    def(lin(id + "pf", dk ? [[0, mix(mp.f, mp.l, .3)], [.5, mp.f], [1, mix(mp.f, mp.s, .55)]] : [[0, mix(mp.f, mp.l, .45)], [.55, mp.f], [1, mix(mp.f, mp.s, .34)]]) + lin(id + "ps", [[0, mix(mp.s, mp.f, .22)], [1, mix(mp.s, mp.d, .28)]]));
    // its shadow on the plaza and the ground beside it
    if (ox) s += P(poly([cam.p(A0, 0, 0), cam.p(A0 + 150, 0, 60), cam.p(A0 + 170, 0, 420), cam.p(A0, 0, 470)]), c.shade, op(c.sh));
    let y = 0; const lv = []; const kinds = ["fret", "disc", "serpent", "lattice", "fret2", "disc", "step"];
    H0.forEach((h, i) => { const a = A0 - i * SB, D = i * SB, bk = 470 - i * SB, b = 4; lv.push([y, D, a, h]); LT.occ.push([cam.p(-a, 0, D)[0], cam.p(a, 0, D)[0] + (ox ? 14 : 0), cam.p(0, y + h, D)[1], cam.p(0, y, D)[1]]);
      // the shaded right side, with the same bands running on round the corner
      if (ox) { const e = (yy, D1) => cam.p(a - b * yy / h, y + yy, D1); s += P(poly([e(0, D), e(h, D + b), e(h, bk - b), e(0, bk)]), U("ps")) + P(poly([e(h * .3, D + 8), e(h * .72, D + 8), e(h * .72, bk - 14), e(h * .3, bk - 10)]), mp.d, op(.4)); let v = ""; for (let j = 1; j < 9; j++) { const d = lerp(D + 8, bk - 12, j / 9); v += seg(...e(h * .3, d), ...e(h * .72, d)); } s += Sk(v, mp.s, 1.6 * k) + P(poly([e(0, D), e(4, D), e(4, bk), e(0, bk)]), mp.d, op(.35)); }
      const g0 = -h * .76, gh = h * .44, L0 = -a + 9, L1 = -sw - bw - (i ? 7 : 22), R0 = sw + bw + (i ? 7 : 22) + (ox ? 6 : 0), R1 = a - 9, MO = MOTIF[kinds[i]], md = [[L0, L1], [R0, R1]].filter(z => z[1] - z[0] > 12).map(([x0, x1]) => { // long bands are broken by a plain pier
          const w = x1 - x0; if (w < 70) return MO(x0 + 3, x1 - 3, g0 + gh * .17, gh * .66); const m2 = (x0 + x1) / 2; return MO(x0 + 3, m2 - 6, g0 + gh * .17, gh * .66) + MO(m2 + 6, x1 - 3, g0 + gh * .17, gh * .66); }).join("");
      let f = P(`M${-a} 0L${-a + b} ${n1(-h)}H${a - b}L${a} 0Z`, U("pf")), sunk = rect(L0, g0, L1 - L0, gh) + rect(R0, g0, R1 - R0, gh), pier = "", ch = "";
      [[L0, L1], [R0, R1]].forEach(([x0, x1]) => { if (x1 - x0 >= 70) pier += rect((x0 + x1) / 2 - 4, g0, 8, gh); });
      f += P(sunk, mp.s, op(dk ? .7 : .62)) + P(rect(L0, g0, L1 - L0, 1.8) + rect(L0, g0, 1.6, gh) + rect(R0, g0, R1 - R0, 1.8) + rect(R0, g0, 1.6, gh), mp.d, op(.55)) + P(rect(L0, g0 + gh - 1.2, L1 - L0, 1.4) + rect(R0, g0 + gh - 1.2, R1 - R0, 1.4), mp.t, op(.8));
      f += relief(md, 2, mp.d, .6, kinds[i] === "disc" && i === 5 ? (dk ? "#5FC4B0" : "#BFEFD8") : mp.t, .8, 1) + P(pier, U("pf"));
      // the courses of the plain stone, the foot, the lit left corner
      for (let x = -a + r(8, 26); x < a - 8; x += r(20, 46)) { if (Math.abs(x) < sw + bw + 10) continue; ch += `M${PT(x, -h * .08 - 1)}V${n1(-h * .26)}`; if (r(0, 1) < .5) ch += `M${PT(x + 9, -h * .76)}V${n1(-h * .85)}`; }
      f += Sk(ch, mp.s, 1, op(.75)) + P(`M${-a} 0L${n1(-a + b * .1)} -4.4H${n1(a - b * .1)}L${a} 0Z`, mp.s, op(.8)) + P(`M${-a} 0L${-a + b} ${n1(-h)}h3L${-a + 3.4} 0Z`, mp.t, op(dk ? .5 : .7)) + P(`M${a} 0L${a - b} ${n1(-h)}h-7L${a - 9} 0Z`, mp.s, op(.45));
      // the cornice's shadow
      f += P(rect(-a + b - .5, -h + 5, 2 * (a - b) + 1, 5.4), mp.d, op(dk ? .5 : .36));
      if (dk) f += `<rect x="${-a}" y="${n1(-h * .9)}" width="${2 * a}" height="${n1(h * .9)}" fill="${U("warm")}" ${op(i < 2 ? .9 : .5)}/>`;
      s += onF(0, y, D, f);
      // the cornice: a gold slab that stands out a little, chipped here and there
      s += blk(-a - 1, a + 1, y + h - 5.4, y + h, D - 1, bk, {t: mp.t, f: mix(c.gold.l, c.gold.t, .25), s: c.gold.s, l: c.gold.t});
      let cp = ""; for (let j = 0; j < 3; j++) { const x = (j % 2 ? 1 : -1) * r(sw + 26, a - 6), w = r(4, 11); if (a < 90 && j) continue; cp += `M${PT(x - w / 2, -h - .4)}l${n1(w * .2)} 2.6l${n1(w * .3)} .8l${n1(w * .3)} -1.4l${n1(w * .2)} -2Z`; } s += onF(0, y, D, P(cp, mp.s, op(.9)));
      y += h; });
    // its worn corners: a stone or two gone from the left-hand edges
    [[1, -1], [3, 1], [4, -1]].forEach(([i, sd]) => { const [yy, D, a, h] = lv[i]; s += onF(0, yy, D, P(sd < 0 ? `M${-a - 1} ${n1(-h - .3)}h9l-2 2.6l-3.4 .6l-1 2.4h-2.6Z` : `M${a + 1} ${n1(-h - .3)}h-10l2 2.8l4 .4l1.4 2.4h2.6Z`, mp.s)); });
    s += mark({k: "lips"});
    // plants that have taken hold in the joints
    [[0, -196, 1], [0, 150, 0], [1, -150, 1], [1, 190, 1], [2, 118, 1], [2, -172, 0], [3, -120, 1], [4, 84, 1], [5, -90, 1], [5, 74, 0]].forEach(([i, x, t], j) => { const [yy, D, , h] = lv[i], qv = cam.p(x, yy + h, D), z = cam.s(D) * (.55 + (j % 3) * .14); s += use(id + (t ? "tu" : "bu"), qv[0], qv[1] + .6, z); if (j % 3 === 0) s += use(id + "vn", qv[0], qv[1], cam.s(D)); });
    // the stair's own flank, and the shadow it throws on each tier
    const xr = sw + bw, dS = yy => Db + (Dt + 6 - Db) * yy / Hs; { let shd = ""; lv.forEach(([yy, D, a, h]) => { const gap = Math.max(5, (D - dS(yy)) * .5), g2 = Math.max(3, (D - dS(yy + h)) * .5); shd += poly([cam.p(xr, yy, D - 1), cam.p(Math.min(a, xr + gap), yy, D - 1), cam.p(Math.min(a, xr + g2), yy + h, D - 1), cam.p(xr, yy + h, D - 1)]); }); s += P(shd, dk ? "#120A1C" : mp.d, op(dk ? .45 : .42)); }
    if (ox) { const pr = []; for (let i = 6; i >= 0; i--) pr.push(cam.p(xr, lv[i][0] + lv[i][3], lv[i][1]), cam.p(xr, lv[i][0], lv[i][1])); s += P(poly([cam.p(xr, 0, Db), cam.p(xr, Hs, Dt + 6), ...pr]), mp.d); }
    // the steps: a lit tread and a shaded riser each, hollowed a little and paler down the middle where they were climbed
    { const n = 44, a = cam.p(-sw, 0, Db), b = cam.p(sw, 0, Db), e = cam.p(sw, Hs, Dt + 6), f = cam.p(-sw, Hs, Dt + 6); def(lin(id + "st", dk ? [[0, "#8C6034"], [.6, "#94652F"], [1, "#B9803A"]] : [[0, "#E2A63E"], [1, "#D2922F"]])); s += P(poly([a, b, e, f]), U("st")); let tr = "", mid = ""; for (let i = 1; i <= n; i++) { const yy = Hs * i / n, D = dS(yy), u = cam.p(-sw, yy, D), v = cam.p(sw, yy, D), w = Hs / n * k * .5; tr += `M${PT(u[0], u[1])}H${n1(v[0])}v${n1(w)}H${n1(u[0])}Z`; const x0 = lerp(u[0], v[0], .3), x1 = lerp(u[0], v[0], .7); mid += `M${PT(x0, u[1])}H${n1(x1)}l${n1(-3 * k)} ${n1(w)}H${n1(x0 + 3 * k)}Z`; }
      s += P(tr, dk ? "#D9A455" : "#FFE389") + P(mid, dk ? "#F0C274" : "#FFF3BE", op(.42)) + P(poly([a, [a[0] + 8 * k, a[1]], [f[0] + 6 * k, f[1]], f]), mp.d, op(.32)); }
    // the balustrades, plated in gold, with a jade stud at each landing
    [-1, 1].forEach(z => { const x0 = z < 0 ? -sw - bw : sw, x1 = x0 + bw, u = 7, A = cam.p(x0, u, Db - 3), B = cam.p(x1, u, Db - 3), Cc = cam.p(x1, Hs + u, Dt + 2), Dd = cam.p(x0, Hs + u, Dt + 2), a = cam.p(x0, 0, Db - 3), b = cam.p(x1, 0, Db - 3), rs = ox > 0 || z < 0; s += rs ? P(poly([B, Cc, cam.p(x1, Hs, Dt + 8), cam.p(x1, 0, Db + 5), b]), mp.d, op(.85)) : P(poly([A, Dd, cam.p(x0, Hs, Dt + 8), cam.p(x0, 0, Db + 5), a]), mp.d, op(.6));
      s += P(poly([A, B, Cc, Dd]), z < 0 ? c.gold.l : mix(c.gold.f, c.gold.l, .35)) + P(poly([a, b, B, A]), c.gold.s) + P(poly([A, [A[0] + 2.4 * k, A[1]], [Dd[0] + 2 * k, Dd[1]], Dd]), c.gold.t); let l = "", je = ""; for (let i = 1; i < 14; i++) { const t = i / 14; l += seg(lerp(A[0], Dd[0], t), lerp(A[1], Dd[1], t), lerp(B[0], Cc[0], t), lerp(B[1], Cc[1], t)); } lv.forEach(([yy, , , h]) => { const t = (yy + h) / Hs; if (t < .99) je += circ(lerp((A[0] + B[0]) / 2, (Cc[0] + Dd[0]) / 2, t), lerp(A[1], Dd[1], t), 2.4 * k); }); s += Sk(l, c.gold.s, 1 * k, op(.75)) + P(je.replace(/a[\d.]+ [\d.]+/g, m => m), c.jade); });
    // the temple of the sun
    const tH = 60 * vs, tw = 62, td = Dt + 14; { const y0 = Hs; s += blk(-tw - 7, tw + 7, y0, y0 + 4, td - 7, td + 100, {t: mp.t, f: c.gold.l, s: c.gold.s, l: c.gold.t}); const mt = c.stone, y1 = y0 + 4; s += blk(-tw, tw, y1, y1 + tH, td, td + 92, dk ? {...mt, f: "#8C6A56", s: "#4A3A4E"} : mt, 2);
      let f = courses(-tw + 3, tw - 3, tH * .6, 7, mt, r) + P(rect(-tw, -4, 2 * tw, 4), c.gold.f) + P(rect(-tw, -4, 2 * tw, 1.3), c.gold.t); const dh = tH * .56;
      f += door(-39, 15, dh * .84, c.gold) + door(39, 15, dh * .84, c.gold) + door(0, 28, dh, c.gold); [-22, 22].forEach(x => { f += P(rect(x - 3.4, -dh - 1, 6.8, dh + 1), c.gold.f) + P(rect(x - 3.4, -dh - 1, 2.2, dh + 1), c.gold.t) + P(rect(x + 1.6, -dh - 1, 1.8, dh + 1), c.gold.s) + P(rect(x - 5, -dh - 3.4, 10, 3), c.gold.l) + P(rect(x - 5, -4, 10, 3), c.gold.l); });
      f += P(rect(-tw - 1.4, -tH * .66, 2 * tw + 2.8, 3), c.gold.l) + P(rect(-tw, -tH * .66 + 3, 2 * tw, 2), mt.d, op(.4)) + band(-tw + 1.4, tw - 1.4, -tH * .955, tH * .27, "fret", mt, c.gold, c.teal) + wash(-tw, tw, tH); s += onF(0, y1, td, f);
      const y2 = y1 + tH; s += blk(-tw - 5, tw + 5, y2, y2 + 6, td - 5, td + 96, {t: c.gold.t, f: c.gold.l, s: c.gold.s, l: c.gold.t}); s += onF(0, y2, td - 5, P(rect(-tw - 5, 0, 2 * tw + 10, 2.4), c.gold.d, op(.4)) + P([-50, -30, -10, 10, 30, 50].map(x => circ(x, -3, 1.5)).join(""), c.gold.d, op(.6)));
      // the roof comb, pierced so the sky shows, and the sun disc before it
      const ch = 46 * vs, y3 = y2 + 6, cd = td + 30; s += onF(0, y3, cd, G(comb(104, ch, dk ? {...c.gold, f: "#B07C34"} : c.gold, mt, 7)));
      const dc = cam.p(0, y3 + ch * .86, cd - 6), ds = cam.s(cd) * (q.disc || 1); s += G(sunDisc(27), `translate(${n1(dc[0])} ${n1(dc[1])}) scale(${n1(ds * 100) / 100})`); lv.disc = dc; lv.dr = 27 * ds;
      // woven banners either side of the doors
      [[-52, c.coral, 0], [52, c.teal, 1]].forEach(([x, col, j]) => { const v = cam.p(x, y1 + tH * .64, td - 3), z = cam.s(td); s += AN("s-sway", P("M-5.4 0H5.4V34L0 39L-5.4 34Z", col) + P("M-5.4 0H-2.4V36.4L-5.4 34Z", "#FFFFFF", op(dk ? .08 : .2)) + P("M-5.4 5H5.4V7H-5.4ZM-5.4 26H5.4V28H-5.4Z", c.gold.l) + Sk("M-3 21L0 12L3 21", c.gold.l, 1.4) + P("M-6.6 -1.6H6.6V.8H-6.6Z", c.gold.f), `--a:2deg;animation-duration:${3.4 + j * .8}s;animation-delay:-${j}s`, `translate(${n1(v[0])} ${n1(v[1])}) scale(${n1(z * 100) / 100})`); });
      if (dk) glow.push([...cam.p(0, y1 + dh * .5, td), 46 * k, .8]); LT.temple = cam.p(0, y1, td - 6); LT.tdoor = [cam.p(0, y1, td), 28 * k, dh * k]; }
    // small fire bowls at the landings either side of the stair
    s += mark({k: "stair"}); const bowls = []; lv.forEach(([yy, D, , h], i) => { if (i === 6 || i % 2 === 1 && !dk && false) return; [-1, 1].forEach(z => { const v = cam.p(z * (xr + 13 + (z > 0 && ox ? 4 : 0)), yy + h, D + 4), z2 = cam.s(D) * .62; const o = [v[0], v[1], z2]; bowls.push(o); s += use(id + "lm" + ((i + (z > 0 ? 1 : 0)) % 3), v[0], v[1], z2) + mark(o); }); });
    LT.bowls = bowls; { const cp = cam; LT.stair = {at: (t, x) => cp.p(x * sw, Hs * t, dS(Hs * t)), lip: lv.map(([yy, D, a, h]) => [cp.p(-a - 1, yy + h, D - 1), cp.p(-xr, yy + h, D - 1), cp.p(xr, yy + h, D - 1), cp.p(a + 1, yy + h, D - 1), 5.4 * k])}; }
    // the jaguars at its foot
    [-1, 1].forEach(z => { const v = cam.p(z * (sw + bw / 2), 0, Db - 8), zz = k * 1.08; s += G(jaguar(z), `translate(${n1(v[0])} ${n1(v[1] + 1)}) scale(${n1(zz * 100) / 100})`); });
    const at = cam.p, foot = {l: cam.p(-A0, 0, 0), r: cam.p(A0, 0, 0), st: cam.p(0, 0, Db)}; cam = old; return {svg: s, glow, disc: lv.disc, dr: lv.dr, at, foot, lv, Hs}; };

  // the gold sun disc on the temple: beaten rings, a star cut into it, a jade boss; long and short rays
  function sunDisc(R0) { let a1 = "", a2 = "", b1 = ""; const g = c.gold; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 - Math.PI / 2, L = i % 2 ? R0 * 1.3 : R0 * 1.62, w = i % 2 ? .1 : .13, c0 = Math.cos(a), s0 = Math.sin(a), B1 = [Math.cos(a - w) * R0, Math.sin(a - w) * R0], B2 = [Math.cos(a + w) * R0, Math.sin(a + w) * R0], T = [c0 * L, s0 * L], m = [c0 * R0, s0 * R0]; // the half of the ray turned to the light is paler
      const li = (B1[0] - B2[0]) + (B1[1] - B2[1]) < 0; a1 += poly(li ? [B1, T, m] : [B2, T, m]); a2 += poly(li ? [B2, T, m] : [B1, T, m]); b1 += circ(Math.cos(a) * R0 * .82, Math.sin(a) * R0 * .82, R0 * .045); }
    let star = ""; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? R0 * .3 : R0 * .56; star += (i ? "L" : "M") + PT(Math.cos(a) * r, Math.sin(a) * r); }
    return P(a1, g.t) + P(a2, g.s) + P(circ(0, 0, R0), g.d) + P(circ(0, 0, R0 * .95), U("goldg")) + P(b1, g.d, op(.55)) + P(circ(0, 0, R0 * .7), g.s) + P(circ(R0 * .03, R0 * .03, R0 * .66), g.f) + P(star + "Z", g.d, op(.6)) + G(P(star + "Z", g.l), "translate(-.7 -.7)") + P(circ(0, 0, R0 * .26), g.d) + P(circ(0, 0, R0 * .2), c.jade) + P(ell(-R0 * .06, -R0 * .07, R0 * .08, R0 * .05), "#FFFFFF", op(.7)) + Sk(`M${PT(-R0 * .86, -R0 * .2)}A${n1(R0 * .88)} ${n1(R0 * .88)} 0 0 1 ${PT(R0 * .1, -R0 * .87)}`, "#FFFFFF", R0 * .05, op(dk ? .35 : .75)); }

  // a carved jaguar head, facing us: round ears, heavy brow, jade eyes, broad nose, bared teeth, rosettes cut in the gold
  function jaguar(z) { const g = c.gold; return P("M-17 0V-7H17V0Z", g.s) + P("M-17 -7H17V-9H-17Z", g.t) + P("M10 0V-7H17V0Z", g.d, op(.45)) + P(circ(-11.4, -34, 5.4) + circ(11.4, -34, 5.4), g.f) + P(circ(-11.4, -33.6, 3) + circ(11.4, -33.6, 3), g.d) + P("M-16 -9C-18 -20 -15 -33 -8 -36Q0 -39 8 -36C15 -33 18 -20 16 -9Z", g.f) + P("M-16 -9C-18 -20 -15 -33 -8 -36Q-5 -37.4 -2 -37.8C-9 -32 -11 -20 -10 -9Z", g.l) + P("M8 -36C15 -33 18 -20 16 -9H9C12 -18 12 -30 5 -37Z", g.s)
      + P("M-13 -27Q-8 -31 -2.4 -26L-2.6 -22.4Q-8 -26 -13.6 -23.4ZM13 -27Q8 -31 2.4 -26L2.6 -22.4Q8 -26 13.6 -23.4Z", g.t) + P("M-12.4 -22.4Q-8 -25 -3.6 -21.4Q-8 -18.8 -12.4 -22.4ZM12.4 -22.4Q8 -25 3.6 -21.4Q8 -18.8 12.4 -22.4Z", g.d) + P(circ(-7.6, -21.9, 1.7) + circ(7.6, -21.9, 1.7), c.jade)
      + P("M-3 -27L-4.4 -18.4H4.4L3 -27Z", g.l) + P("M-5 -18.6Q0 -20.4 5 -18.6L2.4 -15H-2.4Z", g.d) + P("M0 -15.4C-3 -17 -10 -16.4 -11 -12.6C-11 -10.4 -6 -9.6 0 -11C6 -9.6 11 -10.4 11 -12.6C10 -16.4 3 -17 0 -15.4Z", g.t) + P("M0 -15.4C3 -17 10 -16.4 11 -12.6C11 -10.4 6 -9.6 0 -11Z", g.f) + P("M-10 -11Q0 -8.6 10 -11L9 -5.4Q0 -3.4 -9 -5.4Z", "#4A2210") + P("M-8.6 -10.8L-6.4 -10.4L-7.6 -6.2ZM8.6 -10.8L6.4 -10.4L7.6 -6.2ZM-4.6 -10.1H-2L-3.3 -8.2ZM4.6 -10.1H2L3.3 -8.2ZM-1.2 -10H1.2L0 -8.4Z", "#FFF9E4")
      + P(circ(-6.6, -13.2, .6) + circ(-8.6, -12.4, .6) + circ(6.6, -13.2, .6) + circ(8.6, -12.4, .6), g.d) + Sk("M-1.6 -34.6A2.2 2.2 0 1 1 1.4 -34M-13.6 -17.8A1.8 1.8 0 1 1 -12 -15.6M13.6 -17.8A1.8 1.8 0 1 0 12 -15.6M-7.4 -33.4A1.6 1.6 0 1 1 -5.6 -31.8M7.4 -33.4A1.6 1.6 0 1 0 5.6 -31.8", g.d, 1, op(.75)) + (z ? "" : ""); }

  // ---------- the sun mask in the cliff, and the golden falls ----------
  // beaten goldwork: a ring of straight and serpent rays, a beaded rim, and the whole disc a face: high arched brows, long eyes with
  // jade in them, a crown band of rubies, and a wide open mouth that the falls pour out of (R = 100 to the rim)
  function sunMask() { const g = c.gold; let A = "", B = "", Wv = "", Ws = "", bd = ""; for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2 - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), rot = (u, v) => [ca * u - sa * v, sa * u + ca * v]; bd += circ(ca * 88, sa * 88, 2.8); if (i > 14 && i < 18) continue; // (none behind the falls)
        if (i % 2) { // a serpent ray, waving out from the rim
          const q = (u, v) => PT(...rot(u, v)); Wv += `M${q(90, -4)}Q${q(100, -7)} ${q(110, -2)}T${q(136, -.4)}L${q(136, 1)}Q${q(124, 10)} ${q(111, 4)}T${q(90, 4)}Z`; Ws += circ(...rot(139, .4), 3.6); }
        else { const T = rot(i % 4 ? 142 : 154, 0), b1 = rot(90, -8.4), b2 = rot(90, 8.4), m = rot(90, 0), li = (b1[0] - b2[0]) + (b1[1] - b2[1]) < 0; A += poly(li ? [b1, T, m] : [b2, T, m]); B += poly(li ? [b2, T, m] : [b1, T, m]); } }
    def(lin(id + "mf", [[0, g.t], [.26, g.l], [.62, g.f], [1, mix(g.f, g.s, .7)]], .8, 1));
    const both = f => f(-1) + f(1), eye = z => `M${z * 65} -26Q${z * 38} -50 ${z * 10} -26Q${z * 36} -11 ${z * 65} -26Z`, brow = z => `M${z * 61} -41Q${z * 39} -67 ${z * 9} -46Q${z * 7} -41.5 ${z * 11} -40.5Q${z * 38} -57 ${z * 57} -37Q${z * 62} -36 ${z * 61} -41Z`;
    const by = x => -77.5 + 9.6 * (x / 60) ** 2, ruby = [-46, -23, 0, 23, 46];
    return P(A, g.t) + P(B, g.s) + P(Wv, g.f) + P(Ws, g.l) + P(circ(0, 0, 98), g.d) + P(circ(-1, -1, 95), U("goldg")) + P(bd, g.t) + Sk(bd, g.d, .9, op(.5))
      // the plate, gently domed: lit from the upper left, turning away at the lower right
      + P(circ(0, 0, 81), g.d) + P(circ(0, 0, 78.4), U("mf")) + P("M40 -67.4A78.4 78.4 0 0 1 -34 70.6A96 96 0 0 0 40 -67.4Z", g.s, op(.34)) + Sk("M-73 -14A74.5 74.5 0 0 1 -30 -68", g.t, 3, op(.9)) + Sk("M70 28A75.6 75.6 0 0 1 30 69.4", g.l, 2, op(.55))
      // full cheeks, lifted out of the plate
      + P("M-70 -4C-71 18 -58 36 -45 38C-50 26 -46 12 -28 4Q-50 6 -70 -4Z", g.t, op(.5)) + P("M70 -4C71 18 58 36 45 38C50 26 46 12 28 4Q50 6 70 -4Z", g.t, op(.2))
      // the brows, cut deep, with light along their lower edge
      + G(P(both(brow), g.t, op(.75)), "translate(.6 2)") + P(both(brow), g.d)
      // the eyes: deep sockets under a heavy lid, jade set in them
      + G(Sk(both(z => `M${z * 62} -22Q${z * 36} -7 ${z * 13} -22`), g.t, 2.4, op(.7))) + P(both(eye), g.d) + P(both(z => `M${z * 58} -26.5Q${z * 38} -42 ${z * 17} -26.5Q${z * 36} -16 ${z * 58} -26.5Z`), mix(g.d, "#1E0F04", .55))
      + AN("s-glow", P(circ(-37, -28.4, 9) + circ(37, -28.4, 9), c.jade), "--lo:.74;animation-duration:4.4s") + Sk(circ(-37, -28.4, 9) + circ(37, -28.4, 9), mix(c.jade, "#06281C", .55), 1.6) + P(circ(-37, -28.4, 3.4) + circ(37, -28.4, 3.4), "#0C3324") + P(ell(-40.4, -32, 2.6, 2) + ell(33.6, -32, 2.6, 2), "#FFFFFF", op(.8))
      + Sk(both(z => `M${z * 67} -26.5Q${z * 38} -52.5 ${z * 8} -26.5`), g.l, 3) + Sk(both(z => `M${z * 66} -28.6Q${z * 38} -54.6 ${z * 9} -28.6`), g.t, 1, op(.9))
      // a broad straight nose
      + P("M10 -26L16 6Q25 14 17 21Q9 26 2 26V-26Z", g.d, op(.4)) + P("M-8 -27L-13.5 6Q-22 13 -15.5 20Q-8 25 0 25Q8 25 15.5 20Q22 13 13.5 6L8 -27Z", g.l) + P("M1.5 -27H8L13.5 6Q22 13 15.5 20Q8 25 1 25Q7 6 1.5 -27Z", g.s, op(.8)) + P("M-12.6 18.6Q-8 14.6 -3.6 19.4Q-8 22 -12.6 18.6ZM12.6 18.6Q8 14.6 3.6 19.4Q8 22 12.6 18.6Z", g.d) + Sk("M-4.6 -24L-8 4", "#FFFFFF", 2, op(dk ? .35 : .75))
      // the mouth, open wide: the shade it sits in, the lips, and the dark behind the water
      + P("M-46 30Q-22 21 0 28Q22 21 46 30Q40 72 0 75Q-40 72 -46 30Z", g.d, op(.42)) + P("M-43 30Q-34 27 -20 25.6Q-8 25.6 0 29.6Q8 25.6 20 25.6Q34 27 43 30Q39 67 0 71Q-39 67 -43 30Z", g.f) + P("M-43 30Q-34 27 -20 25.6Q-8 25.6 0 29.6Q8 25.6 20 25.6Q34 27 43 30Q22 30 0 34Q-22 30 -43 30Z", g.t) + P("M43 30Q39 67 0 71Q30 60 36 31Z", g.s, op(.75)) + P("M-36 33Q-18 31.6 0 36Q18 31.6 36 33Q31 59 0 62Q-31 59 -36 33Z", dk ? "#1A0D08" : "#3A2008")
      // the crown band and its rubies
      + P("M-64 -56.6Q0 -78 64 -56.6L64 -77Q0 -100 -64 -77Z", g.d) + P("M-62 -59.4Q0 -80.6 62 -59.4L62 -75.6Q0 -98 -62 -75.6Z", g.l) + P("M-62 -75.6Q0 -98 62 -75.6L62 -72.6Q0 -94.8 -62 -72.6Z", g.t) + P("M-62 -61.6Q0 -82.8 62 -61.6L62 -59.4Q0 -80.6 -62 -59.4Z", g.s)
      + P(ruby.map(x => circ(x, by(x), 6.4)).join(""), g.d) + P(ruby.map(x => circ(x, by(x), 5.2)).join(""), c.coral) + P(ruby.map(x => ell(x - 1.6, by(x) - 1.8, 1.8, 1.2)).join(""), "#FFFFFF", op(.65)); }

  // one falling strand: wavy sides, brighter toward the bottom where it breaks up, darker threads in it, streaks that run
  let fallN = 0; const strand = (x, w0, w1, top, bot, sd) => { const r = rng(sd), L = [], Rr = [], n = 7; for (let i = 0; i <= n; i++) { const t = i / n, w = lerp(w0, w1, Math.pow(t, 1.4)) / 2, y = lerp(top, bot, t); L.push([x - w + (i ? r(-1.4, 1.4) : 0), y]); Rr.push([x + w + (i ? r(-1.4, 1.4) : 0), y]); } const d = smooth(L, false) + "L" + smooth(Rr.slice().reverse(), false).slice(1) + "Z"; let th = "", hi = "", da = "";
    const k = Math.max(2, Math.round(w0 / 9)); for (let i = 0; i < k; i++) { const u = (i + .5) / k * 2 - 1 + r(-.12, .12), xa = x + u * w0 * .42, xb = x + u * w1 * .42, ww = r(1.4, 3.4), y0 = lerp(top, bot, r(0, .3)), y1 = lerp(top, bot, r(.72, 1)); (i % 2 ? (th += `M${PT(xa - ww * .4, y0)}Q${PT(lerp(xa, xb, .5) - ww, (y0 + y1) / 2)} ${PT(xb, y1)}Q${PT(lerp(xa, xb, .5) + ww, (y0 + y1) / 2)} ${PT(xa + ww * .4, y0)}Z`) : (hi += `M${PT(xa - ww * .5, y0)}Q${PT(lerp(xa, xb, .5) - ww * 1.2, (y0 + y1) / 2)} ${PT(xb, y1)}Q${PT(lerp(xa, xb, .5) + ww * 1.2, (y0 + y1) / 2)} ${PT(xa + ww * .5, y0)}Z`)); }
    for (let i = 0; i < Math.max(2, k * .7); i++) { const u = r(-.8, .8), a = r(10, 26), b = r(26, 60); da += `<path d="M${PT(x + u * w0 * .45, top + 2)}Q${PT(x + u * lerp(w0, w1, .3) * .5, (top + bot) / 2)} ${PT(x + u * w1 * .45, bot)}" fill="none" stroke="${i % 2 ? c.fall.w : c.fall.f}" stroke-width="${n1(r(1.2, 2.4))}" stroke-linecap="round" stroke-dasharray="${n1(a)} ${n1(b)}" class="s-dash" style="--d:${n1(-(a + b) * 2)}px;animation-duration:${n1(r(1.1, 1.7))}s"/>`; }
    fallN++; return P(d, U("fl")) + P(th, c.fall.b, op(.5)) + P(hi, c.fall.f, op(.9)) + da + P(`M${PT(x - w0 / 2 - 1, top)}Q${PT(x, top - 3)} ${PT(x + w0 / 2 + 1, top)}Q${PT(x, top + 5)} ${PT(x - w0 / 2 - 1, top)}Z`, c.fall.w); };
  const foam = (x, y, w, sd) => { const r = rng(sd); let a = "", b = ""; const n = Math.max(3, Math.round(w / 11)); for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, q = r(5, 8.6) * (1 - Math.abs(u) * .4); a += ell(x + u * w / 2, y - q * .2 + r(-1, 1), q * 1.35, q * .8); if (i % 2) b += ell(x + u * w / 2 - 2, y - q * .5, q * .8, q * .42); } return P(ell(x, y + 3, w / 2 + 12, 5), c.fall.f, op(.7)) + AN("s-pulse", P(a, dk ? "#F4DDA4" : "#FFF3CC") + P(b, "#FFFFFF", op(dk ? .5 : .9)), `animation-duration:${n1(r(2.6, 3.6))}s`); };

  // the cliff itself, drawn about the mask's middle; its foot is at y 270
  // out of the mouth: it wells up in the dark at the back, slides forward over the lower lip, catches the light where it bends, then
  // draws together as it falls and spreads again before it lands in the middle of the bowl (no foam until there)
  const span = (a, b, n) => [...Array(n + 1)].map((_, i) => lerp(a, b, i / n));
  const pour = Yb => { let s = ""; const g = c.gold, f = c.fall, V2 = t => lerp(73, Yb, t), wa = [[49.5, 13], [54, 17.5], [59.5, 20.6], [65, 21], [73, 19.4], [V2(.18), 17.4], [V2(.41), 16.8], [V2(.64), 18], [V2(.84), 20.4], [Yb, 23]], jit = [0, 0, 0, 0, .5, -.7, .6, -.5, .7, 0], L = wa.map(([y, w], i) => [-w + jit[i], y]), Rr = wa.map(([y, w], i) => [w + jit[(i + 3) % 10] * (i > 3 && i < 9 ? 1 : 0), y]);
    def(`<linearGradient id="${id}po${Yb}" gradientUnits="userSpaceOnUse" x1="0" y1="49" x2="0" y2="${Yb}">${[[0, mix(f.b, "#5A3208", .45)], [.055, f.b], [.1, f.m], [.135, f.f], [.2, f.m], [.42, mix(f.m, f.b, .18)], [.78, f.m], [1, f.f]].map(([o2, q]) => `<stop offset="${o2}" stop-color="${q}"/>`).join("")}</linearGradient>`);
    const wAt = y => { for (let k = 1; k < wa.length; k++) if (y <= wa[k][0]) return lerp(wa[k - 1][1], wa[k][1], (y - wa[k - 1][0]) / (wa[k][0] - wa[k - 1][0])); return 23; }, line = (u, a, b, n = 7) => span(a, b, n).map(y => [u * wAt(y), y]);
    // a ribbon that follows the stream round the bend: across it at u (-1 to 1), from a to b, w wide in its middle
    const rib = (u, a, b, w) => { const q = line(u, a, b, 8), k = i => w * Math.sin(Math.PI * Math.min(1, .08 + i / 8 * .92)) / 2; return smooth(q.map(([x, y], i) => [x - k(i), y]), false) + "L" + smooth(q.map(([x, y], i) => [x + k(i), y]).reverse(), false).slice(1) + "Z"; };
    s += P("M-23 60Q-24 68 -20 74L-16 66ZM23 60Q24 68 20 74L16 66Z", g.d, op(.4)); // the wet edge of the lip on both sides
    s += P(smooth(L, false) + "L" + smooth(Rr.slice().reverse(), false).slice(1) + "Z", U("po" + Yb));
    s += P(rib(-.62, 62, Yb - 1, 3.4) + rib(-.12, 60, V2(.8), 3) + rib(.44, 63, Yb - 1, 4) + rib(.82, 68, V2(.9), 2.4), f.b, op(.5)) + P(rib(-.86, 66, V2(.9), 2.2) + rib(-.38, 58, Yb - 1, 4) + rib(.18, 57, Yb - 1, 4.6) + rib(.64, 61, V2(.7), 2.6), f.f, op(.8));
    // the light on the bend, broken by the ripples running through it
    s += P("M-18.6 62.6Q-12 59 -5 61Q0 62.2 5.6 60.4Q13 58.8 18.6 62.6Q12 65.4 5 63.6Q0 65.8 -6 64.2Q-13 66 -18.6 62.6Z", f.w, op(dk ? .6 : .8)) + Sk("M-10 53.6Q-4 52.4 1 53.4M6 55.6Q10 55 13 56", f.f, 1.1, op(.7));
    [[-.72, 1.5], [-.26, 2], [.05, 1.4], [.32, 1.8], [.72, 1.4]].forEach(([u, w], i) => { const a = 10 + i % 3 * 6, b2 = 34 + i % 2 * 16; s += `<path d="${smooth(line(u, 58, Yb - 2), false)}" fill="none" stroke="${i % 2 ? f.w : f.f}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${a} ${b2}" class="s-dash" style="--d:${-(a + b2) * 2}px;animation-duration:${[1.3, 1.1, 1.5, 1.2, 1.4][i]}s"/>`; });
    // a thread that parts from the side and a few drops beside it
    s += P("M20.4 66C23 74 22.6 86 21 98C20 90 20.6 80 18.8 71Z", f.m) + P(circ(21.4, 106, 1.5) + circ(22.6, 118, 1.1) + circ(-20.6, 103, 1.3) + circ(-22, 126, 1.6) + (Yb > 150 ? circ(24.6, 143, 1.3) + circ(-25.4, 150, 1.2) : ""), f.f); return s; };
  // a wall fountain by the road (the phone picture, where the cliff is out of sight): a small sun face in a slab of stone, with the same
  // gold pouring from its mouth into a trough. Foot at y 214, 280 wide
  const sunWall = () => { const st = c.stone, g = c.gold, f = c.fall, niche = 114; let s = P("M136 200L316 174L316 162L136 184Z", c.shade, op(c.sh));
    s += P("M-138 200V-96H-104V-128H-58V-152H58V-128H104V-96H138V200Z", st.f) + P("M-138 200V-96H-126V200ZM-104 -96V-128H-94V-96ZM-58 -128V-152H-48V-128Z", st.l) + P("M124 200V-96H138V200ZM94 -96V-128H104V-96ZM48 -128V-152H58V-128Z", st.s) + P(rect(-142, -101, 284, 7) + rect(-108, -133, 216, 7) + rect(-62, -158, 124, 8), st.t);
    s += Sk("M-138 -40H-116M116 -20H138M-138 40H-110M108 60H138M-138 120H-84M84 130H138M-100 -96V-80M96 -96V-78M-60 160V200M52 150V200", st.s, 2.2, op(.8)) + Sk(MOTIF.fret2(-50, 50, -146, 13), g.f, 2.4);
    s += P(circ(0, 8, niche), dk ? "#1A2238" : mix(st.d, "#4A3A28", .3)) + P(`M${-niche} 8A${niche} ${niche} 0 0 1 ${niche} 8A${niche + 8} ${niche + 8} 0 0 0 ${-niche} 8Z`, "#000000", op(.24)) + Sk(circ(0, 8, niche + 3), st.t, 6);
    s += G(sunMask(), "translate(0 8) scale(.74)");
    // the trough: gold to the brim, spilling a little over its front edge
    s += P("M-122 150H122L112 214H-112Z", st.f) + P("M-122 150H-98L-92 214H-112Z", st.l) + P("M92 150H122L112 214H86Z", st.s) + P("M-112 214L-114.5 200H114.5L112 214Z", st.s, op(.6)) + Sk(MOTIF.fret(-88, 80, 170, 22), g.f, 2.8) + P(ell(0, 150, 126, 17), st.t) + P(ell(0, 151, 112, 12.5), g.d) + P(ell(0, 152.5, 109, 10.5), f.m) + P(ell(-24, 155, 60, 4.6), f.f, op(.8));
    s += G(pour(156), "translate(0 -3)") + foam(0, 152, 66, 21) + foam(-3, 147, 38, 22);
    s += P("M54 160Q64 163 75 159.5Q77 178 74 196Q71 200 67 195Q63 186 61 191Q57 194 56 186Z", f.m) + P("M59 163Q63 164 66 163.5Q66 180 63 187Q60 178 59 163Z", f.f);
    return s; };
  const cliff = () => { const m = c.cliff, st = c.stone, g = c.gold, r = rng(17); let s = ""; def(lin(id + "fl", [[0, c.fall.m], [.55, c.fall.m], [1, c.fall.f]]) + lin(id + "cl", [[0, m.f], [1, mix(m.f, m.s, .7)]]));
    const jag = pts => pl(pts, 1);
    s += P(jag([[-176, 300], [-160, 236], [-170, 170], [-150, 110], [-158, 60], [-136, 8], [-142, -40], [-112, -92], [-70, -112], [-10, -128], [60, -124], [120, -140], [190, -128], [260, -140], [260, 300]]), U("cl"));
    // faces turned to the light and faces turned from it
    s += P(jag([[-176, 300], [-160, 236], [-170, 170], [-150, 110], [-158, 60], [-136, 8], [-142, -40], [-112, -92], [-104, -52], [-118, 14], [-112, 74], [-128, 120], [-124, 190], [-138, 240], [-132, 300]]) + jag([[96, 60], [122, 30], [128, 96], [112, 150], [100, 118]]) + jag([[-98, 96], [-84, 116], [-86, 160], [-104, 176], [-110, 130]]), m.l, op(.85));
    s += P(jag([[118, -138], [190, -128], [260, -140], [260, 300], [128, 300], [150, 220], [138, 160], [160, 96], [142, 24], [150, -44]]) + jag([[-86, 160], [-60, 176], [-66, 300], [-104, 300], [-104, 176]]) + jag([[70, 176], [96, 168], [112, 150], [120, 210], [104, 300], [62, 300]]), m.s, op(.9)) + P(jag([[176, -20], [206, 30], [198, 110], [226, 190], [214, 300], [180, 300], [188, 180], [168, 100], [182, 40]]), m.d, op(.6));
    s += Sk("M-150 110L-128 120M-158 60L-114 70M-160 236L-136 244M-136 8L-118 16M142 24L176 -18M138 160L186 178M-66 206L-98 214M108 204L84 214M206 30L240 20M226 190L258 184", m.d, 2, op(.55)) + Sk("M-168 172L-128 184M-140 -36L-110 -46M150 222L184 236", m.l, 2, op(.7));
    // the round niche the mask is set in, cut back into the rock with a rim of dressed stones
    const ny = 15, nr = 124; s += P(circ(0, ny, nr), m.d) + P(`M${-nr} ${ny}A${nr} ${nr} 0 0 1 ${nr} ${ny}A${nr + 8} ${nr + 8} 0 0 0 ${-nr} ${ny}Z`, "#000000", op(.25)) + Sk([...Array(28)].map((_, i) => { const a = i / 28 * Math.PI * 2; return seg(Math.cos(a) * nr, ny + Math.sin(a) * nr, Math.cos(a) * (nr + 10), ny + Math.sin(a) * (nr + 10)); }).join(""), m.d, 1.6, op(.7)) + Sk(circ(0, ny, nr + 5), m.l, 9, op(.35)) + Sk(`M${n1(-nr * .7)} ${n1(ny + nr * .72)}A${nr} ${nr} 0 0 0 ${n1(nr * .7)} ${n1(ny + nr * .72)}`, m.l, 4, op(.7));
    s += G(sunMask(), `translate(0 ${ny}) scale(.8)`);
    // the shelf below, a gold basin on it, and the water running over its rim, over the shelf and down
    s += P("M-128 200Q-60 184 0 184Q70 184 132 198L138 214Q70 226 0 226Q-70 226 -134 214Z", m.f) + P("M-128 200Q-60 184 0 184Q70 184 132 198Q70 210 0 210Q-70 210 -128 200Z", mix(m.l, st.l, .4)) + P("M-134 214Q-70 226 0 226Q70 226 138 214L118 250L96 244L74 280H-84L-98 246L-118 252Z", m.s) + P("M-134 214L-118 252L-98 246L-84 280H-60L-76 222Q-108 220 -134 214Z", m.f) + Sk("M-112 222L-106 240M-88 224L-92 246M100 222L108 240M84 225L80 250", m.d, 2, op(.7));
    // the water's way down: from the mouth into the bowl, over the bowl's front rim in three streams, across the ledge as a shallow
    // pool round its foot, and over the ledge's lip between two stones in one broad fall
    const lipY = x => 211.4 - 5.2 * (x / 96) ** 2, ftY = x => 276 - 5 * (x / 100) ** 2, rf = rng(52);
    s += P("M-84 197Q0 187 84 197Q108 200 112 206Q56 213 0 213Q-56 213 -112 206Q-108 200 -84 197Z", m.d, op(.3)) + P("M-74 198.4Q0 190 74 198.4Q93 201 96 206.2Q50 211.4 0 211.4Q-50 211.4 -96 206.2Q-93 201 -74 198.4Z", c.fall.m) + P("M-60 199.6Q-20 195 24 196.4Q-10 199 -40 203Q-60 204 -78 203.4Q-76 201 -60 199.6Z", c.fall.f, op(.65)) + Sk("M-70 206Q-40 209 -16 209M30 209.2Q56 208.6 80 205.4M50 200.4Q66 201 78 203", c.fall.w, 1.2, op(.75));
    def(lin(id + "cs", [[0, c.fall.f], [.12, c.fall.m], [.7, c.fall.m], [1, c.fall.f]]));
    { const top = span(-92, 92, 14).map(x => [x, lipY(x) - 1]), sd = (z, n) => span(0, 1, n).map(t => [z * (92 + 9 * Math.pow(t, 1.5)) + (t && t < 1 ? rf(-1.6, 1.6) : 0), lerp(lipY(92), ftY(100), t)]);
      s += P(pl(top.concat(sd(1, 6), span(100, -100, 10).map(x => [x, ftY(x)]), sd(-1, 6).reverse()), 1), U("cs"));
      const ribbon = (x, w0, w1, a, b) => { const y0 = lerp(lipY(x), ftY(x), a), y1 = lerp(lipY(x), ftY(x), b), xa = x * (1 + .09 * a), xb = x * (1 + .09 * b), ym = (y0 + y1) / 2, xm = (xa + xb) / 2 - Math.sign(x) * 1.2; return `M${PT(xa - w0 / 2, y0)}Q${PT(xm - w1 * .7, ym)} ${PT(xb - w1 / 2, y1)}H${n1(xb + w1 / 2)}Q${PT(xm + w1 * .7, ym)} ${PT(xa + w0 / 2, y0)}Z`; };
      s += P([[-72, 1, 6, .12, .96], [-37, 1, 8, .1, 1], [4, 1, 6, .14, .94], [33, 1, 9, .1, 1], [69, 1, 6, .13, .95], [-54, 1, 3, .3, .8], [52, 1, 3, .34, .86], [-15, 1, 3, .4, .9]].map(a => ribbon(...a)).join(""), c.fall.b, op(.5)) + P([[-84, 4, 5, .06, .9], [-61, 5, 3, .05, .7], [-26, 6, 5, .05, .86], [-8, 4, 3, .05, .6], [17, 6, 5, .05, .9], [44, 4, 3, .05, .66], [59, 5, 5, .05, .84], [83, 4, 4, .06, .92]].map(a => ribbon(...a)).join(""), c.fall.f, op(.85));
      span(-82, 82, 9).forEach((x, i) => { const u = x + rf(-5, 5), a = rf(9, 20), b2 = rf(24, 48); s += `<path d="M${PT(u, lipY(u) + 4)}Q${PT(u * 1.03, 240)} ${PT(u * 1.09, ftY(u) - 3)}" fill="none" stroke="${i % 3 ? c.fall.w : c.fall.f}" stroke-width="${n1(rf(1.2, 2.2))}" stroke-linecap="round" stroke-dasharray="${n1(a)} ${n1(b2)}" class="s-dash" style="--d:${n1(-(a + b2) * 2)}px;animation-duration:${n1(rf(1.1, 1.6))}s"/>`; });
      // where it tips over the lip: a thin bright edge, and light caught in narrow runs of different lengths below it
      let roll = "M" + top.map(([x, y]) => PT(x, y - 1.6)).join("L"), x = 92; while (x > -92) { const w = rf(3, 9), nx = Math.max(-92, x - w); roll += rf() < .42 ? `L${PT(x, lipY(x) + 1)}Q${PT((x + nx) / 2 + .4, lipY(x) + 3)} ${PT((x + nx) / 2, lipY(x) + rf(7, 19))}Q${PT((x + nx) / 2 - .4, lipY(x) + 3)} ${PT(nx, lipY(nx) + 1)}` : `L${PT(x, lipY(x) + 1)}L${PT(nx, lipY(nx) + 1)}`; x = nx; } s += P(roll + "Z", c.fall.f) + Sk(pl(top.slice(1, -1).map(([x, y]) => [x, y - .6])), c.fall.w, 1.5, op(.9));
      // the stones it runs between
      s += [[-101, 1], [101, .92]].map(([x, k]) => P(`M${PT(x - 13 * k, 214)}L${PT(x - 11 * k, 203)}L${PT(x - 3 * k, 197)}L${PT(x + 7 * k, 199)}L${PT(x + 12 * k, 207)}L${PT(x + 10 * k, 217)}L${PT(x, 221)}Z`, m.s) + P(`M${PT(x - 11 * k, 203)}L${PT(x - 3 * k, 197)}L${PT(x + 7 * k, 199)}L${PT(x + 1 * k, 204)}Z`, m.l) + P(`M${PT(x - 13 * k, 214)}L${PT(x - 11 * k, 203)}L${PT(x + 1 * k, 204)}L${PT(x - 1 * k, 220)}L${PT(x, 221)}Z`, m.f)).join(""); }
    // the bowl: a round foot standing in the pool, a short stem, the gold bowl with its band of jade
    s += P(ell(7, 205.4, 44, 4.4), "#000000", op(dk ? .3 : .16)) + P(ell(0, 204, 31, 4.6), g.s) + P("M-31 204A31 4.6 0 0 0 31 204V200.4A31 4.6 0 0 1 -31 200.4Z", g.f) + P("M12 208.2Q28 207 31 204V200.4Q27 203.4 12 204.6Z", g.s) + P(ell(0, 200.4, 31, 4.6), g.t) + P("M-13 201Q-9 197 -10 190H10Q9 197 13 201Q0 204 -13 201Z", g.f) + P("M2 190H10Q9 197 13 201Q8 202.4 2 202.6Z", g.s);
    s += P("M-68 168C-66 184 -42 193 -14 193.6H14C42 193 66 184 68 168Z", g.f) + P("M20 193C48 191 66 182 68 168H46C45 180 37 189 20 193Z", g.s) + P("M-68 168C-66 180 -51 187 -33 190C-47 184 -53 177 -53 168Z", g.t) + Sk("M-64 176Q0 194 64 176", g.d, 1.4, op(.6)) + P([-46, -23, 0, 23, 46].map((x, i) => { const y = 184.6 - 5.4 * (x / 64) ** 2; return i % 2 ? circ(x, y, 2.4) : poly([[x - 3, y], [x, y - 3.4], [x + 3, y], [x, y + 3.4]]); }).join(""), c.jade);
    s += P(ell(0, 168, 70, 9.4), g.t) + P(ell(0, 168.8, 65, 7.4), g.d) + P(ell(0, 169.6, 63, 6.4), c.fall.m) + P(ell(-16, 171, 34, 3), c.fall.f, op(.8)) + Sk("M-46 171.4A46 4.4 0 0 0 46 171.4", c.fall.w, 1.1, op(.7));
    // out of the mouth and down into the middle of the bowl
    s += pour(169);
    s += foam(0, 168, 58, 4) + foam(-2, 164.6, 34, 12);
    // over the front of the rim: each stream starts at the rim's edge and lands in the pool where the rim is above it
    [[-45, 8, 205.4], [0, 10, 208], [45, 8, 205.4]].forEach(([x, w, y1], i) => { const y0 = 168 + 9.4 * Math.sqrt(1 - (x / 70) ** 2), xb = x * 1.13; s += P(ell(x, y0 - .8, w * .78, 2), c.fall.f) + P(`M${n1(x - w / 2)} ${n1(y0 - .6)}Q${n1(lerp(x, xb, .7) - w * .56)} ${n1(y0 + 9)} ${n1(xb - w * .4)} ${y1}H${n1(xb + w * .4)}Q${n1(lerp(x, xb, .7) + w * .5)} ${n1(y0 + 9)} ${n1(x + w / 2)} ${n1(y0 - .6)}Z`, c.fall.m) + `<path d="M${PT(x - 1, y0)}Q${PT(lerp(x, xb, .7) - 1, y0 + 9)} ${PT(xb - .6, y1 - 1)}" fill="none" stroke="${c.fall.w}" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="9 5" class="s-dash" style="--d:-28px;animation-duration:${[1, .9, 1.1][i]}s"/>` + P(ell(xb, y1 + .6, w * 1.25, 2.1), c.fall.f, op(.9)) + P(ell(xb, y1, w * .8, 1.8) + circ(xb - w * .45, y1 - 1.4, 1.8) + circ(xb + w * .4, y1 - 1.6, 2), c.fall.w); });
    return s; };
  // ---------- on the water ----------
  const wd = c.wood;
  // the golden raft of the El Dorado story: balsa logs lashed together, reed prows, a woven canopy, jars and baskets of gold
  const raft = () => { const g = c.gold, th = c.thatch; let lg = ""; for (let i = 3; i >= 0; i--) { const x = i * 5, y = -i * 4.4; lg += P(`M${-66 + x} ${n1(y - 5)}H${60 + x}A3 5 0 0 1 ${60 + x} ${n1(y + 4)}H${-66 + x}A3 5 0 0 1 ${-66 + x} ${n1(y - 5)}Z`, i % 2 ? wd.f : mix(wd.f, wd.l, .5)) + P(`M${-66 + x} ${n1(y - 5)}H${60 + x}v2.6H${-67 + x}Z`, wd.l) + P(ell(60 + x, y - .5, 2.6, 4.4), mix(wd.l, th.l, .5)) + Sk(ell(60 + x, y - .5, 1.2, 2.2), wd.s, .7); }
    const prow = z => G(P("M52 2C68 1 80 -7 84 -22C86 -31 84 -38 89 -41C94 -38 95 -28 92 -17C88 -1 74 9 52 9Z", th.f) + P("M52 2C68 1 80 -7 84 -22C86 -31 84 -38 89 -41C89 -32 90 -22 86 -12C80 1 68 5 52 5Z", th.l) + Sk("M62 1.4L64 8.6M71 -2.6L76 4.6M79 -9.6L86 -4.6M84 -20L92.4 -17M85.6 -29L94 -28", g.f, 2.4) + Sk("M62 1.4L64 8.6M71 -2.6L76 4.6M79 -9.6L86 -4.6M84 -20L92.4 -17M85.6 -29L94 -28", g.t, .9), z < 0 ? "scale(-1 1)" : "");
    const tie = [-44, -8, 30].map(x => `M${x} 4.4L${x - .5} -4.6L${x + 15} -18.4`).join(""), disc = (x, y) => G(sunDisc(6.4), `translate(${x} ${y})`);
    let s = prow(-1) + lg + Sk(tie, th.s, 2.2) + Sk(tie, th.l, .8);
    // the canopy: posts, a mat roof with a woven border and tassels, gold finials
    s += Sk("M-24 -16V-54M42 -16V-54", wd.s, 2.4);
    s += P("M22 -14C16 -18 15 -23 19 -27H31C35 -23 34 -18 28 -14Z", g.f) + P("M22 -14C16 -18 15 -23 19 -27H23C20 -22 21 -18 25 -14Z", g.t) + P("M17.4 -29.4H32.6V-26.6H17.4Z", g.l) + P("M-16 -13C-20 -17 -20 -20 -17 -22H-3C0 -20 0 -17 -4 -13Z", "#A8713A") + Sk("M-17.6 -18.6H-2.6M-14 -21L-12.6 -13.4M-9 -21.6V-13.4M-4.4 -21L-6 -13.4", dk ? "#4E3850" : "#7A4A20", 1) + P(ell(-10, -22, 7, 2.6), g.s) + P(circ(-13, -23, 2.6) + circ(-8.4, -24, 2.8) + circ(-5, -22.6, 2.2), g.l) + P(circ(-13.8, -23.8, .9) + circ(-9.2, -24.9, 1), "#FFFFFF", op(.7)) + P("M2 -13V-21Q8 -24 13 -21V-13Z", c.teal) + P("M2 -17.6H13V-15.4H2Z", g.l);
    s += Sk("M-34 -5V-50M32 -5V-50", wd.f, 3) + Sk("M-34.8 -5V-50M31.2 -5V-50", wd.l, 1);
    s += P("M-34 -48C-36 -36 -34 -22 -29 -10C-27 -8 -30 -7 -34 -7Z", c.coral) + P("M-34 -48C-35 -36 -33.4 -22 -31 -9H-34Z", "#000000", op(.18)) + P("M-35.4 -26.6L-28 -25.6L-28.6 -22.8L-35.4 -23.6Z", g.l);
    s += P("M-41 -48L-25 -62H50L39 -48Z", th.f) + P("M-41 -48L-25 -62H-9L-22 -48Z", th.l) + Sk("M-30 -52H42M-25.6 -56H45M-21 -59.6H47.6M-26 -48L-12 -62M-12 -48L0 -62M2 -48L12 -62M16 -48L25 -62M29 -48L38 -62", th.s, .8, op(.75)) + P("M-41 -48H39V-41.6H-41Z", c.coral) + P([...Array(10)].map((_, i) => `M${-41 + i * 8} -42.4L${-37 + i * 8} -47L${-33 + i * 8} -42.4Z`).join(""), g.l) + P("M-41 -48H39V-46.8H-41ZM-41 -42.4H39V-41H-41Z", g.f) + Sk([...Array(20)].map((_, i) => `M${-39 + i * 4} -41v${i % 2 ? 4 : 3}`).join(""), g.l, 1.2) + P("M39 -48L50 -62V-56L39 -41.6Z", mix(c.coral, "#000000", .28));
    s += [[-41, -48], [39, -48], [50, -62], [-25, -62]].map(([x, y]) => P(circ(x, y - 1.6, 2.2), g.l) + P(circ(x - .6, y - 2.2, .8), g.t)).join("");
    s += prow(1) + disc(90, -44) + disc(-90, -44) + Sk("M-58 -8L-84 12", wd.s, 3) + P("M-80 7L-90 15L-86 18L-77 11Z", wd.f);
    if (dk) s += halo(0, -30, 44, .75) + P(circ(6, -36, 3), "#FFEFB4");
    return s; };
  // a dugout canoe with its paddle and a load of baskets
  const canoe = v => { const g = c.gold; return P("M-34 -13C-20 -9 20 -9 36 -14C34 -7 28 -3 20 -2H-20C-28 -3 -33 -7 -34 -13Z", wd.s) + (v ? P("M-16 -9C-18 -13 -17 -16 -15 -17H-5C-3 -16 -2 -13 -4 -9Z", "#B98546") + Sk("M-16.6 -13H-3.4M-13 -16.6L-12 -9.6M-8 -16.6L-8.6 -9.6", dk ? "#4E3850" : "#7E5226", .9) + P(ell(-10, -17, 5, 2), c.coral) + P("M6 -9C4 -12 4.6 -15 7 -16.6H12C14.4 -15 15 -12 13 -9Z", dk ? "#8A5560" : "#C8693F") + P(ell(9.5, -16.6, 3.4, 1.1), dk ? "#4C2F44" : "#7E3E22") : P("M-12 -9V-13H4V-9Z", c.teal) + P("M-9 -13V-15.6H2V-13Z", c.cream)) + P("M-34 -13C-20 -6.4 20 -6.4 36 -14C35 -4 28 3 18 3.4H-18C-28 3 -34 -4 -34 -13Z", wd.f) + P("M-34 -13C-20 -6.4 20 -6.4 36 -14L35.6 -11.4C20 -4 -20 -4 -33.6 -10.6Z", wd.l) + Sk("M-26 -3C-12 0 12 0 27 -3.6", wd.s, 1, op(.7)) + P("M29 -9.4L36 -14L35.6 -11.4C34.6 -7 32 -4 30 -2Z", g.f) + P("M-28 -8.8L-34 -13L-33.6 -10.6C-33 -7 -31 -4 -29 -2.4Z", g.f) + Sk("M14 -11L34 -26", wd.l, 1.8) + P("M10 -9L16 -14L18 -11.6L12 -6Z", wd.l); };

  // ---------- the Founder's stela ----------
  // a tall carved slab of gold on a stepped base: glyph blocks down both sides, a stepped crown with a jade sun, and in the sunk
  // middle the member's number, cut into the metal. Its foot is at 0,0; about 110 wide and 176 high
  const stela = () => { const g = c.gold, st = c.stone, r = rng(88), Tt = 7; let s = ""; const T = (x, y, size, wt, ls, txt) => [[1.1, g.t, dk ? .5 : .95], [0, c.ink, 1]].map(([dy, col, a]) => `<text x="${x}" y="${n1(y + dy)}" text-anchor="middle" font-family="Lexend, sans-serif" font-weight="${wt}" font-size="${size}" letter-spacing="${ls}" fill="${col}"${a < 1 ? ` fill-opacity="${a}"` : ""}>${txt}</text>`).join("");
    def(lin(id + "sf", dk ? [[0, "#FFE7A0"], [.5, "#F0BC55"], [1, "#C98B34"]] : [[0, "#FFEFA8"], [.45, "#FBCF62"], [1, "#E5A634"]], .7, 1) + lin(id + "sp", dk ? [[0, "#FFE9AE"], [1, "#F3C465"]] : [[0, "#FFF3C0"], [1, "#FBD678"]]));
    s += P("M54 0H64L132 -10L122 -18L60 -10Z", c.shade, op(c.sh));
    // the base: three steps of stone, the top one edged in gold
    [[64, 0, 11, st], [55, -11, 10, st], [46.5, -21, 8, {...g}]].forEach(([a, y, h, m], i) => { s += P(rect(-a, y - h, 2 * a, h), m.f) + P(poly([[a, y], [a + Tt, y - 4], [a + Tt, y - h - 3], [a, y - h]]), m.s) + P(poly([[-a, y - h], [a, y - h], [a + Tt, y - h - 3.4], [-a + 6, y - h - 3.4]]), m.t) + P(rect(-a, y - h, 2 * a, 1.4), m.t); if (i < 2) { let j = ""; for (let x = -a + (i ? 12 : 20); x < a - 4; x += r(17, 25)) j += `M${n1(x)} ${n1(y - h + 2)}V${y}`; s += Sk(j, m.s, 1.1) + P(rect(-a, y - 2.4, 2 * a, 2.4), m.s, op(.55)); } });
    s += P([-39, -26, -13, 0, 13, 26, 39].map(x => `M${x - 3.4} -25L${x} -28L${x + 3.4} -25L${x} -22Z`).join(""), c.jade) + P("M-46.5 -29H-30L-34 -21H-46.5Z", "#FFFFFF", op(dk ? .1 : .25));
    // the slab: its thickness, the front with its stepped top, the lit edge
    const F = "M-42 -29L-39.6 -146H-31V-156H-22V-166H22V-156H31V-146H39.6L42 -29Z"; s += P(`M42 -29L39.6 -146L${39.6 + Tt} -149.6L${42 + Tt} -33Z`, g.s) + P(`M31 -146V-156L${31 + Tt} -159.6V-149.4ZM22 -156V-166L${22 + Tt} -169.6V-159.4Z`, g.s) + P(`M-22 -166H22L${22 + Tt} -169.6H${-22 + Tt}ZM22 -156H31L${31 + Tt} -159.6H${22 + Tt}ZM31 -146H39.6L${39.6 + Tt} -149.6H${31 + Tt}Z`, g.t);
    s += P(F, U("sf")) + P("M-42 -29L-39.6 -146H-31V-156H-22V-166H22V-163.6H-19.6V-153.6H-28.6V-143.6H-37.2L-39.4 -29Z", g.t, op(.95)) + P("M42 -29L39.6 -146H37L39 -29Z", g.s, op(.6)) + P("M31 -146V-156H28.6V-146ZM22 -156V-166H19.6V-156Z", g.s, op(.5));
    // glyph blocks down each side: rounded squares, each carved with its own sign
    const sign = (x, y, k) => { const u = [`M${x - 2.4} ${y + 1.8}V${y - 1.6}H${x + 2.4}V${y + 1}H${x}V${y - .2}`, circ(x, y, 2) + `M${x - .1} ${y}h.2`, `M${x - 2.6} ${y - 1.4}H${x + 2.6}M${x - 2.6} ${y + 1.2}H${x + 2.6}`, `M${x - 2.4} ${y + 2}L${x} ${y - 2}L${x + 2.4} ${y + 2}`, `M${x - 2.4} ${y - 1.6}Q${x} ${y + 2.6} ${x + 2.4} ${y - 1.6}M${x - .1} ${y - 1.4}h.2`, `M${x - 1.6} ${y - 2}V${y + 2}M${x + 1.6} ${y - 2}V${y + 2}M${x} ${y - .1}v.2`]; return u[k % 6]; };
    let gb = "", gs = "", gl = ""; [-1, 1].forEach((z, zi) => { for (let i = 0; i < 9; i++) { const y = -39 - i * 11.4, x = n1(z * (36.2 - (i * 11.4 + 10) * .0205)), a = 4.6, b = 4.7; gb += `M${n1(x - a + 1.4)} ${n1(y - b)}h${2 * a - 2.8}q1.4 0 1.4 1.4v${n1(2 * b - 2.8)}q0 1.4 -1.4 1.4h${-2 * a + 2.8}q-1.4 0 -1.4 -1.4v${n1(-2 * b + 2.8)}q0 -1.4 1.4 -1.4Z`; gl += `M${n1(x - a + .6)} ${n1(y + b - 1)}V${n1(y - b + .8)}H${n1(x + a - 1)}`; gs += sign(x, n1(y), i * 5 + zi * 3 + (i > 4 ? 1 : 0)); } });
    s += P(gb, g.s, op(.5)) + Sk(gl, g.t, 1) + Sk(gs, c.ink, 1.1, op(.72));
    // the sunk panel
    const pn = "M-29.6 -33L-28.4 -134H28.4L29.6 -33Z"; s += P(pn, U("sp")) + Sk("M-29.6 -33L-28.4 -134H28.4", g.d, 1.8, op(.75)) + Sk("M28.6 -133L29.8 -33H-29.6", "#FFFFFF", 1.4, op(dk ? .45 : .85));
    s += T(.4, -108.4, 8.7, 700, .9, KIND) + Sk("M-21 -102.4H21", c.ink, 1.3, op(.65)) + P("M-3 -102.4L0 -105L3 -102.4L0 -99.8Z", c.jade);
    s += [[1.2, g.t, dk ? .5 : .95], [0, c.ink, 1]].map(([dy, col, a]) => `<text x="0" y="${n1(-63 + dy)}" text-anchor="middle" font-family="Lexend, sans-serif" font-weight="800" fill="${col}"${a < 1 ? ` fill-opacity="${a}"` : ""}><tspan font-size="${NO.length > 2 && NO[0] !== "%" ? 27 : 37}" letter-spacing="-.6">${NO}</tspan></text><text x="0" y="${n1(-92.2 + dy)}" text-anchor="middle" font-family="Lexend, sans-serif" font-weight="800" font-size="8.8" fill="${col}"${a < 1 ? ` fill-opacity="${a}"` : ""}>Nº</text>`).join("");
    s += Sk("M-21 -55.6H21", c.ink, 1.3, op(.65)) + T(.6, -44.4, 9, 700, 1.4, "OF " + OF);
    // the crown: a jade sun
    let ra = ""; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ra += poly([[Math.cos(a - .16) * 7.6, -149 + Math.sin(a - .16) * 7.6], [Math.cos(a) * 12, -149 + Math.sin(a) * 12], [Math.cos(a + .16) * 7.6, -149 + Math.sin(a + .16) * 7.6]]); }
    s += P(ra, g.d, op(.7)) + G(P(ra, g.t), "translate(-.5 -.6)") + P(circ(0, -149, 7.8), g.d) + P(circ(-.3, -149.4, 6.6), g.l) + P(circ(0, -149, 5), g.d) + P(circ(0, -149, 4.3), c.jade) + P("M-3 -151.4A4.3 4.3 0 0 1 1.6 -153L.8 -150.6A2.6 2.6 0 0 0 -1.6 -149.8Z", "#FFFFFF", op(.6)) + Sk("M-34 -139.6H-24V-149.6H-15M34 -139.6H24V-149.6H15", g.d, 1.3, op(.6)) + P(circ(-33, -34, 1.2) + circ(33, -34, 1.2), g.d);
    return s; };

  // ---------- leaves close to us ----------
  // a leaf along a bending midrib: outline points at t (0 root, 1 tip) and v (-1 left edge, 1 right edge)
  const leafMap = (x, y, a, L, wd2, bend, prof) => { const N = 40, c0 = [[x, y]], an = []; let A = a; for (let i = 0; i < N; i++) { A = a + bend * i / N; an.push(A); const q = c0[i]; c0.push([q[0] + Math.cos(A) * L / N, q[1] + Math.sin(A) * L / N]); } an.push(A); return (t, v) => { const f = Math.max(0, Math.min(1, t)) * N, i = Math.min(N - 1, Math.floor(f)), u = f - i, aa = an[i], w = wd2 * prof(t) * v; return [lerp(c0[i][0], c0[i + 1][0], u) - Math.sin(aa) * w, lerp(c0[i][1], c0[i + 1][1], u) + Math.cos(aa) * w]; }; };
  // a banana leaf: long and broad, torn along its veins; light falls on one half, the other turns away
  const bananaLeaf = (x, y, a, L, w, bend, m, sd) => { const r = rng(sd), pr = t => Math.pow(Math.sin(Math.PI * Math.min(1, .06 + t * .94)), .62) * (1 - .1 * t), M2 = leafMap(x, y, a, L, w, bend, pr), half = v => { const o2 = [M2(0, 0)]; let t = .02; const tears = [r(.2, .3), r(.42, .55), r(.66, .78)]; while (t < 1) { const k = tears.findIndex(q => q > t && q <= t + .05); o2.push(M2(t, v)); if (k >= 0) { const q = tears[k], dp = r(.25, .55); o2.push(M2(q, v), M2(q - .035, v * dp), M2(q + .028, v * .98)); t = q + .03; } t += .05; } o2.push(M2(1, 0)); return o2; }, mid = []; for (let t = 1; t >= 0; t -= .08) mid.push(M2(t, 0)); mid.push(M2(0, 0));
    let ve = ""; for (let t = .06; t < .96; t += .045) for (const v of [-1, 1]) { const A = M2(t, v * .06), B = M2(t + .035, v * .9); ve += seg(...A, ...B); }
    return P(pl(half(1).concat(mid), 1), m[1]) + P(pl(half(-1).concat(mid), 1), m[0]) + Sk(ve, m[2], 1.1, op(.5)) + Sk(pl(mid.slice().reverse()), m[3], 3.2) + Sk(pl(mid.slice().reverse()), m[2], 1, op(.6)); };
  // a monstera leaf: a heart cut deep between its ribs
  const monstera = (x, y, a, L, w, m, bend = .3) => { const pr = t => t < .5 ? Math.pow(Math.sin(Math.PI * Math.min(.5, t * .86 + .12)), .7) : Math.sin(Math.PI * (.5 + (t - .5) * .98)), M2 = leafMap(x, y, a, L, w, bend, pr), ribs = [.1, .26, .42, .58, .74, .88], side = v => { let d = ""; const q = (t, u) => PT(...M2(t, v * u)); d += `Q${q(-.02, .9)} ${q(.06, 1)}`; for (let i = 0; i < ribs.length - 1; i++) { const b = ribs[i + 1], n = b - .035; d += `L${q(n - .035, 1.02)}Q${q(n - .005, 1)} ${q(n - .02, .8)}L${q(n - .06, .36)}Q${q(n - .045, .3)} ${q(n - .03, .36)}L${q(n + .02, .8)}Q${q(n + .03, 1)} ${q(n + .06, 1.02)}`; } return d + `Q${q(.96, 1)} ${q(1.02, 0)}`; }, mid = []; for (let t = 0; t <= 1.001; t += .1) mid.push(M2(t, 0)); const back = pl(mid.slice().reverse()).slice(1); let rb = ""; ribs.forEach(t => { for (const v of [-1, 1]) rb += `M${PT(...M2(t * .92, 0))}Q${PT(...M2(t * .96, v * .5))} ${PT(...M2(t + .015, v * .86))}`; });
    const h = v => `M${PT(...M2(0, 0))}${side(v)}L${back}Z`; return P(h(1), m[1]) + P(h(-1), m[0]) + Sk(rb, m[2], 1.5, op(.6)) + Sk(pl(mid), m[3], 2.6); };
  // heliconia: a hanging row of red and gold bracts, one each side in turn
  const heliconia = (x, y, s, flip) => { let d = "", e = "", st = "M0 0C2 -30 6 -60 0 -96"; [[0, -92, 1], [1.4, -80, -1], [3, -68, 1], [3.6, -56, -1], [3.6, -44, 1]].forEach(([u, v, z], i) => { const L = 17 + i * 2.4; d += `M${u} ${v + 6}C${n1(u + z * L * .3)} ${v + 7} ${n1(u + z * L * .8)} ${n1(v - 2)} ${n1(u + z * L)} ${n1(v - 11)}C${n1(u + z * L * .6)} ${n1(v - 7)} ${n1(u + z * L * .2)} ${v - 6} ${u} ${v - 5}Z`; e += `M${n1(u + z * L)} ${n1(v - 11)}C${n1(u + z * L * .6)} ${n1(v - 7)} ${n1(u + z * L * .2)} ${v - 6} ${u} ${v - 5}L${u} ${v - 2.4}C${n1(u + z * L * .3)} ${v - 3} ${n1(u + z * L * .7)} ${n1(v - 5)} ${n1(u + z * L)} ${n1(v - 11)}Z`; }); return G(Sk(st, c.leaf.l, 3.4) + P(d, c.coral) + P(e, dk ? "#C08A3A" : "#FFC64A"), `translate(${x} ${y}) scale(${flip ? -s : s} ${s})`); };
  // a liana hanging into the picture: a rope of stem, heart-shaped leaves on short stalks, an orchid or two
  const liana = (x, len, d, sd) => { const r = rng(sd), sx = y => x + Math.sin(y / 38 + sd) * 4; let st = `M${PT(sx(-10), -10)}`, l1 = "", l2 = "", ri = "", fl = "", fc = ""; for (let y = 14; y <= len; y += 24) st += `Q${PT(sx(y - 12) + r(-2, 2), y - 12)} ${PT(sx(y), y)}`; for (let y = 12, i = 0; y < len; y += r(13, 19), i++) { const z = i % 2 ? 1 : -1, w = r(6, 8.6) * (1 - y / len * .35), a = r(.1, .5), X = sx(y) + z * 3, dx = z * Math.cos(a), q = (u, v) => PT(X + dx * u - v * .3 * z, y + u * Math.sin(a) + v); const lf = `M${q(0, 0)}C${q(w * .1, -w * .9)} ${q(w * 1.2, -w * .7)} ${q(w * 2, w * .5)}C${q(w, w * .9)} ${q(w * .1, w * .9)} ${q(0, 0)}Z`; if (i % 3) l1 += lf; else l2 += lf; ri += `M${q(0, 0)}Q${q(w, w * .02)} ${q(w * 1.8, w * .42)}`; if (i % 5 === 3) { const u = X - z * 7, v = y + 4; for (let k = 0; k < 5; k++) { const b = k / 5 * 6.283 - 1.57; fl += ell(u + Math.cos(b) * 3.4, v + Math.sin(b) * 3.4, 2.5, 2.5); } fc += circ(u, v, 1.6); } }
    return AN("s-sway", Sk(st, c.leaf.d, 2.4) + P(l1, c.leaf.f) + P(l2, c.leaf.l) + Sk(ri, c.leaf.s, .8, op(.7)) + P(fl, dk ? "#B45C96" : "#F07FB4") + P(fc, "#FFD25A"), `--a:1.6deg;animation-delay:${d}s;animation-duration:${n1(r(5, 7))}s`); };

  // ---------- creatures ----------
  // a macaw in flight, facing right: long streaming tail, layered wings (coverts, a bright band, flight feathers), white face, hooked bill
  const macaw = v => { const q = [["#E23B32", "#B52A2A", "#FFC93C", "#2F6FC4", "#234F96"], ["#2E86D0", "#1F62A8", "#2FA9A0", "#1F62A8", "#17467E"]][v].map(z => dk ? mix(z, "#141A3C", .28) : z), bel = v ? (dk ? "#C8973A" : "#FFC83A") : q[0];
    const wing = "M2 -2C-2 -12 -9 -22 -21 -31C-10 -31 1 -27 8 -19C12 -14 13 -7 11 -2Z", band2 = "M-4.6 -10.6C-8.8 -18 -14 -25 -21 -31C-10 -31 1 -27 8 -19C9 -17.6 9.8 -16.2 10.4 -14.8C5 -19 -1 -18 -4.6 -10.6Z", fl2 = "M-9.4 -17.6C-12.6 -22 -16.4 -27 -21 -31C-13 -31 -5 -29 1 -25C-3 -25.6 -7 -23 -9.4 -17.6Z", ln = "M-19 -29.6C-14 -26 -9 -22 -5.6 -17M-14 -30C-8 -26.6 -3 -22 .4 -17.4M-8 -29.8C-2.4 -27 2.4 -22.6 5.4 -18";
    const w = (f, a) => AN("s-cg-wing", P(wing, f[0]) + P(band2, f[1]) + P(fl2, f[2]) + Sk(ln, f[3], .7, op(.6)), a);
    return G(w([q[1], mix(q[2], q[1], .35), q[4], q[4]], "animation-delay:-.22s"), "translate(5 1) rotate(31)") + P("M-6 1C-18 2 -32 6 -50 14C-36 5 -22 -2 -6 -3Z", q[0]) + P("M-6 1.6C-16 3.6 -28 8 -42 16C-30 6 -18 .6 -6 -.6Z", v ? q[1] : q[3]) + P("M-9 -1.6C-2 -6.4 9 -7.4 16 -4.6C21 -2.4 21 2 16.4 3.6C8 6.4 -3 5 -9 .6Z", q[0]) + P("M-5 2.4C1 5 10 5.6 16.4 3.6C19 2.8 20 1 19.8 -.6C14 3 3 3.4 -5 2.4Z", v ? bel : q[1])
      + P("M14.6 -5.2C18 -6.6 22 -5 22.8 -1.8C22 1 18.4 2.4 15.4 1.4C13.6 -.6 13.4 -3.4 14.6 -5.2Z", "#FFF6EC") + (v ? P("M13 -5.4C16 -7.4 20.4 -6.6 22 -4C19 -5 16 -5 14 -3Z", dk ? "#3C7A66" : "#4FAF72") : Sk("M16.6 .2H20.4M16.4 -1H19", "#E8857A", .5)) + P("M21.6 -4.6C26 -4.6 28.4 -1 26.6 3.4C25.6 1.4 24.2 .6 21.8 1Z", v ? "#2A2632" : "#F3E6CE") + P("M21.8 1C23.4 .8 24.8 1.4 25.4 2.6C24 3.6 22.4 3.2 21.4 2Z", "#2A2632") + (v ? "" : P("M26.8 -1.4C27.6 .2 27.5 1.8 26.6 3.4C26 2 25.6 1.4 25 1Z", "#2A2632")) + P(circ(18.6, -2.8, 1.1), "#1E1A26") + P(circ(18.9, -3.1, .4), "#FFFFFF")
      + w([q[0], q[2], q[3], q[4]], ""); };
  // the same birds at rest, on a branch or a ledge (they take off in the finish moment)
  sym("mc0", macaw(0)); sym("mc1", macaw(1));
  const perched = v => { const q = [["#E23B32", "#B52A2A", "#FFC93C", "#2F6FC4"], ["#2E86D0", "#1F62A8", "#2E86D0", "#1F62A8"]][v].map(z => dk ? mix(z, "#141A3C", .28) : z); return P("M-3.4 -2C-6 8 -7 18 -6 27C-3 20 0 10 1.6 0Z", v ? q[1] : q[3]) + P("M-1 -2C-3 8 -3 16 -2.4 22C0 15 2 7 3 0Z", q[0]) + P("M-5 -1C-7.4 -8 -5 -17 0 -21C5 -22 8 -18 7 -11C6.6 -5 4 0 0 1Z", v ? (dk ? "#C8973A" : "#FFC83A") : q[0]) + P("M-5 -1C-7.4 -8 -5 -16 -.6 -17.6C2 -13 1 -5 -3.4 3Z", q[1]) + P("M-6 -6C-5 -10 -3 -12 .4 -12.6C.6 -9 -.6 -6 -2.6 -2.6L-5.4 -2Z", q[2]) + P("M-6 -3.6C-3.6 -5 -1.8 -6 -.4 -8C-.6 -3 -2 1 -4.6 6Z", q[3]) + P(circ(3, -20, 5.2), q[0]) + P("M4 -23C7.4 -23.4 9 -20.4 8 -17.4C5.6 -16.4 3.6 -18 3.4 -20Z", "#FFF6EC") + P("M7.6 -22.4C11 -22 12.2 -18.6 10.4 -15.4C9.6 -17.4 8.6 -18 7.2 -18Z", v ? "#2A2632" : "#F3E6CE") + P("M7.2 -18C8.6 -18 9.4 -17 9.6 -16C8.4 -15.6 7.4 -16.4 7 -17.4Z", "#2A2632") + P(circ(5.6, -20.6, .9), "#1E1A26"); };
  // a blue morpho
  const morpho = (x, y, s, rot, d) => G(AN("s-bob", G(AN("s-cg-flit", P("M0 0C-3 -9 -12 -14 -19 -11C-19 -4 -11 1 0 1ZM0 0C3 -9 12 -14 19 -11C19 -4 11 1 0 1Z", dk ? "#2C5C9E" : "#3A8FE0") + P("M-19 -11C-19 -4 -11 1 0 1L-1 -1.4C-9 -1.6 -14 -5 -15.4 -11.6ZM19 -11C19 -4 11 1 0 1L1 -1.4C9 -1.6 14 -5 15.4 -11.6Z", "#1D2A50") + P("M0 1C-8 2 -13 6 -12 11C-7 13 -1 8 0 1ZM0 1C8 2 13 6 12 11C7 13 1 8 0 1Z", dk ? "#24508C" : "#2C7CCB") + P(circ(-9, 9, 1) + circ(9, 9, 1) + circ(-16.6, -8.4, .7) + circ(16.6, -8.4, .7), "#F4F6FF"), "") + Sk("M0 -4V6", "#1D2A50", 1.5), `rotate(${rot})`), `--b:-9px;animation-duration:${4 + d}s;animation-delay:-${d}s`), `translate(${x} ${y}) scale(${s})`);
  // a great egret, standing in the shallows
  const egret = (x, y, s, f = 1) => G(Sk("M-2 0L-1 -17M4 0L3 -17", dk ? "#23263C" : "#3E3A3C", 1.4) + P("M-15 -13C-12 -23 -2 -29 8 -27C12 -24 10 -18 3 -15.6C-4 -13.6 -10 -13 -15 -13Z", dk ? "#B7BFDC" : "#FFFFFF") + P("M-15 -13C-10 -19 -2 -20 6 -17C2 -15 -8 -13 -15 -13Z", dk ? "#8790B8" : "#E3E6EE") + P("M5 -27C9 -29 11 -33 8 -38C5 -43 6 -49 11 -51C14 -52 17 -50 17 -48C14 -48.6 11.4 -47 11.6 -43.6C12 -40 15 -37 14 -31C13 -27 10 -22 6 -20Z", dk ? "#B7BFDC" : "#FFFFFF") + P("M16.4 -50.4L28 -47.6L16.4 -47.4Z", "#F2B233") + P(circ(14.6, -49.6, .7), "#1E1A26"), `translate(${x} ${y}) scale(${s * f} ${s})`);
  // an iguana, warming itself on the stone
  const iguana = (x, y, s, f = 1) => { const a = dk ? "#4B7A68" : "#7FB84E", b = dk ? "#335A54" : "#558C3C"; return G(P("M-46 -1C-34 -6 -24 -8 -12 -9C-4 -13 8 -13 16 -10C20 -14 26 -14 30 -10.6C31 -8 29 -6 25 -5.6C20 -5 17 -4 12 -3C4 -1 -6 -1 -12 -3C-24 -4 -34 -2 -46 -1Z", a) + P("M-12 -9C-4 -13 8 -13 16 -10C20 -14 26 -14 30 -10.6C24 -11.6 20 -10 16 -8C8 -10 -2 -10 -12 -7.6C-22 -7 -34 -4 -46 -1C-34 -6 -24 -8 -12 -9Z", mix(a, "#FFFFFF", dk ? .12 : .3)) + P("M-24 -7.6l1.4 -2.6l1.8 1.8l1.8 -3l2 2.4l2 -3.4l2 2.6l2.2 -3.6l2 2.4l2.4 -3.4l2 2.6l2.4 -3l2 2.8l2.2 -2.4l1.6 2.6l2 -1.8l1.4 2.6Z", b) + P("M10 -5L16 0H20V-1.4L15 -6ZM-10 -4.6L-15 0H-10L-5 -3ZM22 -6C22.6 -3 25 -2 26 -4L26.6 -6Z", b) + P(circ(24.6, -10, 1.1), "#1E1A26") + Sk("M-34 -4L-33 -1.8M-29 -5.2L-28 -2.4M-40 -2.6L-39.4 -1.4", b, 1.2), `translate(${x} ${y}) scale(${s * f} ${s})`); };
  const cloud = (x, y, s, v = 0) => G(P(["M-84 0C-88 -14 -70 -24 -56 -18C-52 -36 -26 -44 -10 -32C2 -50 38 -48 44 -26C58 -34 84 -22 80 0Z", "M-70 0C-74 -10 -58 -20 -44 -14C-36 -30 -10 -32 0 -20C12 -32 36 -26 38 -12C50 -18 70 -10 66 0Z"][v], c.cloud, op(dk ? .8 : .96)) + P(["M-84 0C-72 -8 -46 -9 -30 -4C-14 -12 20 -12 34 -4C50 -10 72 -8 80 0Z", "M-70 0C-58 -7 -40 -7 -26 -3C-12 -9 14 -9 26 -3C40 -8 58 -7 66 0Z"][v], c.cloudS, op(.9)), `translate(${x} ${y}) scale(${s})`);
  // ripples: thin lens shapes on the water
  const ripple = (x, y, w, h) => `M${PT(x - w, y)}Q${PT(x, y - h)} ${PT(x + w, y)}Q${PT(x, y + h)} ${PT(x - w, y)}Z`;
  // a bridge at an angle to us: a humped deck of paving on corbelled arches, low walls with stepped ends. A: its far end, B: its near end
  const bridge = (A, B, w, y0, y1, wy, n, q = {}) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L, cam2 = t => lerp(y0, y1, t) + (q.hump || 12) * Math.sin(Math.PI * t), at = (t, u, y) => p(A[0] + (B[0] - A[0]) * t + nx * u, y, A[1] + (B[1] - A[1]) * t + ny * u), m = c.path, st = c.stone, T = [...Array(13)].map((_, i) => i / 12); // u: -w/2 is the side we see
    const sL = at(.5, 1, 0)[0] < at(.5, -1, 0)[0] ? 1 : -1, near = q.side || sL, u0 = near * w / 2, u1 = -near * w / 2; let s = "";
    // the shade it throws on the water, broken up by ripples
    s += P([.12, .34, .55, .76, .95].map((t, i) => { const [x, y] = at(t, u0, wy); return ripple(x - 10 - i * 3, y + 4 + i * 2, 26 + i * 6, 2.2 + i * .5); }).join(""), c.wSh, op(.5));
    s += P(pl(T.map(t => at(t, u1, cam2(t) + 7)).concat(T.slice().reverse().map(t => at(t, u1, cam2(t)))), 1), near > 0 ? st.l : st.s) + P(pl(T.map(t => at(t, u0, cam2(t))).concat(T.slice().reverse().map(t => at(t, u1, cam2(t)))), 1), m.a);
    let jo = "", hi = ""; const nn = 18, r = rng(9); for (let i = 1; i < nn; i++) { const t = i / nn, t2 = (i + 1) / nn; jo += seg(...at(t, u0, cam2(t)), ...at(t, u1, cam2(t))); for (let k = 1; k < 4; k++) { const u = lerp(u0, u1, (k + (i % 2) * .5 - .25) / 3.6); jo += seg(...at(t, u, cam2(t)), ...at(Math.min(1, t2), u, cam2(Math.min(1, t2)))); if (r(0, 1) < .16) { const v = lerp(u0, u1, Math.min(1, (k + 1 + (i % 2) * .5 - .25) / 3.6)); hi += poly([at(t, u, cam2(t)), at(t, v, cam2(t)), at(t2, v, cam2(t2)), at(t2, u, cam2(t2))]); } } } s += P(hi, m.t) + Sk(jo, m.j, .9, op(.8));
    // the side we see, with its arches open to the water
    const F = T.map(t => at(t, u0, cam2(t) + 7)).concat(T.slice().reverse().map(t => at(t, u0, wy))); let ar = "", inn = ""; for (let i = 0; i < n; i++) { const a = (i + .16) / n, b = (i + .84) / n, mm = (a + b) / 2, yy = cam2(mm); const q2 = [at(a, u0, wy), at(a, u0, wy + (yy - wy) * .4), at(mm - .03, u0, yy - 3), at(mm + .03, u0, yy - 3), at(b, u0, wy + (yy - wy) * .4), at(b, u0, wy)]; ar += pl(q2.slice().reverse(), 1); inn += pl(q2, 1); }
    s += P(inn, st.d) + P(pl(F, 1) + ar, near > 0 ? mix(st.f, st.s, .25) : st.s, `fill-rule="evenodd"`) + P(pl(T.map(t => at(t, u0, cam2(t) + 1.6)).concat(T.slice().reverse().map(t => at(t, u0, cam2(t) - 1))), 1), c.gold.f) + P(pl(T.map(t => at(t, u0, cam2(t) + 7)).concat(T.slice().reverse().map(t => at(t, u0 - near * 4, cam2(t) + 7))), 1), st.t) + P(pl(T.map(t => at(t, u1, cam2(t) + 7)).concat(T.slice().reverse().map(t => at(t, u1 + near * 3, cam2(t) + 7))), 1), st.t) + P([[u0, -4], [u1, 3]].map(([u, v]) => pl([at(1, u, cam2(1) + 7), at(1, u + near * v, cam2(1) + 7), at(1, u + near * v, cam2(1)), at(1, u, cam2(1))], 1)).join(""), st.f);
    let vj = ""; for (let i = 0; i < n; i++) { const a = i / n; if (i) vj += seg(...at(a, u0, wy), ...at(a, u0, cam2(a))); [.3, .7].forEach(k => { const t = (i + k) / n; vj += seg(...at(t, u0, cam2(t) + 2), ...at(t, u0, cam2(t) + 6.6)); }); } s += Sk(vj, st.s, 1, op(.8));
    if (q.t0) for (let i = 0; i < 3; i++) { const e = [0, 1, 2, 3, 4].map(j => (i * 4 + j) / 12); s += glowUp(when(lerp(q.t0, q.t1, i / 3)), pl(e.map(t => at(t, u0 * .92, cam2(t))).concat(e.slice().reverse().map(t => at(t, u1 * .92, cam2(t)))), 1), 7); LT.roads.push([...at(e[2], 0, cam2(e[2])), when(lerp(q.t0, q.t1, i / 3))]); }
    LT.bridge = {at, cam: cam2, w}; return s; };
  const bridgePosts = (list, D0, D1, ls) => { const B = LT.bridge; list.forEach(([t, u]) => { const q = B.at(t, u * B.w, B.cam(t)), k = V.k / V.z(lerp(D0, D1, t)), st = c.stone; add(G(P("M-5 3V-11H5V3Z", st.f) + P("M-5 3V-11H-2.4V3Z", st.l) + P("M2.2 3V-11H5V3Z", st.s) + P("M-6.6 -11H6.6V-13.8H-6.6Z", st.t) + P("M-5 -11H5V-10H-5Z", st.d, op(.35)), `translate(${n1(q[0])} ${n1(q[1])}) scale(${+k.toFixed(3)})`)); const ly = q[1] - 13.6 * k; const o = [q[0], ly, k * ls, 1, LT.occ.length]; LT.lamps.push(o); add(use(id + "lm" + (lampN++ % 3), q[0], ly, k * ls), mark(o)); }); };

  // ================================ the pictures ================================
  let b = "";
  const add = (...a) => { a.forEach(x => { b += x; }); }; let FIN = null;
  const Wp = tall ? 650 : W, Hp = tall ? 844 : H, X0 = tall ? -130 : 0;
  // ---------- sky ----------
  const sky = (sx, sy, sr, rays) => { add(`<rect x="${X0}" width="${Wp}" height="${Hp}" fill="${U("sky")}"/>`); if (dk) { const r = rng(77); let a = "", e = ""; for (let i = 0; i < (tall ? 90 : 130); i++) { const x = X0 + r(0, Wp), y = r(0, V.hz + 20) * r(.3, 1), z = r(.5, 1.4); if (Math.hypot(x - sx, y - sy) < sr * 1.5) continue; if (i % 4) a += circ(x, y, z); else e += circ(x, y, z + .3); } add(P(a, c.star, op(.7)), AN("s-glow", P(e, c.star), "--lo:.35;animation-duration:5s")); }
    add(`<circle cx="${sx}" cy="${sy}" r="${n1(sr * (dk ? 3.4 : 4.2))}" fill="${U("sung")}"/>`);
    let A = "", B = ""; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2 + (i % 3) * .05, w = [.05, .028, .038][i % 3], L = sr * [3.7, 2.9, 3.3][i % 3], q = (u, l) => [sx + Math.cos(u) * l, sy + Math.sin(u) * l]; (i % 2 ? (A += poly([q(a - w * .6, sr * 1.24), q(a - w, L), q(a + w, L), q(a + w * .6, sr * 1.24)])) : (B += poly([q(a - w * .6, sr * 1.24), q(a - w, L), q(a + w, L), q(a + w * .6, sr * 1.24)]))); }
    def(rad(id + "ray", [[0, dk ? "#FFE2A0" : "#FFFFFF", dk ? .2 : .75], [1, dk ? "#FFE2A0" : "#FFF6D0", 0]], ` gradientUnits="userSpaceOnUse" cx="${sx}" cy="${sy}" r="${n1(sr * 3.6)}"`));
    if (!dk) add(AN("s-glow", P(A, U("ray")), "--lo:.35;animation-duration:9s"), AN("s-glow", P(B, U("ray")), "--lo:.45;animation-duration:9s;animation-delay:-4.5s"));
    if (dk) { def(rad(id + "mn", [[0, "#FFF8E2"], [.7, "#FFEFC8"], [1, "#F5D79A"]], ` cx=".4" cy=".38" r=".66"`)); add(P(circ(sx, sy, sr * 1.13), "#FFE6B0", op(.14)), P(circ(sx, sy, sr), U("mn")), P(ell(sx - sr * .3, sy - sr * .3, sr * .24, sr * .17) + ell(sx + sr * .2, sy - sr * .52, sr * .13, sr * .09) + ell(sx - sr * .52, sy + sr * .16, sr * .14, sr * .2) + ell(sx + sr * .46, sy + sr * .04, sr * .2, sr * .26) + ell(sx - sr * .1, sy + sr * .5, sr * .26, sr * .13), "#E2BE84", op(.32)), P(circ(sx + sr * .3, sy - sr * .16, sr * .06) + circ(sx - sr * .18, sy + sr * .1, sr * .07) + circ(sx + sr * .16, sy + sr * .66, sr * .05), "#E2BE84", op(.45))); }
    else add(P(circ(sx, sy, sr * 1.2), "#FFFFFF", op(.35)), P(circ(sx, sy, sr), c.sun), P(circ(sx, sy, sr * .84), "#FFFFFF", op(.55))); };
  // ranges of hills, the nearer ones thick with trees
  const range = (y, amp, sd, col, tr, x0 = X0 - 10, x1 = X0 + Wp + 10) => { const r = rng(sd), pts = [], a = r(0, 6), bb = r(0, 6); for (let x = x0; x <= x1; x += tr ? 16 : 26) pts.push([x, y - Math.sin(x / 150 + a) * amp - Math.sin(x / 61 + bb) * amp * .4 - (tr ? r(0, 5) : 0)]); let d = `M${PT(x0, Hp)}L${PT(pts[0][0], pts[0][1])}`; for (let i = 1; i < pts.length; i++) { const q = pts[i], o2 = pts[i - 1]; d += tr ? `A${n1(r(8.4, 11.4))} ${n1(r(8, 10))} 0 0 1 ${PT(q[0], q[1])}` : `Q${PT(o2[0] + 13, o2[1] + (i % 2 ? -4 : 3))} ${PT(q[0], q[1])}`; } add(P(d + `V${Hp}Z`, col)); return x => { const i = Math.max(0, Math.min(pts.length - 2, Math.floor((x - x0) / (tr ? 16 : 26)))); return pts[i][1]; }; };
  const mist = (y, h, a) => { const n = "mi" + Math.round(y); def(lin(id + n, [[0, c.mist, 0], [.5, c.mist, a], [1, c.mist, 0]])); add(`<rect x="${X0}" y="${n1(y - h / 2)}" width="${Wp}" height="${h}" fill="${U(n)}"/>`); };
  // the roof comb of some other temple, far off above the trees
  const farTemple = (x, y, s) => add(G(P("M-17 0L-9 -26H-7V-32H7V-26H9L17 0Z", mix(c.m2, c.gold.l, dk ? .14 : .42)) + P("M2 0L1 -26H7V-32H7V-26H9L17 0Z", mix(c.m2, c.gold.s, dk ? .1 : .3)) + P("M-6 -32V-42H-4V-46H4V-42H6V-32Z", mix(c.m2, c.gold.l, dk ? .2 : .5)), `translate(${x} ${n1(y)}) scale(${s})`));
  // big leaves close to us in the lower corners, whole, growing up out of the frame's foot
  const corner = f => { const A = [c.leaf.l, c.leaf.f, c.leaf.s, c.leaf.h], B = [c.leaf.f, c.leaf.s, c.leaf.d, c.leaf.l]; if (f === 0) { add(AN("s-swayb", bananaLeaf(66, 830, -1.42, 178, 27, .62, B, 6), "--a:1.2deg;animation-duration:7s"), AN("s-swayb", monstera(232, 838, -1.5, 100, 44, B, .5), "--a:1.4deg;animation-duration:6.4s;animation-delay:-2s"), "", AN("s-swayb", monstera(150, 846, -1.75, 128, 60, A, .35), "--a:1.4deg;animation-duration:5.6s"), bananaLeaf(30, 836, -.95, 140, 26, .9, A, 4), heliconia(208, 838, 1.06));
      add(AN("s-swayb", bananaLeaf(1268, 836, -1.75, 170, 28, -.6, B, 9), "--a:1.2deg;animation-duration:7.4s"), monstera(1236, 842, -1.75, 96, 42, A, -.4)); }
    else { add(liana(14, 168, 0, 3), liana(-40, 210, -1, 6), liana(374, 142, -2, 5), liana(440, 190, -1.4, 8)); add(AN("s-swayb", bananaLeaf(396, 852, -2.0, 150, 24, -.5, B, 9), "--a:1.2deg;animation-duration:7.4s"), heliconia(352, 850, .95, 1), monstera(388, 862, -2.1, 104, 46, A, -.3), AN("s-swayb", bananaLeaf(-14, 858, -1.2, 110, 24, .8, B, 6), "--a:1.2deg;animation-duration:7s"), monstera(40, 868, -1.3, 92, 42, A, .4), monstera(118, 884, -1.5, 84, 40, B, .3)); } };
  // by night: the light of every lamp, fire and doorway, in the air and on the ground
  const night = () => { LT.lamps = LT.lamps.filter(([x, y, k, , n]) => seen(x, y - 26 * k, n)); LT.doors = LT.doors.filter(([x, y, , h, n]) => seen(x, y - h * .6, n)); if (!dk) return; def(`<g id="${id}gl">${halo(0, -27, 26, .62)}${pool(0, 1, 46, 11, .85)}</g><g id="${id}gh">${halo(0, -27, 32, .7)}</g>`); let a = "", bb = "", d = ""; LT.lamps.forEach(([x, y, k, w], i) => { const u = use(id + (w ? "gh" : "gl"), x, y, k); if (i % 2) a += u; else bb += u; }); LT.doors.forEach(([x, y, w, h]) => { d += pool(x, y + 1.5, w * 1.7, Math.max(2.2, w * .42), .9) + halo(x, y - h * .4, Math.max(w, h) * 1.1, .42); }); LT.bowls.forEach(([x, y, k]) => { d += halo(x, y - 27 * k, 26 * k, .8); });
    add(d, AN("s-glow", a, "--lo:.78;animation-duration:3.4s"), AN("s-glow", bb, "--lo:.8;animation-duration:4.3s;animation-delay:-1.7s")); LT.fires.forEach(([x, y, s], i) => add(AN("s-glow", halo(x, y - 32 * s, 52 * s, .8) + pool(x, y + 1, 84 * s, 17 * s, .95), `--lo:.76;animation-duration:${2.6 + i * .5}s`))); };
  // a terrace of the hill the city climbs: its retaining wall with a pale coping, and the ground on top of it
  const terrace = (x0, x1, y0, y1, D, D1, sd, green = 1, hide = [0, 0]) => { const m = far(c.stone, D), r = rng(sd), k = V.s(D); let s = P(poly([p(x0, y1, D), p(x1, y1, D), p(x1, y1, D1), p(x0, y1, D1)]), hz(green ? c.lawn : c.earth, D)); const A = p(x0, y0, D), B = p(x1, y1, D), h = A[1] - B[1]; s += P(rect(A[0], B[1], B[0] - A[0], h), m.f) + P(rect(A[0], B[1] + 2.4 * k, B[0] - A[0], 2.6 * k), m.s, op(.55)); let j = ""; for (let y = B[1] + 8 * k; y < A[1] - 2; y += 8 * k) for (let x = A[0] + r(4, 24); x < B[0]; x += r(24, 60)) { const l = r(5, 14); if (x < hide[0] || x > hide[1]) j += `M${PT(x, y)}h${n1(l)}`; } s += Sk(j, m.s, .9, op(.8)) + P(rect(A[0], B[1] - .8 * k, B[0] - A[0], 3.2 * k), m.t) + P(rect(A[0], A[1] - 2, B[0] - A[0], 2), m.s, op(.5)); return s; };
  // plants along the foot or the top of a wall
  const hedge = (x0, x1, y, D, n, sd, s0 = .8) => { const r = rng(sd); let s = ""; for (let i = 0; i < n; i++) s += plant(["bu", "bf", "tu", "bu"][Math.floor(r(0, 3.99))], lerp(x0, x1, (i + r(.2, .8)) / n), y, D + r(-4, 4), s0 * r(.75, 1.2)); return s; };
  // the paved lane along a terrace, with its lamps
  const lane = (x0, x1, y, D, w, sd, t0, t1, lamps = [], o) => { const s = road([[x0, D], [(x0 + x1) / 2, D], [x1, D]], y, w, {seed: sd, t0, t1, st: 16 / Math.min(1, V.s(D) * 1.2), up: 1.5, o}); return s + lamps.map(x => lamp(x, y, D + w * .5 + 3)).join(""); };

  // the cliff with everything that grows on it: forest along the top, lianas down its face, ferns on the ledges
  const cliffAt = (x, y, q) => { ["lamps", "doors"].forEach(k => { LT[k] = LT[k].filter(l => l[0] < x - (k === "doors" ? 186 : 160) * q); }); const at = (u, v) => [x + u * q, y + v * q]; const back = [[-120, -96, 1.2, 1], [-88, -122, 1.5, 0], [-44, -140, 1.7, 2], [8, -150, 1.9, 1], [60, -146, 1.6, 0], [104, -158, 1.9, 2], [152, -156, 1.7, 1], [200, -152, 1.9, 0], [244, -158, 1.7, 2]];
    let pa = use(id + "pa2", ...at(-66, -84), .95 * q) + use(id + "pa0", ...at(128, -112), 1.1 * q); const bt = back.map(([u, v, z, i]) => tree(...at(u, v), z * q, i)).join("");
    add(pa, bt, G(cliff(), `translate(${x} ${y}) scale(${q})`));
    [[-134, -78, 1.05, 2], [-104, -104, .95, 1], [-76, -112, .7, 0], [-34, -128, .85, 1], [2, -126, .62, 2], [38, -130, .9, 0], [82, -132, 1.1, 1], [118, -138, .8, 2], [150, -132, 1.15, 0], [196, -132, .95, 1], [236, -136, 1.2, 2]].forEach(([u, v, z, i]) => add(tree(...at(u, v), z * q, i)));
    [[-126, -64, 118, 2], [-98, -88, 60, 6], [104, -116, 74, 4], [132, -118, 170, 9], [166, -112, 96, 5]].forEach(([u, v, L, sd]) => add(G(liana(0, L, -sd * .7, sd), `translate(${at(u, v).map(n1).join(" ")}) scale(${q})`)));
    [["tu", -150, 112, 1], ["bu", -140, 118, .8], ["bf", 142, 162, 1], ["tu", 160, 160, 1.2], ["bu", -116, 200, 1], ["tu", -124, 203, 1.1], ["bf", 118, 199, .9], ["tu", 128, 202, 1], ["bu", -160, 238, 1.2], ["tu", 208, 30, 1], ["bu", 226, 192, 1.1], ["tu", -82, 118, .8], ["bu", -76, 286, 1.2], ["tu", 116, 272, 1.3], ["bu", 128, 278, 1.1], ["bf", -130, 288, 1.2]].forEach(([n, u, v, z]) => add(use(id + n, ...at(u, v), z * q))); };
  // where the falls meet the pool: rocks, foam in two rows and a drift of mist
  const fallsFoot = (x, y, q, in1 = 0) => { [[-112 + in1, 5, 20, 11], [-84, 10, 13, 7], [118, 7, 27, 12], [92, 15, 13, 6], [6, 6, 9, 6]].forEach(([u, v, w, h]) => { const X = x + u * q, Y = y + v * q; w *= q; h *= q; add(P(`M${PT(X - w, Y + 3)}L${PT(X - w * .8, Y - h * .5)}L${PT(X - w * .2, Y - h)}L${PT(X + w * .5, Y - h * .8)}L${PT(X + w, Y + 3)}Z`, c.cliff.s), P(`M${PT(X - w, Y + 3)}L${PT(X - w * .8, Y - h * .5)}L${PT(X - w * .2, Y - h)}L${PT(X + w * .1, Y - h * .5)}L${PT(X - w * .3, Y + 3)}Z`, c.cliff.l)); });
    add(G(foam(-70, -1, 62, 7) + foam(-23, 3, 58, 8) + foam(24, 3, 58, 9) + foam(70, -1, 62, 10), `translate(${x} ${y}) scale(${q})`)); def(rad(id + "ms", [[0, dk ? "#FFE9B8" : "#FFFDF0", dk ? .5 : .8], [1, dk ? "#FFE0A0" : "#FFF6D8", 0]])); add(AN("s-glow", `<ellipse cx="${x}" cy="${n1(y - 14 * q)}" rx="${n1(128 * q)}" ry="${n1(34 * q)}" fill="${U("ms")}"/>`, "--lo:.6;animation-duration:7s")); };
  // the near bank: grass along its lip, tufts and small flowers thinning out toward us, stones at the water's edge
  const nearBank = near => { const r = rng(33), ey = x => { for (let k = 1; k < near.length; k++) if (x <= near[k][0]) { const [a, u] = near[k - 1], [e, v] = near[k]; return u + (v - u) * (x - a) / (e - a); } return near[near.length - 1][1]; }; let bl = "", st = "", sh = "", pt = "", fl = ""; const x1 = near[near.length - 1][0], onRoad = (x, y) => tall ? x > 142 + Math.max(0, y - 690) * .1 && x < 262 + Math.max(0, y - 630) * .42 || (y > 676 && x > 280 && y < 720) || (y > 722 && x < 180 && y < 806) : x > 756 + (y - 740) * .9 && x < 880 + (y - 740) * 1.9 || (x > 870 && x < 1108 && y > 752);
    for (let x = near[0][0]; x < x1; x += r(17, 34)) { if (onRoad(x, ey(x) + 6)) continue; bl += blades(x, ey(x) + 3, 3, r(6, 13), 1, r); if (r(0, 1) < .2) { const w = r(5, 10), y = ey(x) + 2; st += `M${PT(x - w, y + 2)}Q${PT(x - w * .9, y - w * .6)} ${PT(x - w * .1, y - w * .62)}Q${PT(x + w * .9, y - w * .5)} ${PT(x + w, y + 2)}Z`; sh += ell(x - w * .3, y - w * .34, w * .4, w * .13); } }
    for (let i = 0; i < 20; i++) { const x = r(near[0][0], x1), y = lerp(ey(x) + 12, tall ? 840 : 796, Math.pow(r(0, 1), .8)); if (onRoad(x, y)) continue; pt += blades(x, y, 3, r(5, 9), .8, r); if (i % 4 === 0) fl += [0, 1, 2].map(k => circ(x + 6 + k * 5, y - 3 - (k % 2) * 3, 1.3)).join(""); }
    add(P(st, dk ? "#4A5478" : "#C9BE9C"), P(sh, "#FFFFFF", op(dk ? .15 : .5)), P(bl, c.leaf.l), P(pt, c.leaf.l, op(.75)), P(fl, dk ? "#C9A24C" : "#FFD95E")); };
  // a floor of paving along the water, lit in the finish from one end to the other, and the line of kerb stones along a paved edge
  const quay = (x0, x1, t, d0 = -119, d1 = -33, rows = 4) => pave(x0, x1, 0, d0, d1, {rows, sw: 34, seed: 41, lit: [...Array(7)].map((_, i) => [when(t + i * .16), lerp(x0, x1, i / 7), lerp(x0, x1, (i + 1) / 7)])}), curb = (x0, x1, d) => P(poly([p(x0, 0, d), p(x1, 0, d), p(x1, 0, d + 4), p(x0, 0, d + 4)]), c.path.k) + P(poly([p(x0, 0, d + 4), p(x1, 0, d + 4), p(x1, 0, d + 5), p(x0, 0, d + 5)]), c.path.s, op(.6));
  // ---------- the rest of the city, far off ----------
  // Y, D: ground height and front depth of each terrace, SX: where the stair up to it is, FD: how far off its colours look
  const farCity = (FD, Y, D, SX) => {
    const fm = far(c.stone, FD), fg = far(c.gold, FD), ft = far(c.thatch, FD), fp = far(c.path, FD), dn = dk ? c.win : hz(c.door, FD), dw = dk ? 1 : .75, way = (w, l) => P(poly([[-w, -.5], [w, -.5], [w * 1.15, l], [-w * 1.15, l]]), fp.a);
    // the far buildings, drawn once each and used many times; every one has its own path down to the lane in front of it
    sym("fa", way(5, 15) + P(poly([[30, 0], [30, -26], [40, -28], [40, -4]]), fm.s) + P(rect(-30, -26, 60, 26), mix(fm.f, fm.t, .4)) + P(rect(-6, -18, 12, 18) + rect(-22, -18, 6, 7) + rect(16, -18, 6, 7), dn, op(dw)) + P("M36 -23L18 -56L47 -26Z", ft.s) + P("M-37 -23L-18 -56H18L36 -23Z", ft.f) + P("M-37 -23L-18 -56H-9L-19 -23Z", ft.l) + P(rect(-20, -58.4, 40, 3.4), fg.f));
    sym("fb", way(6, 15) + P(poly([[34, 0], [34, -32], [46, -34], [46, -5]]), fm.s) + P(rect(-34, -32, 68, 32), fm.f) + P(rect(-36, -35, 72, 4), fm.t) + P(poly([[16, -35], [16, -56], [25, -57.6], [25, -37]]), fm.s) + P(rect(-22, -56, 38, 21), fm.f) + P(rect(-24, -59, 42, 4), fg.l) + P(rect(-6, -20, 12, 20) + rect(-24, -21, 7, 8) + rect(17, -21, 7, 8) + rect(-14, -50, 7, 8) + rect(1, -50, 7, 8), dn, op(dw)));
    sym("fc", way(12, 13) + P(poly([[74, 0], [74, -8], [90, -11], [90, -4]]) + poly([[66, -8], [66, -50], [80, -52], [80, -12]]), fm.s) + P(rect(-74, -8, 148, 8), fm.l) + P(rect(-14, -8, 28, 8), fm.t) + Sk("M-14 -2.4H14M-14 -5.4H14", fm.s, 1.3) + P(rect(-66, -50, 132, 42), fm.f) + P([-48, -24, 0, 24, 48].map(x => rect(x - 6, -29, 12, 21)).join(""), dn, op(dw)) + P(rect(-66, -47, 132, 11), hz(c.teal, 1100)) + P([...Array(11)].map((_, i) => rect(-62 + i * 11.6, -44.4, 6.4, 6)).join(""), fg.l) + P(rect(-69, -53, 138, 4), fg.f) + P("M-34 -53V-66H-24V-76H24V-66H34V-53Z", fg.l) + P([-20, -8, 4, 16].map(x => rect(x - 2, -70, 6, 9)).join(""), fm.s));
    sym("fd", way(8, 13) + [0, 1, 2, 3].map(i => { const a = 56 - i * 11, y = -i * 21; return P(poly([[a, y], [a - 3, y - 21], [a + 11 - i * 2, y - 23], [a + 15 - i * 2, y - 3]]), fm.s) + P(poly([[-a, y], [-a + 3, y - 21], [a - 3, y - 21], [a, y]]), i % 2 ? fm.l : fm.f) + P(rect(-a + 1, y - 22.4, 2 * a - 2, 3), fm.t); }).join("") + P("M-9 0L-6 -84H6L9 0Z", fm.t) + Sk([...Array(12)].map((_, i) => `M${n1(-8.6 + i * .24)} ${-4 - i * 7}H${n1(8.6 - i * .24)}`).join(""), fm.s, 1.4) + P(rect(-17, -106, 34, 22), fm.f) + P(rect(-5, -99, 10, 15), dn, op(dw)) + P(rect(-20, -109, 40, 4), fg.f) + P("M-13 -109V-120H-7V-128H7V-120H13V-109Z", fg.l));
    // a far terrace: its wall, its lane, and what stands along it [what, X, size]
    LT.far = [];
    const farT = (j, x0, x1, hide, t0, list, ways) => { const y = Y[j], ln = D[j] + 44, k = V.s(ln + 30); add(terrace(x0, x1, Y[j - 1], y, D[j], D[j + 1], 40 + j, 1, hide), road([[x0, ln], [(x0 + x1) / 2, ln], [x1, ln]], y, 46, {o: SX[j], seed: 60 + j, st: 46, up: 1, t0, t1: t0 + .8}), ways ? ways() : "");
      list.forEach(([w, X, z = 1]) => { const [u, v] = p(X, y, ln + 34); if (/^\d/.test(w)) add(tree(u, v, k * 1.15 * z, +w[0], 1)); else { add(use(id + w, u, v, X > 0 ? -k * z : k * z, k * z)); const h = {fa: [6, 18, 0], fb: [6, 20, 0], fc: [30, 21, 8], fd: [5, 15, 84]}[w]; const o = [u, v - h[2] * k * z, h[0] * k * z, h[1] * k * z, LT.occ.length, t0 + .3 + Math.abs(X - SX[j]) / (x1 - x0) * .7]; LT.far.push(o); add(mark(o)); } }); };
    // where a stair of n steps meets the ground below it. A stair is drawn after that ground and the street that leads to it (which runs on
    // under its first step), so all its steps show and no grass comes between them
    const foot = (j, n) => D[j] - n * 2.6;
    const stairAt = (j, w, n, t) => { const x = SX[j], d = D[j] - n * 2.6, q = p(x, (Y[j - 1] + Y[j]) / 2, d); LT.roads.push([...q, when(t)]); return flight(x, Y[j - 1], Y[j], d, w, n, far(c.stone, D[j]), 2.6, 5) + glowUp(when(t), poly([p(x - w / 2, Y[j - 1], d), p(x + w / 2, Y[j - 1], d), p(x + w / 2, Y[j], D[j]), p(x - w / 2, Y[j], D[j])]), 3); };
    return {farT, foot, stairAt}; };
  const wide = () => { const PX = 322;
    sky(330, 178, 92);
    add(AN("s-cloudx", cloud(1010, 128, 1.05, 0), "animation-duration:38s"), AN("s-cloudx", cloud(690, 214, .62, 1), "animation-duration:52s;animation-delay:-20s"), AN("s-cloudx", cloud(128, 84, .8, 1), "animation-duration:46s;animation-delay:-9s"));
    // ---------- the hills, and mist in the valleys ----------
    range(334, 22, 5, c.m1, 0); mist(352, 70, .5); const fy = range(368, 13, 12, c.m2, 1, 400); farTemple(604, fy(604) + 10, .62); farTemple(884, fy(884) + 8, .5); mist(392, 60, dk ? .32 : .55); range(396, 9, 23, c.m3, 1);
    // ---------- the city: it climbs the whole valley side behind the pyramid and comes out again on its left ----------
    // terraces: [ground height, front depth]; the great street climbs the near ones by a stair at each, a second one the far ones
    const Y = [0, 17, 41, 70, 104, 138, 172, 204], D = [-120, 62, 262, 520, 840, 1240, 1700, 2250, 2900], SX = [0, -58, -37, -20, -12, -392, -560, -752];
    add(P("M-20 660V366C60 360 130 354 220 353C330 352 450 356 540 366C600 372 650 384 700 398C740 408 780 404 830 398C890 392 950 400 1000 408V660Z", hz(c.lawn, 1500)));
    const {farT, foot, stairAt} = farCity(1500, Y, D, SX);
    for (let i = 0; i < 15; i++) add(tree(i * 38 + (i % 3) * 9, 361 + Math.abs(i - 6) * .9, .46 + (i % 3) * .07, i, 1));
    farT(7, -2560, -470, [250, 420], 5.5, [["fa", -2360], ["1", -2300, .9], ["fb", -2205], ["fa", -2110, .94], ["2", -2040], ["fd", -1960, .9], ["fa", -1850], ["0", -1790, .8], ["fa", -1180, .96], ["fb", -1080], ["2", -1015, .8], ["fa", -930], ["fd", -845, .84], ["fa", -650, .94], ["1", -590, .9], ["0", -500, 1.1], ["2", -455, 1.2]]);
    mist(372, 40, dk ? .2 : .34);
    farT(6, -2120, -330, [230, 440], 5.2, [["1", -2050], ["fb", -1980], ["fa", -1880, 1.04], ["fc", -1745, .92], ["2", -1650, .9], ["fa", -1590], ["fb", -1490, .94], ["0", -950, .9], ["fc", -845, .9], ["fa", -725], ["1", -660, .8], ["fa", -470, 1.04], ["2", -400, .9], ["1", -352, 1.15], ["0", -310, 1.2], ["2", -262, 1]], () => street(-560, -752, Y[6], D[6], D[6] + 70, foot(7, 5) + 1, 40, 72, 5.1, 5.4) + stairAt(7, 44, 5, 5.4));
    farT(5, -1760, -150, [200, 470], 4.9, [["2", -1700], ["fa", -1625], ["fd", -1520, .96], ["1", -1440, .9], ["fc", -1330, .94], ["fa", -1215, 1.04], ["fa", -740], ["0", -690, .8], ["fb", -625, 1.02], ["fa", -520], ["fc", -262, .82], ["1", -168, 1], ["0", -132, 1.15], ["2", -96, .9]], () => street(-392, -560, Y[5], D[5], D[5] + 70, foot(6, 6) + 1, 42, 73, 4.8, 5.1) + stairAt(6, 46, 6, 5.1));
    mist(414, 46, dk ? .16 : .26);
    for (let i = 0; i < 6; i++) add(tree(822 + i * 25 + (i % 3) * 5, 424 - (i % 4) * 3, .62 + (i % 3) * .1, i, 1));
    // the top of the near city: a temple at the end of the street, houses and a palace along the lane, which runs on behind the pyramid
    const walk = (j, w, ln, lw, t) => cross(SX[j], Y[j], ln, w, lw), rim = (j, x0, x1, w, sd, D0) => { const a = SX[j] - w / 2 - 20, e = SX[j] + w / 2 + 20, d = D0 || D[j] + 6, k = 27; return hedge(x0, a, Y[j], d, Math.round((a - x0) / k), sd) + hedge(e, x1, Y[j], d, Math.round((x1 - e) / k), sd + 1) + lamp(a + 9, Y[j], D[j] + 3) + lamp(e - 9, Y[j], D[j] + 3); };
    { const y = Y[4], ln = 885, lw = 44, e = ln + lw / 2 - 3.6; add(terrace(-1500, 260, Y[3], y, D[4], D[5], 3, 1, [205, 490]), lane(-1490, 250, y, ln, lw, 31, 4.4, 5.4, [], SX[4]));
      add(street(SX[4], SX[4], y, D[4], 910, 1001, 46, 21, 4, 4.4), walk(4, 46, ln, lw), street(-306, SX[5], y, e, e + 40, foot(5, 6) + 1, 40, 74, 4.6, 4.8), stairAt(5, 44, 6, 4.8));
      add(spur(-196, y, e, 951, 16), spur(156, y, e, 936, 30), spur(-420, y, e, 951, 16), spur(-520, y, e, 946, 16), spur(-1290, y, e, 936, 32), spur(-1420, y, e, 951, 16), spur(-1196, y, e, 951, 16));
      add([-1455, -1350, -1236, -470, -368, -254, -140, 60, 222].map(x => lamp(x, y, e + 7)).join(""));
      add(tree(...p(-350, y, 1090), .62, 1, 1), tree(...p(-246, y, 1060), .7, 0, 1), temple(-12, y, 1010, 176, 3, 22, {T: 1}), house(-196, y, 960, 74, 28), tree(...p(-128, y, 1010), .5, 2, 1), palace(156, y, 960, 124, 40, {doors: 3, band: "disc", comb: .56, cn: 4}), tree(...p(250, y, 950), .7, 2, 1));
      add(house(-520, y, 955, 78, 29, {rh: 31}), house(-420, y, 960, 70, 27), tree(...p(-1360, y, 1010), .62, 0, 1), palace(-1290, y, 960, 128, 40, {doors: 3, band: "fret", comb: .5, cn: 4, T: 1}), house(-1420, y, 960, 76, 28), house(-1196, y, 960, 74, 28), rim(4, -300, 240, 46, 5, 846), hedge(-590, -330, y, 846, 7, 8), hedge(-1480, -1150, y, 846, 8, 9)); }
    // the third: the round observatory, a palace, houses
    { const y = Y[3], ln = 575, lw = 48, e = ln + lw / 2 - 3.8; add(terrace(-1330, 235, Y[2], y, D[3], D[4], 8, 1, [178, 520]), lane(-1320, 230, y, ln, lw, 33, 3.6, 4.6, [], SX[3]), street(SX[3], SX[4], y, D[3], 606, foot(4, 8) + 1, 48, 22, 3.4, 3.9), walk(3, 48, ln, lw), stairAt(4, 46, 8, 3.95));
      add(spur(-214, y, e, 636, 36), spur(-94, y, e, 661, 15), spur(134, y, e, 622, 25), spur(-378, y, e, 661, 15), spur(-1102, y, e, 661, 15), spur(-1224, y, e, 666, 22));
      add([-1262, -1160, -1050, -330, -134, -50, 78, 192].map(x => lamp(x, y, e + 7)).join(""));
      add(tree(...p(-306, y, 740), .8, 1, 1), tree(...p(-1170, y, 740), .8, 0, 1), palace(-214, y, 660, 150, 44, {doors: 5, band: "lattice", comb: .5, cn: 5, bg: c.coral}), house(-378, y, 670, 74, 28), house(-94, y, 670, 66, 27), palm(-130, y, 730, 0, 1.1), observatory(134, y, 636, 36), palm(56, y, 720, 2, .95), palm(222, y, 640, 0, 1));
      add(temple(-1224, y, 678, 112, 2, 19, {sb: 12, dp: 66}), house(-1102, y, 670, 76, 29), palm(-1052, y, 690, 2, 1), rim(3, -420, 230, 48, 15), hedge(-1310, -1020, y, 526, 9, 17)); }
    // the second: the tall tower, a house, the colonnade
    { const y = Y[2], ln = 316, lw = 50, e = ln + lw / 2 - 4; add(terrace(-1130, 210, Y[1], y, D[2], D[3], 13, 1, [140, 540]), lane(-1120, 205, y, ln, lw, 35, 2.9, 3.9, [], SX[2]), street(SX[2], SX[3], y, D[2], 350, foot(3, 8) + 1, 50, 23, 2.7, 3.3), walk(2, 50, ln, lw), stairAt(3, 48, 8, 3.35));
      add(spur(-212, y, e, 385, 18), spur(-122, y, e, 391, 16), spur(128, y, e, 381, 38), spur(-1066, y, e, 391, 16));
      add([-1010, -160, -76, 80, 178].map(x => lamp(x, y, e + 7)).join(""));
      add(tree(...p(-84, y, 470), .7, 0), tree(...p(-920, y, 470), .9, 1), tower(-212, y, 392, 46, 4, 21), house(-128, y, 400, 70, 27, {dx: 6}), palm(-168, y, 420, 2, .9), palm(-64, y, 430, 0, .95), colonnade(128, y, 398, 128, 40, 6), palm(206, y, 420, 1, 1), house(-1066, y, 400, 78, 29), palm(-1000, y, 420, 0, 1), rim(2, -290, 200, 50, 25), hedge(-1110, -900, y, 268, 7, 27)); }
    // the first: a palace with a garden roof, a small temple
    { const y = Y[1], ln = 112, lw = 50, e = ln + lw / 2 - 4; add(terrace(-345, 175, Y[0], y, D[1], D[2], 18), lane(-340, 172, y, ln, lw, 37, 2.2, 3, [], SX[1]), street(SX[1], SX[2], y, D[1], 146, foot(2, 7) + 1, 52, 24, 2, 2.6), walk(1, 52, ln, lw), stairAt(2, 50, 7, 2.65));
      add(spur(-170, y, e, 152, 32), spur(96, y, e, 164, 21));
      add([-226, -112, 40, 142].map(x => lamp(x, y, e + 7)).join(""));
      add(palace(-170, y, 176, 132, 44, {doors: 3, T: 1, band: "fret", garden: 1, dp: 50}), palm(-250, y, 200, 0, 1), temple(96, y, 176, 104, 2, 17, {sb: 11, dp: 60}), palm(168, y, 200, 0, 1.05), rim(1, -250, 172, 52, 35)); }
    // ---------- the cliff, the sun mask and the golden falls ----------
    const M = [1088, 344]; cliffAt(M[0], M[1], 1);
    // ---------- the ground by the river: the plaza, the causeway, the landing ----------
    add(P(poly([[-20, 538], [330, 538], [330, p(0, 0, 61)[1]], p(190, 0, 61), p(196, 0, 0), p(196, 0, -120), p(-1000, 0, -120)]), c.lawn));
    // left of the pyramid: a ceiba, the tree the Maya hold sacred, alone on the lawn, and low plants along the edge of the paving
    add(P(ell(70, 585, 36, 4.2), c.shade, op(c.sh)), use(id + "ce", 56, 584, .74), hedge(-960, -850, 0, 54, 3, 51, .95), hedge(-770, -715, 0, 54, 2, 53, .9));
    // ---------- the pyramid on its plaza ----------
    const ped = pyramid(PX, {ox: .085}), qx = x => (x - V.vx) / V.s(-120);
    // one floor of paving along the whole quay: before the pyramid, then past the foot of the great street to the market
    add(pave(-972, -232, 0, -119, 46, {rows: 8, sw: 36, seed: 6, lit: [[1.35, -560, -400], [1.55, -400, -232], [1.6, -972, -560]]}), Sk(pl([p(-972, 0, 46), p(-232, 0, 46), p(-232, 0, -34)]), c.path.k, 3), quay(-232, 196, 1.7), curb(-232, 196, -36));
    add(pave(20, 194, 0, -36, 34, {rows: 4, sw: 26, seed: 44, lit: [[when(2.4), 20, 107], [when(2.6), 107, 194]]}), Sk(pl([p(20, 0, -36), p(20, 0, 34), p(194, 0, 34)]), c.path.k, 3), road([[-58, -37], [-58, 4], [-58, foot(1, 6) + 1]], 0, 56, {flat: 1, seed: 42, t0: 1.8, t1: 2, st: 12}), stairAt(1, 52, 6, 1.95), road([[-158, -37], [-158, -16], [-158, 7]], 0, 17, {flat: 1, seed: 48, t0: 2, t1: 2.1, st: 9}));
    add(`<g id="${id}py">`, ped.svg, "</g>", mark({k: "rays"})); add(palm(-218, 0, 40, 0, 1.1), house(-152, 0, 16, 82, 31, {dx: -6}), palm(-101, 0, 40, 2, .8));
    add(brazier(PX - 118, 622, 1.05, 2), brazier(PX + 104, 622, 1.05, 0));
    add(market(0, 0, -8, [[52, 56, 24, c.coral, c.cream, 0], [116, 50, 22, c.teal, "#FFD66A", 1], [170, 40, 21, "#F0B63C", c.coral, 2]]), hedge(-230, -172, 0, -24, 3, 45, .9), hedge(-145, -98, 0, -24, 2, 47, .9), hedge(-22, 14, 0, -20, 2, 46, .9));
    [-190, -94, -22, 84, 146].forEach(x => add(lamp(x, 0, -29, 1.1)));
    // ---------- the river: a stone quay on the far side, the pool under the falls ----------
    const wy = -14, far0 = p(0, wy, -120)[1], topY = p(0, 0, -120)[1], qR = p(196, 0, -120)[0];
    const near = [[-20, 762], [120, 760], [300, 757], [480, 752], [640, 746], [760, 741], [880, 731], [1000, 716], [1100, 700], [1200, 690], [1300, 686]], bankD = smooth(near, false);
    const riv = `M-20 ${n1(far0)}H${n1(qR)}L${n1(qR + 4)} 622L1010 612H1300V690L` + smooth(near.slice().reverse(), false).slice(1) + "Z";
    def(lin(id + "wat", c.water) + `<clipPath id="${id}rc"><path d="${riv}"/></clipPath>` + rad(id + "gp", [[0, dk ? "#FFD372" : "#FFDF7E", dk ? .9 : 1], [.45, dk ? "#E0A040" : "#F7C654", dk ? .5 : .75], [1, dk ? "#C98A34" : "#F2B840", 0]]));
    add(P(riv, U("wat")), `<g clip-path="url(#${id}rc)">`);
    // the gold of the falls spreads out over the pool; the pyramid and the quay stand on their heads in the water
    add(`<g ${op(dk ? .34 : .42)} transform="translate(0 ${n1(2 * p(0, wy, 0)[1])}) scale(1 -1)"><use href="#${id}py"/></g>`, `<ellipse cx="1100" cy="634" rx="250" ry="62" fill="${U("gp")}"/>`);
    const rip = rng(64); let rh = "", rs = "", rg = ""; for (let i = 0; i < 54; i++) { const x = rip(20, 1260), t = Math.pow(rip(0, 1), .8), y = lerp(far0 + 6, 744, t), w = rip(12, 34) * (.6 + t * .7), h = rip(1.1, 2) * (.7 + t * .8); if (x > 1000 && y < 670) rg += ripple(x, y, w, h); else if (x > 800 && y < 700 && i % 2) rg += ripple(x, y, w, h); else if (i % 3) rh += ripple(x, y, w, h); else rs += ripple(x, y, w * 1.3, h * 1.4); }
    add(P(rs, c.wSh, op(.35)), AN("s-shim", P(rh, c.wHi, op(dk ? .45 : .7)), "--sx:9px;animation-duration:6s;animation-delay:-3s"), P(rg, c.fall.w, op(.75)), `<rect x="-20" y="${n1(far0)}" width="${n1(qR + 20)}" height="12" fill="${dk ? "#04101F" : "#0F5560"}" ${op(.28)}/>`, "</g>", mark({k: "pool"}));
    // the quay's face
    add(P(rect(-20, topY, qR + 20, far0 - topY), c.stone.f), P(rect(-20, topY + 5, qR + 20, 4), c.stone.s, op(.6)), P(rect(-20, far0 - 3, qR + 20, 3), c.stone.d, op(.45))); { const r = rng(19); let j = ""; for (let x = 0; x < qR; x += r(20, 38)) j += `M${n1(x)} ${n1(topY + 5)}v${n1(far0 - topY - 5)}`; add(Sk(j, c.stone.s, 1.1, op(.9)), P(rect(-20, topY - 1.5, qR + 22, 5.5), c.path.k), P(rect(-20, topY + 3.4, qR + 22, 1.2), c.path.j));
      // it ends in a pier of its own, with a step down to the pool
      const st = c.stone, h = far0 - topY; add(P(rect(qR + 1, topY + h * .55, 26, h * .45 + 3), st.f) + P(rect(qR + 1, topY + h * .55, 26, 3.4), st.t) + P(rect(qR + 20, topY + h * .55 + 3.4, 7, h * .45 - .4), st.s) + P(rect(qR - 13, topY - 5, 17, h + 8), st.f) + P(rect(qR - 1, topY - 5, 5, h + 8), st.s) + P(rect(qR - 15, topY - 8.5, 21, 4.6), st.t) + P(rect(qR - 15, topY - 4, 21, 1.2), st.s), P(ripple(qR + 6, far0 + 6, 34, 1.8), c.wHi, op(.8))); }
    // the pyramid's own water stair
    { const st = c.stone, x = PX - 6, w = 128, n = 5, h = (far0 - topY + 10) / n; let s = P(rect(x - w / 2 - 14, topY - 4, 14, far0 - topY + 14), st.f) + P(rect(x + w / 2, topY - 4, 14, far0 - topY + 14), st.f) + P(rect(x + w / 2 + 9, topY - 4, 5, far0 - topY + 14) + rect(x - w / 2 - 5, topY - 4, 5, far0 - topY + 14), st.s) + P(rect(x - w / 2 - 15, topY - 7, 16, 4) + rect(x + w / 2 - 1, topY - 7, 16, 4), st.t); for (let i = 0; i < n; i++) s += P(rect(x - w / 2 - i * 1.6, topY + i * h, w + i * 3.2, h * .5), st.t) + P(rect(x - w / 2 - i * 1.6, topY + i * h + h * .5, w + i * 3.2, h * .5), st.s); add(s, P(ripple(x, far0 + 11, w * .66, 2.4), c.wHi, op(.8))); }
    fallsFoot(1088, 616, 1);
    // ---------- boats ----------
    // the golden raft is far too tall for the bridge: it lies at the pyramid's stair, its bow toward the open river on the left, tied to a post
    add(P(ripple(512, 700, 94, 5.4), c.wSh, op(.4)), AN("s-bob", G(raft(), "translate(512 694) scale(-.92 .92)"), "--b:-2.4px;animation-duration:6s"), P(ripple(516, 702, 80, 1.6), c.wHi, op(.8)));
    { const st = c.stone, x = 408, y = topY; add(P(rect(x - 3.4, y - 13, 6.8, 16), st.f) + P(rect(x - 3.4, y - 13, 2.2, 16), st.l) + P(rect(x + 1.8, y - 13, 1.6, 16), st.s) + P(rect(x - 4.8, y - 15.6, 9.6, 3), st.t), Sk(`M${x - 3.6} ${n1(y - 7)}h7.2m-7.2 2h7.2`, c.thatch.s, 1.4), Sk(`M${x + 3} ${n1(y - 5)}Q${x + 14} ${n1(y + 26)} ${x + 28} 672`, c.thatch.s, 1.7)); }
    add(P(ripple(196, 736, 46, 4), c.wSh, op(.4)), AN("s-bob", G(canoe(1), "translate(196 734)"), "--b:-2.4px;animation-duration:5s;animation-delay:-2s"), P(ripple(194, 738, 40, 1.4), c.wHi, op(.8)));
    add(P(ripple(968, 668, 36, 3), c.wSh, op(.4)), AN("s-bob", G(canoe(0), "translate(968 667) scale(.78)"), "--b:-2px;animation-duration:5.4s;animation-delay:-1s"));
    // ---------- the bridge, the near bank and its path ----------
    add(bridge([-58, -118], [14, -296], 50, 0, 0, wy, 3, {hump: 11, t0: 2, t1: 2.5}));
    def(lin(id + "bk", [[0, c.leaf.l], [.16, c.leaf.f], [1, mix(c.leaf.s, c.leaf.d, .4)]])); add(P(bankD + "V820H-20Z", U("bk")), Sk(bankD, c.leaf.h, 3, op(.8)));
    add(pave(48, 176, 0, -392, -336, {rows: 4, sw: 19, seed: 49, lit: [[when(2.9), 48, 112], [when(3.1), 112, 176]]}), Sk(pl([p(48, 0, -336), p(176, 0, -336), p(176, 0, -392)]), c.path.k, 4));
    add(road([[14, -295], [26, -326], [44, -360], [74, -398], [108, -440]], 0, 52, {seed: 43, t0: 2.5, t1: 3.2, st: 9, up: 4}));
    nearBank(near);
    // lamps on the bridge's posts, a fire each side of the road's end
    bridgePosts([[0, .56], [0, -.56], [.5, .56], [.5, -.56], [1, .56], [1, -.56]], -118, -296, .8);
    add(use(id + "bf", 1112, 768, 1.5), G(stela(), "translate(972 774)"), use(id + "bu", 1130, 776, 1.4), use(id + "tu", 1098, 764, 1.4), brazier(1072, 777, 1.12, 1), brazier(724, 778, 1.2, 0));
    add(P(ripple(604, 744, 16, 1.6), c.wHi, op(.8)), egret(604, 744, .86));
    corner(0);
    add(AN("s-cg-fly", G(use(id + "mc0", 0, 0), "translate(640 122) scale(1.2)"), "--w:760px;--e:-760px;animation-duration:38s"), AN("s-cg-fly", G(use(id + "mc1", 0, 0), "translate(752 176) scale(.92)"), "--w:640px;--e:-880px;animation-duration:44s"));
    add(`<g class="s-f-hide" style="--t:2.9s;--l:4s">${G(perched(0), "translate(1027 508) scale(.82)") + G(perched(1), "translate(1149 508) scale(-.78 .78)")}</g>`, morpho(236, 684, .62, 14, 1), morpho(1000, 566, .6, -18, 1.6), iguana(628, 641, .46, -1));
    FIN = {disc: ped.disc, dr: ped.dr, pool: [1156, 640, 146], mask: [M[0], M[1], 190], birds: [[1027, 496, .8, 0, 2.9, -560, -400], [1149, 496, .8, 1, 3.1, 170, -500], [600, 470, .7, 0, 3.3, 420, -420], [700, 420, .62, 1, 3.5, 330, -470], [650, 440, .8, 1, 3.1, 560, -330], [566, 500, .74, 0, 3.6, 640, -520], [836, 412, .6, 0, 3.8, 260, -420]]}; };
  const tallPic = () => { const g0 = D => p(0, 0, D)[1];
    sky(195, 152, 80);
    add(AN("s-cloudx", cloud(46, 236, .62, 1), "animation-duration:44s"), AN("s-cloudx", cloud(352, 128, .6, 0), "animation-duration:52s;animation-delay:-20s"), AN("s-cloudx", cloud(-70, 130, .8, 0), "animation-duration:58s;animation-delay:-9s"));
    range(352, 20, 5, c.m1, 0); mist(366, 60, .5); const fy = range(382, 11, 12, c.m2, 1); farTemple(-62, fy(-62) + 8, .6); mist(402, 50, dk ? .3 : .5); range(414, 8, 23, c.m3, 1);
    // ---------- the city: it climbs the valley side behind the pyramid, left and right of it; an upright tablet sees more of it ----------
    const Y = [0, 12, 24, 58, 96, 132], D = [-120, 90, 330, 700, 1150, 1700, 2400], SX = [0, -300, -336, -372, -470, 0], {farT, foot, stairAt} = farCity(1000, Y, D, SX);
    add(P("M-140 520V364C-60 356 40 352 130 354C240 356 320 360 400 366C450 370 500 372 530 374V520Z", hz(c.lawn, 1200)));
    for (let i = 0; i < 17; i++) if (i < 5 || i > 9) add(tree(-128 + i * 38 + (i % 3) * 7, 364 + (i % 4), .4 + (i % 3) * .06, i, 1));
    farT(5, -1330, 980, [84, 306], 4.4, [["fa", -1180], ["fb", -1090], ["1", -1020], ["fa", -950], ["fc", -835, .9], ["fa", -715], ["2", -650, .9], ["fb", -585], ["fa", -496, .96], ["fa", 505], ["0", 575, .9], ["fb", 640], ["fa", 730]]);
    mist(380, 36, dk ? .18 : .3);
    farT(4, -1060, 780, [70, 320], 4.1, [["fa", -985], ["fd", -890, .94], ["1", -812, .9], ["fa", -745], ["fc", -625, .86], ["fa", -510], ["0", -450, .7], ["fa", -404, .94], ["fa", 412, .96], ["fb", 495], ["2", 560]]);
    farT(3, -860, 640, [54, 336], 3.8, [["2", -800], ["fa", -735], ["fc", -630, .84], ["1", -548, .9], ["fd", -482, .8], ["fa", -404], ["0", -352, .7], ["fa", 356, .96], ["1", 408, .8], ["fa", 452]], () => street(-372, -470, Y[3], D[3], D[3] + 70, foot(4, 5) + 1, 38, 79, 3.8, 4) + stairAt(4, 42, 5, 4));
    mist(414, 34, dk ? .12 : .2);
    add(P(poly([p(-900, 0, 420), p(900, 0, 420), p(900, 0, -300), p(-900, 0, -300)]), c.lawn));
    { const y = 24, e = 352 + 16; add(terrace(-620, -150, 12, y, 330, 700, 8), lane(-610, -240, y, 352, 40, 31, 3, 3.6, [], -300), spur(-420, y, e, 411, 17), spur(-300, y, e, 376, 26), road([[-372, e], [-372, 520], [-372, foot(3, 5) + 1]], y, 38, {flat: 1, seed: 75, t0: 3.4, t1: 3.7, st: 24}), stairAt(3, 42, 5, 3.7), [-460, -348, -250].map(x => lamp(x, y, e + 6)).join(""), house(-420, y, 420, 84, 30), palm(-350, y, 440, 1, 1), palace(-300, y, 400, 110, 42, {doors: 3, band: "disc", comb: .5, cn: 4}), palm(-486, y, 400, 0, 1.1)); }
    { const y = 12, e = 116 + 15; add(terrace(-560, -200, 0, y, 90, 330, 9), lane(-550, -205, y, 116, 38, 32, 2.5, 3, [], -300), road([[-300, 93], [-300, 116], [-300, 134]], y, 34, {flat: 1, seed: 76, t0: 2.4, t1: 2.5}), spur(-372, y, e, 151, 18), spur(-262, y, e, 145, 15), road([[-322, e], [-326, 200], [-336, 270], [-336, foot(2, 4) + 1]], y, 30, {flat: 1, seed: 77, t0: 2.7, t1: 3, st: 12}), [-404, -340, -230].map(x => lamp(x, y, e + 6)).join(""), stairAt(2, 34, 4, 2.9), tower(-372, y, 158, 48, 4, 22), house(-262, y, 154, 74, 29), palm(-430, y, 190, 2, 1), palm(-214, y, 130, 0, .95), hedge(-420, -326, y, 97, 4, 25), hedge(-276, -210, y, 97, 3, 26)); add(stairAt(1, 34, 4, 2.3)); }
    add(tree(376, 470, 1.4, 2));
    cliffAt(456, 356, .6);
    // ---------- the pyramid and its plaza ----------
    const ped = pyramid(195, {vs: 1.2, disc: 1.06});
    // the plaza, the great street down the middle, a lane across it and a walk along the quay, each path running into the next
    const dq = -306; add(pave(-430, 216, 0, -118, 24, {rows: 8, sw: 32, seed: 6, lit: [[1.35, -80, 80], [1.6, -262, -80], [1.6, 80, 216], [1.9, -430, -262]]}), curb(-430, 216, -121), `<g id="${id}py">`, ped.svg, "</g>", mark({k: "rays"}));
    add(brazier(195 - 78, g0(-60), .8, 2), brazier(195 + 78, g0(-60), .8, 0));
    add(road([[-300, 22], [-300, 50], [-300, foot(1, 4) + .2]], 0, 34, {flat: 1, seed: 78, t0: 2, t1: 2.2}));
    add(road([[-430, -204], [-200, -204], [0, -204], [100, -204], [188, -204]], 0, 40, {o: 0, seed: 47, t0: 2.1, t1: 3, st: 12, up: 1}), quay(-430, 161, 2.4, dq - 1, -283, 1), curb(-430, 161, -286));
    add(road([[0, -121], [0, -200], [0, -303]], 0, 62, {flat: 1, seed: 42, t0: 1.6, t1: 2.3, st: 12}), cross(0, 0, -204, 62, 40), P(poly([p(-27, 0, -288), p(27, 0, -288), p(27, 0, -280), p(-27, 0, -280)]), c.path.a));
    // a short path from the lane or the quay to every door: the palace, the observatory, the house; the market has a paved court
    add(spur(-158, 0, -188, -174, 28), spur(158, 0, -188, -170, 19), spur(-160, 0, -283, -271, 17), pave(52, 164, 0, -284, -222, {rows: 3, sw: 22, seed: 44, lit: [[when(2.6), 52, 112], [when(2.8), 112, 164]]}));
    // left: a palace with a garden on its roof, a house by the quay; right: the round observatory, the market
    add(palm(-222, 0, -128, 0, .95), palace(-158, 0, -150, 112, 34, {doors: 3, T: 1, band: "fret", garden: 1, dp: 44, dw: 11}), observatory(158, 0, -156, 26), palm(204, 0, -140, 1, 1), hedge(-218, -180, 0, -174, 2, 35, .9), hedge(-136, -96, 0, -174, 2, 38, .9), hedge(62, 128, 0, -173, 3, 36, .9));
    [[-43, -140], [43, -140], [-44, -236], [44, -236], [-84, -176], [-206, -232], [109, -266]].forEach(([x, D]) => add(lamp(x, 0, D, 1.05)));
    add(house(-168, 0, -262, 80, 29, {dx: 8, dp: 38}), palm(-112, 0, -250, 1, .82), hedge(-106, -56, 0, -268, 3, 45, .85), market(0, 0, -262, [[82, 46, 23, c.coral, c.cream, 0], [136, 48, 22, c.teal, "#FFD66A", 1]]), palm(184, 0, -258, 0, .95));
    // ---------- the channel from the falls ----------
    const wy = -14, dn = -432, topY = g0(dq), far0 = p(0, wy, dq)[1], ny = g0(dn), near = [[-140, ny + 4], [-60, ny + 1], [40, ny - 1], [130, ny + 1], [200, ny + 2], [280, ny], [350, ny + 3], [430, ny + 8], [530, ny + 12]], riv = `M-140 ${n1(far0)}H398L404 530L420 521H530V${n1(ny + 20)}L` + smooth(near.slice().reverse(), false).slice(1) + "Z";
    def(lin(id + "wat", c.water) + `<clipPath id="${id}rc"><path d="${riv}"/></clipPath>` + rad(id + "gp", [[0, dk ? "#FFD372" : "#FFDF7E", .95], [.45, dk ? "#E0A040" : "#F7C654", .7], [1, dk ? "#C98A34" : "#F2B840", 0]]));
    const rip = rng(64); let rh = "", rs = "", rg = ""; for (let i = 0; i < 26; i++) { const x = rip(-120, 520), y = lerp(far0 + 6, ny - 1, rip(0, 1)), w = rip(12, 30), h = rip(1, 1.8); if (x > 400) rg += ripple(x, y - 16, w, h); else if (i % 3) rh += ripple(x, y, w, h); else rs += ripple(x, y, w * 1.3, h * 1.4); }
    add(P(riv, U("wat")), `<g clip-path="url(#${id}rc)">`, P(poly([[60, far0], [330, far0], [300, ny + 10], [90, ny + 10]]), dk ? "#C08A3C" : "#F2C860", op(.24)), `<ellipse cx="458" cy="546" rx="150" ry="58" fill="${U("gp")}"/>`, P(rs, c.wSh, op(.35)), AN("s-shim", P(rh, c.wHi, op(dk ? .45 : .7)), "--sx:7px;animation-duration:6s;animation-delay:-3s"), P(rg, c.fall.w, op(.75)), `<rect x="-140" y="${n1(far0)}" width="538" height="9" fill="${dk ? "#04101F" : "#0F5560"}" ${op(.28)}/>`, "</g>", mark({k: "pool"}));
    { const r = rng(19); let j = ""; for (let x = -136; x < 398; x += r(22, 40)) j += `M${n1(x)} ${n1(topY + 5)}v${n1(far0 - topY - 5)}`; add(P(rect(-140, topY, 538, far0 - topY), c.stone.f), P(rect(-140, topY + 5, 538, 4), c.stone.s, op(.6)), P(rect(-140, far0 - 3, 538, 3), c.stone.d, op(.45)), Sk(j, c.stone.s, 1.1, op(.9)), P(rect(-140, topY - 2, 540, 5.5), c.path.k), P(rect(-140, topY + 3.2, 540, 1.2), c.path.j)); }
    fallsFoot(456, 520, .6, 22);
    // (the tall raft keeps to the open side of the bridge, seen on a tablet; by the falls there's a low canoe)
    add(P(ripple(322, 596, 40, 3.2), c.wSh, op(.4)), AN("s-bob", G(canoe(1), "translate(322 595) scale(.96)"), "--b:-2px;animation-duration:6s"), P(ripple(320, 598, 34, 1.3), c.wHi, op(.8)), P(ripple(-72, 598, 48, 3.4), c.wSh, op(.4)), AN("s-bob", G(raft(), "translate(-72 594) scale(-.5 .5)"), "--b:-2px;animation-duration:6s"));
    add(P(ripple(16, 602, 32, 3), c.wSh, op(.4)), AN("s-bob", G(canoe(0), "translate(16 601) scale(.74)"), "--b:-1.6px;animation-duration:5s;animation-delay:-2s"));
    // ---------- the bridge, the near bank, the road past the stela ----------
    add(bridge([0, dq + 5], [3, dn - 6], 62, 0, 0, wy, 2, {hump: 5, t0: 2.4, t1: 2.8}));
    def(lin(id + "bk", [[0, c.leaf.l], [.2, c.leaf.f], [1, mix(c.leaf.s, c.leaf.d, .4)]])); add(P(smooth(near, false) + "V850H-140Z", U("bk")), Sk(smooth(near, false), c.leaf.h, 2.4, op(.8)));
    // a small paved court on each side of the road: one for the stela, one for the fountain
    add(pave(-78, 20, 0, -603, -556, {rows: 3, sw: 17, seed: 49, lit: [[when(3.4), -78, 20]]}), Sk(pl([p(-6, 0, -556), p(-78, 0, -556), p(-78, 0, -603), p(-6, 0, -603)]), c.path.k, 4), pave(20, 150, 0, -562, -512, {rows: 3, sw: 17, seed: 50, lit: [[when(3.3), 20, 90]]}), Sk(pl([p(40, 0, -512), p(150, 0, -512), p(150, 0, -562), p(40, 0, -562)]), c.path.k, 4));
    add(road([[3, dn + 3], [5, -480], [10, -530], [18, -585], [29, -640]], 0, 62, {flat: 1, seed: 43, t0: 2.8, t1: 3.7, st: 7}));
    nearBank(near);
    bridgePosts([[0, .55], [0, -.55], [1, .55], [1, -.55]], dq, dn, .85);
    add(use(id + "bf", 24, 690, 1.9), use(id + "bu", 6, 706, 2.2), use(id + "bf", 384, 678, 1.7), use(id + "tu", 304, 684, 1.4));
    add(G(sunWall(), "translate(342 650) scale(.31)")); if (dk) add(pool(341, 716, 58, 11, .8)); 
    add(P(ripple(-66, 626, 12, 1.4), c.wHi, op(.8)), egret(-67, 627, .78));
    add(G(stela(), "translate(85 757) scale(1.1)"), use(id + "tu", 20, 768, 2), use(id + "bu", 4, 776, 1.7), use(id + "bf", 388, 716, 1.5));
    corner(1);
    add(AN("s-cg-fly", G(use(id + "mc0", 0, 0), "translate(74 168) scale(.86)"), "--w:480px;--e:-260px;animation-duration:24s"), AN("s-cg-fly", G(use(id + "mc1", 0, 0), "translate(326 226) scale(.66)"), "--w:240px;--e:-520px;animation-duration:29s"));
    add(morpho(262, 634, .5, 14, 1), `<g class="s-f-hide" style="--t:2.9s;--l:4s">${G(perched(0), "translate(419 454) scale(.53)")}</g>`);
    FIN = {disc: ped.disc, dr: ped.dr, pool: [458, 546, 120], mask: [456, 356, 112], wall: [342, 672, 46], birds: [[419, 448, .53, 0, 2.9, -420, -540], [40, 470, .6, 0, 3, 330, -520], [6, 440, .5, 1, 3.3, 250, -560], [340, 470, .6, 1, 3.1, 60, -560], [368, 480, .5, 0, 3.5, -250, -600], [-20, 440, .5, 0, 3.7, 120, -480]]}; };
  // ================================ the finish moment ================================
  // the disc on top catches the sun (or the moon); its light runs down the great stair, over every tier's lip, and out along the roads
  // (they carry their own stretches of light, see road()); lamps, doors and fires wake as it passes, the pool flares, the macaws go up
  const finish = o => { const [dx, dy] = o.disc, R = o.dr, near = (x, y) => { let b = 1e9, t = 2; LT.roads.forEach(([u, v, z]) => { const e = Math.hypot(u - x, (v - y) * 1.6); if (e < b) { b = e; t = z; } }); return t; };
    // the disc: a burst of rays that stays, and one ring of light going out
    let ra = "", rb = ""; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 + .06, w = i % 2 ? .02 : .034, L = R * [6.4, 3.9, 5.2, 3.6][i % 4], q = (u, l) => [dx + Math.cos(u) * l, dy + Math.sin(u) * l], t = poly([q(a - w * 2.2, R * 1.3), q(a, L), q(a + w * 2.2, R * 1.3)]); if (i % 2) ra += t; else rb += t; }
    def(rad(id + "fr", [[0, "#FFF6D0", 1], [.4, dk ? "#FFE08A" : "#FFD23E", .8], [1, "#FFC02E", 0]], ` gradientUnits="userSpaceOnUse" cx="${n1(dx)}" cy="${n1(dy)}" r="${n1(R * 6.4)}"`));
    // every light goes where its mark was left (mark, above), so nothing in front of a lit thing is painted over by its light
    const at = {}, put = (o, t, inner) => { const n = MK.indexOf(o); if (n >= 0) (at[n] = at[n] || []).push([Math.round(t / .2), inner]); }, raw = (k, str) => { MK.forEach((o, n) => { if (o.k === k) (at[n] = at[n] || []).push([-1, str]); }); };
    raw("rays", `<g class="sa s-f-on s-f-pop" opacity="0" style="--l:6.7s">${halo(dx, dy, R * 4.6, dk ? .8 : .5)}${P(rb, U("fr"))}</g><g class="sa s-f-on s-f-pop" opacity="0" style="--t:.25s;--l:6.4s">${P(ra, U("fr"))}</g><g class="sa s-f-on s-f-ring" opacity="0" style="--t:.1s;--l:2.2s">${Sk(circ(dx, dy, R * 7), "#FFE9A6", 5, op(.7))}</g>`);
    // down the stair, a flight at a time, and along the lip of each tier
    const S = LT.stair, n = 7; for (let i = 0; i < n; i++) { const t1 = 1 - i / n, t0 = 1 - (i + 1) / n, [a, b, e, f, h] = S.lip[n - 1 - i], t = .35 + i * .17; raw("stair", on(t, P(poly([S.at(t0, -1), S.at(t0, 1), S.at(t1, 1), S.at(t1, -1)]), "#FFE27A", op(dk ? .62 : .7)))); raw("lips", on(t, P(rect(a[0], a[1], b[0] - a[0], h) + rect(e[0], e[1], f[0] - e[0], h), "#FFF6C8", op(.9)))); }
    raw("stair", on(.3, halo(...LT.tdoor[0].map((v, i) => i ? v - LT.tdoor[2] * .5 : v), LT.tdoor[2] * 2, 1)));
    // lamps and doors, a few at a time as the light goes by
    const fl0 = dk ? "" : flame(0, -23.4, .6, 0).replace(/ class="[^"]*"| style="[^"]*"/g, "");
    def(`<g id="${id}lh">${halo(0, -27, dk ? 40 : 30, dk ? .9 : .55)}${fl0}</g><g id="${id}ll">${halo(0, -27, dk ? 40 : 30, dk ? .9 : .55)}${pool(0, 1, 52, 13, dk ? .9 : .7)}${fl0}</g>`);
    LT.lamps.forEach(l => put(l, near(l[0], l[1]) + .1, use(id + (l[3] ? "lh" : "ll"), l[0], l[1], l[2])));
    LT.doors.forEach(l => { const [x, y, w, h] = l; put(l, near(x, y) + .3, `<rect x="${n1(x - w * .42)}" y="${n1(y - h)}" width="${n1(w * .84)}" height="${n1(h)}" fill="#FFD66E" ${op(dk ? .5 : .85)}/>` + halo(x, y - h * .5, Math.max(w, h) * 1.4, dk ? .8 : .5)); });
    LT.bowls.forEach((l, i) => put(l, .6 + (6 - (i >> 1)) * .17, use(id + "ll", l[0], l[1], l[2])));
    LT.fires.forEach(l => { const [x, y, s] = l; put(l, near(x, y) + .1, halo(x, y - 32 * s, 74 * s, dk ? .8 : .4) + pool(x, y + 1, 96 * s, 20 * s, 1)); });
    (LT.far || []).filter(([x, y, , h, n]) => seen(x, y - h * .6, n)).forEach(l => { const [x, y, w, h, , t] = l; put(l, when(t), P(rect(x - w, y - h, 2 * w, h), "#FFD66E", `stroke="#FFB52E" stroke-width="3" stroke-opacity=".45"`)); });
    // the pool under the falls flares gold
    const [px, py, pr] = o.pool; raw("pool", on(2.6, `<ellipse cx="${px}" cy="${py}" rx="${n1(pr * 1.15)}" ry="${n1(pr * .27)}" fill="${U("gp")}"/>` + P(ripple(px - pr * .3, py + pr * .05, pr * .5, 3) + ripple(px + pr * .2, py + pr * .12, pr * .44, 3) + ripple(px - pr * .1, py - pr * .05, pr * .34, 2.4), "#FFF6D0", op(.9))) + [2.7, 3.3].map(t => `<g class="sa s-f-on s-f-ring" opacity="0" style="--t:${t}s;--l:2.6s">${Sk(ell(px, py, pr * .95, pr * .2), "#FFF0B4", 3, op(.9))}</g>`).join(""));
    b = b.replace(/(?:\u0001\d+\u0001)+/g, m => { const B = {}; let out = ""; m.match(/\d+/g).forEach(k => (at[k] || []).forEach(([t, str]) => { if (t < 0) out += str; else B[t] = (B[t] || "") + str; })); return out + Object.keys(B).map(Number).sort((x, y) => x - y).map(t => on(t * .2, B[t])).join(""); });
    add(on(2.8, halo(o.mask[0], o.mask[1], o.mask[2], dk ? .45 : .28)));
    if (o.wall) add(on(3.4, halo(...o.wall, dk ? .7 : .5) + pool(o.wall[0], o.wall[1] + 44, 60, 11, .9)));
    // the macaws: off their perches, out of the trees and away
    o.birds.forEach(([x, y, s, v, t, ex, ey]) => add(G(`<g class="s-f-on s-cg-off" opacity="0" style="--t:${t}s;--x:${ex}px;--y:${ey}px">${use(id + "mc" + v, 0, 0)}</g>`, `translate(${x} ${y}) scale(${s})`))); };
  if (tall) tallPic(); else wide();
  night();
  finish(FIN);
  add(`<rect x="${X0}" width="${Wp}" height="${Hp}" fill="${U("vig")}"/>`);
  return tight(K.svg(b, defs, "City of Gold: a stepped gold pyramid, white stone roads through a jungle city, and golden falls under a sun mask")).replace("<svg ", '<svg data-fin="7" ').replace(/viewBox="[^"]*"/, m => tall ? 'viewBox="0 0 390 844"' : m);
};

// the same picture in fewer letters: path data as steps from point to point, no spare zeros or spaces
const num = v => { const s = String(Math.round(v * 10) / 10); return s.replace(/^(-?)0\./, "$1."); };
const join = a => { let s = ""; a.forEach((v, i) => { const t = num(v); s += i && t[0] !== "-" && !(t[0] === "." && s.includes(".", Math.max(0, s.search(/[^\d.]?[\d.]*$/)))) ? " " + t : t; }); return s; };
function tightPath(d) { const T = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g); if (!T) return d; let i = 0, x = 0, y = 0, sx = 0, sy = 0, c = "", out = "", last = "", hv = null, ho = 0; const r1 = v => Math.round(v * 10) / 10, N = {M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0};
  while (i < T.length) { if (/[a-zA-Z]/.test(T[i])) c = T[i++]; const C2 = c.toUpperCase(), rel = c !== C2, n = N[C2]; if (n == null) return d; if (!n) { out += "z"; last = "z"; x = sx; y = sy; continue; } const a = T.slice(i, i + n).map(Number); i += n; if (a.length < n) return d; let q, k = C2.toLowerCase(), nx = x, ny = y;
    if (C2 === "H") { nx = r1(rel ? x + a[0] : a[0]); q = [nx - x]; } else if (C2 === "V") { ny = r1(rel ? y + a[0] : a[0]); q = [ny - y]; }
    else if (C2 === "A") { nx = r1(rel ? x + a[5] : a[5]); ny = r1(rel ? y + a[6] : a[6]); q = [a[0], a[1], a[2], a[3], a[4], nx - x, ny - y]; }
    else { q = []; for (let j = 0; j < n; j += 2) { const px = r1(rel ? x + a[j] : a[j]), py = r1(rel ? y + a[j + 1] : a[j + 1]); q.push(px - x, py - y); nx = px; ny = py; } if (k === "l" && Math.abs(q[0]) < .05) { k = "v"; q = [q[1]]; } else if (k === "l" && Math.abs(q[1]) < .05) { k = "h"; q = [q[0]]; } }
    if (k === "h" && last === "h" && hv != null && C2 !== "M") { const w = r1(hv + q[0]); out = out.slice(0, ho) + "h" + num(w); hv = w; x = nx; y = ny; continue; } if (k === "h") { hv = q[0]; ho = out.length; } else hv = null;
    if (C2 === "M") { sx = nx; sy = ny; if (!out) k = "M"; if (c === "M") c = "L"; else if (c === "m") c = "l"; }
    const s = join(q); out += k === last && k !== "M" && k !== "m" && k !== "h" && k !== "v" ? (s[0] === "-" ? s : " " + s) : k + s; last = k; x = nx; y = ny; }
  return out; }
const tight = s => s.replace(/ d="([^"]*)"/g, (_, d) => ` d="${tightPath(d)}"`).replace(/="0\.(\d)/g, '=".$1').replace(/ stroke-linecap="round"( stroke-linejoin="round")?/g, "").replace("</defs>", '</defs><g stroke-linecap="round" stroke-linejoin="round">').replace(/<\/svg>$/, "</g></svg>").replace(/<\/g><g>/g, "</g><g>");
