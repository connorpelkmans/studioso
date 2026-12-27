/* Atlantis: a sunken Greek palace on the seabed under soft shafts of sunlight. A white marble hall with a great gold-ribbed dome
   and a glowing crystal on top, small round temples on its towers (one tower has broken off and its top lies on the sand), a
   grand stair guarded by seahorse statues and a paved avenue half lost under the sand. A reef grows up either side: staghorn,
   sea fans, brain and table coral, sponges, an anemone with clownfish, a giant clam. The member's number is on the piece of the
   palace's painted frieze that fell from it. By night the crystal, the windows, the jellyfish and the reef's tips are the light.
   Drawn twice from the same parts: the wide picture (1280 by 800) and, with {tall: true}, one for phones (x -130 to 520). */
const K = require("./kit.js");
const {W, H, poly, rect, circ, ell, seg, seed, R, smooth, P, Sk, lin, rad, n1, PT} = K;
// a part that moves by a class of its own
const AN = (cls, inner, st = "") => `<g class="sa ${cls}"${st ? ` style="${st}"` : ""}>${inner}</g>`;

// ---------- small helpers ----------
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mx = (a, b, t) => { const p = hx(a), q = hx(b); return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const n2 = v => Math.round(v * 100) / 100;
const TF = (x, y, rot = 0, sx = 1, sy = sx) => `translate(${PT(x, y)})${rot ? ` rotate(${n1(rot)})` : ""}${sx !== 1 || sy !== 1 ? ` scale(${n2(sx)}${sy !== sx ? " " + n2(sy) : ""})` : ""}`;
const at = (x, y, inner, rot = 0, sx = 1, sy = sx) => `<g transform="${TF(x, y, rot, sx, sy)}">${inner}</g>`;
// turns or grows about a point of its own (x, y): the part inside is drawn round 0 0
const PV = (cls, x, y, inner, st = "") => `<g transform="translate(${PT(x, y)})"><g class="sa ${cls} s-pv"${st ? ` style="${st}"` : ""}>${inner}</g></g>`;
// many round dots of one size: points drawn with a round pen
const dots = (pts, r, col, more) => Sk(pts.map(p => `M${PT(p[0], p[1])}h0`).join(""), col, n1(r * 2), more);
const op = v => `opacity="${v}"`;
// a polygon with softened corners
const rp = (pts, r = 4) => { const n = pts.length; let d = ""; for (let i = 0; i < n; i++) { const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]) || 1, lb = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1, ka = Math.min(r, la * .45) / la, kb = Math.min(r, lb * .45) / lb;
  d += (i ? "L" : "M") + PT(p[0] + (a[0] - p[0]) * ka, p[1] + (a[1] - p[1]) * ka) + "Q" + PT(p[0], p[1]) + " " + PT(p[0] + (b[0] - p[0]) * kb, p[1] + (b[1] - p[1]) * kb); } return d + "Z"; };
// a limb that follows a line of points, with a width at each (or from the first to the last)
const limb = (pts, w) => { const n = pts.length, L = [], Q = [], ww = i => w.length === n ? w[i] : w[0] + (w[1] - w[0]) * i / (n - 1);
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = ww(i) / 2; L.push([p[0] - dy / l * h, p[1] + dx / l * h]); Q.push([p[0] + dy / l * h, p[1] - dx / l * h]); });
  return smooth(L.concat(Q.reverse()), true); };
// a running scroll (the curling wave of a Greek frieze), one curl after another
const scroll = (x0, x1, y, h) => { const u = h * 1.5, k = Math.max(1, Math.round((x1 - x0) / u)), w = (x1 - x0) / k; let d = ""; for (let i = 0; i < k; i++) { const x = x0 + i * w, m = y - h * .42;
  d += `M${PT(x, y)}C${PT(x + w * .5, y)} ${PT(x + w * .3, y - h)} ${PT(x + w * .74, y - h)}C${PT(x + w * 1.08, y - h)} ${PT(x + w * 1.05, m + h * .2)} ${PT(x + w * .78, m + h * .16)}C${PT(x + w * .6, m + h * .12)} ${PT(x + w * .64, m - h * .22)} ${PT(x + w * .8, m - h * .16)}`; } return d; };

// the finished picture's paths written as short as they go: each step as absolute or relative, whichever is shorter
const NARG = {M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0};
const slim = s => s.replace(/ d="([^"]+)"/g, (_, d) => { const tk = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) || []; let i = 0, cmd = "", x = 0, y = 0, sx = 0, sy = 0, X = 0, Y = 0, SX = 0, SY = 0, out = "", last = "";
  const f = v => { const t = String(n1(v)); return t === "-0" ? "0" : t.replace(/^(-?)0\./, "$1."); }, join = a => { let q = "", pv = ""; a.map(f).forEach((v, k) => { q += (k && v[0] !== "-" && !(v[0] === "." && pv.includes(".")) ? " " : "") + v; pv = v; }); return q; };
  while (i < tk.length) { if (/[a-zA-Z]/.test(tk[i])) cmd = tk[i++]; const U = cmd.toUpperCase(), rel = cmd !== U, a = []; for (let k = 0; k < NARG[U]; k++) a.push(+tk[i++]);
    if (U === "Z") { out += "z"; last = "z"; x = sx; y = sy; X = SX; Y = SY; continue; }
    // where it goes, in absolute numbers, then the same step from where the shortened path stands
    let abs, r, nx, ny; if (U === "H") { nx = rel ? x + a[0] : a[0]; ny = y; abs = [nx]; r = [n1(nx - X)]; } else if (U === "V") { ny = rel ? y + a[0] : a[0]; nx = x; abs = [ny]; r = [n1(ny - Y)]; } else if (U === "A") { nx = a[5] + (rel ? x : 0); ny = a[6] + (rel ? y : 0); abs = a.slice(0, 5).concat([nx, ny]); r = a.slice(0, 5).concat([n1(nx - X), n1(ny - Y)]); } else { abs = a.map((v, k) => v + (rel ? (k % 2 ? y : x) : 0)); r = abs.map((v, k) => n1(v - (k % 2 ? Y : X))); nx = abs[abs.length - 2]; ny = abs[abs.length - 1]; }
    const A = join(abs), B = join(r), same = l => l === last && l !== "M" && l !== "m", ea = (same(U) ? (A[0] === "-" ? "" : " ") : U) + A, lo = U.toLowerCase(), eb = (same(lo) ? (B[0] === "-" ? "" : " ") : lo) + B;
    if (ea.length < eb.length || (U === "M" && !out)) { out += ea; last = U; X = U === "V" ? X : n1(nx); Y = U === "H" ? Y : n1(ny); } else { out += eb; last = lo; X = U === "V" ? X : n1(X + r[r.length - (U === "H" ? 1 : 2)]); Y = U === "H" ? Y : n1(Y + r[r.length - 1]); }
    x = nx; y = ny; if (U === "M") { sx = x; sy = y; SX = X; SY = Y; cmd = rel ? "l" : "L"; } }
  return ` d="${out}"`; }).replace(/ stroke-linecap="round" stroke-linejoin="round"/g, "");
// and then the whole picture: a shape drawn more than once is kept once, and what every part repeats is said once on the picture
const pack = (s, id) => { const seen = {}; s.replace(/<path d="([^"]{44,})"/g, (_, d) => { seen[d] = (seen[d] || 0) + 1; }); let k = 0, kept = ""; const name = {};
  s = s.replace(/<path d="([^"]{44,})"/g, (m, d) => { if (seen[d] < 2) return m; if (!name[d]) { name[d] = `${id}p${k++}`; kept += `<path id="${name[d]}" d="${d}"/>`; } return `<use href="#${name[d]}"`; });
  return s.replace("<defs>", "<defs>" + kept).replace(/ fill="none"/g, "").replace("<svg ", '<svg fill="none" ').replace(/#([0-9A-F])\1([0-9A-F])\2([0-9A-F])\3"/g, '#$1$2$3"').replace(/ transform="translate\(0 0\)"/g, "").replace(/"translate\(0 0\) /g, '"')
    .replace(/ class="sa ([^"]*)" style="([^"]*)animation-duration:([^;"]*)(?:;animation-delay:([^;"]*))?"/g, (_, a, b, d, w) => ` class="sa ${a} s-atl-q" style="${b}--q:${d}${w ? ";--w:" + w : ""}"`).replace(/(["\s,(:;-])0\.(\d)/g, "$1.$2"); };

const L = {sea: [[0, "#BFF5EC"], [.22, "#79DBE0"], [.55, "#43B4CC"], [1, "#2F8FB4"]], sun: "#FFFFFF", surf: "#EBFFFA", haze: "#5CC0D2", deep: "#1D5E80",
  f1: "#74C9D8", f1s: "#62BACD", f1h: "#92D9E2", f2: "#57AFC8", f2s: "#4399B6", f2h: "#7CC9D8", fw: "#4A9FBA", plain: [[0, "#5DB9CB"], [1, "#A9D6C6"]],
  rock: "#5A93A4", rockHi: "#86B9BD", rockSh: "#3B6F8B", rockDk: "#2B5673",
  mb: "#F6F7EF", mbh: "#FFFFFF", mbs: "#D3E4E2", mbd: "#A9CAD0", mbx: "#7CA7B6", wall: "#BBD5D8", dome: "#4CCBBC", domeH: "#8FE8D8", domeS: "#2C9E9C", domeX: "#1F7F84",
  gold: "#F4C452", goldH: "#FFE79B", goldS: "#CC8F2C", win: [[0, "#1E5674"], [1, "#4590A8"]], winH: "#5BA6BA", cry: "#A6F5EE", cryH: "#F2FFFD", cryS: "#4FCFD0", glow: "#FFFFFF",
  sand: [[0, "#E9D7AB"], [.5, "#F6E6C0"], [1, "#EBD5A4"]], sandH: "#FDF3D8", sandS: "#DDC390", slab: "#E4E2D2", slabS: "#C2BFA8", slabD: "#A39C7E",
  moss: "#5FAE7C", mossH: "#93CF97", mossS: "#3C8268", kelp: "#5C9A4E", kelpH: "#93BF5E", kelpS: "#3A7550", bulb: "#C9CE6A", blue: "#155A80", blueS: "#0F4566", ink: "#0B3247",
  shade: "#0E4A66", clay: "#D8784C", clayH: "#F0A273", clayS: "#A9512F", octo: "#B9594A", octoH: "#DD8A70", octoS: "#8A3B38",
  tSh: "#8A6B44", tShH: "#B9945C", tShS: "#5F4A34", tSk: "#7FB58E", tSkH: "#B8DCAE", tSkS: "#4D8871", tLn: "#E6DDAE", manta: "#2F6F94", mantaH: "#6FAFC8", mantaS: "#22577A", jelly: "#F7B7DC", jellyH: "#FFFFFF", bub: "#FFFFFF"};
const D = {sea: [[0, "#124466"], [.25, "#0C3052"], [.6, "#092340"], [1, "#071A32"]], sun: "#8AD8FF", surf: "#3F86AA", haze: "#0D3556", deep: "#061226",
  f1: "#113A5A", f1s: "#0E314E", f1h: "#174868", f2: "#0E304E", f2s: "#0B2742", f2h: "#164261", fw: "#58D8EA", plain: [[0, "#0D3150"], [1, "#1B4460"]],
  rock: "#244A68", rockHi: "#3C6C8A", rockSh: "#173550", rockDk: "#0F253E",
  mb: "#94AAC3", mbh: "#C2DAE6", mbs: "#6D88A6", mbd: "#4F6C8C", mbx: "#345070", wall: "#4A6B90", dome: "#1F7C88", domeH: "#4DB6B8", domeS: "#155C6E", domeX: "#0F4457",
  gold: "#DDAB48", goldH: "#FFE08A", goldS: "#8E662B", win: [[0, "#4FD6EA"], [1, "#D8FFFF"]], winH: "#EFFFFF", cry: "#7DF2F6", cryH: "#F2FFFF", cryS: "#2EB8CC", glow: "#7AF3FF",
  sand: [[0, "#33506A"], [.5, "#2B4460"], [1, "#1E3450"]], sandH: "#4E7086", sandS: "#223A55", slab: "#5F7C92", slabS: "#3E5A74", slabD: "#263F5A",
  moss: "#2C6E66", mossH: "#48988A", mossS: "#1B4B50", kelp: "#1D4F50", kelpH: "#33756A", kelpS: "#133A44", bulb: "#4E8F80", blue: "#0E3A5E", blueS: "#0A2B48", ink: "#06182C",
  shade: "#04101F", clay: "#8A4C48", clayH: "#B56F60", clayS: "#5A3038", octo: "#8A4458", octoH: "#B86C78", octoS: "#5A2C44",
  tSh: "#4E4A44", tShH: "#77705A", tShS: "#312F38", tSk: "#3C7470", tSkH: "#74A898", tSkS: "#275458", tLn: "#93A58E", manta: "#1C5278", mantaH: "#4488A8", mantaS: "#153F60", jelly: "#8FF2FA", jellyH: "#FFFFFF", bub: "#BFF6FF"};

module.exports = (dk, o = {}) => {
  const tall = !!o.tall, NO = o.no || "03", OF = o.of || 10, KIND = o.kind || "FOUNDER", c = dk ? D : L, id = "a" + (dk ? "d" : "l") + (tall ? "t" : "");
  const u = x => `url(#${id}${x})`, Y1 = tall ? 844 : 800, X0 = tall ? -130 : 0, X1 = tall ? 520 : W;
  let defs = "", uid = 0;
  const def = (n, inner) => { defs += `<g id="${id}${n}">${inner}</g>`; return n; };
  const use = (n, x = 0, y = 0, rot = 0, sx = 1, sy = sx, more = "") => `<use href="#${id}${n}" transform="${TF(x, y, rot, sx, sy)}"${more ? " " + more : ""}/>`;
  // a coral's colours: its shade, itself, its lit side and its tips (at night only the tips are bright)
  const cc = col => dk ? {s: mx(col, "#081C38", .74), b: mx(col, "#0C2648", .52), h: mx(col, "#123458", .28), t: mx(col, "#FFFFFF", .3)} : {s: mx(col, "#3A2A6A", .3), b: col, h: mx(col, "#FFFFFF", .34), t: mx(col, "#FFFFFF", .68)};
  const RED = cc("#F0645C"), PINK = cc("#F58CB4"), MAG = cc("#D8509E"), ORA = cc("#F7984A"), YEL = cc("#F6CB50"), VIO = cc("#9577E0"), LIL = cc("#BBA4F2"), TEAL = cc("#38BBAA"), CRM = cc("#F8DDBB"), GRN = cc("#8CC75E");
  defs += lin(id + "sea", c.sea) + rad(id + "ray", [[0, c.sun, dk ? .1 : .62], [.5, c.sun, dk ? .045 : .26], [1, c.sun, 0]]) + rad(id + "g", [[0, c.glow, .85], [.35, c.glow, .34], [1, c.glow, 0]]) + rad(id + "wg", [[0, "#FFE08A", .7], [1, "#FFD36A", 0]]) + lin(id + "win", c.win) + lin(id + "sand", c.sand) + lin(id + "plain", [[0, c.plain[0][1], 0], [.35, mx(c.plain[0][1], c.plain[1][1], .35), .9], [1, c.plain[1][1]]])
    + lin(id + "cry", [[0, c.cryH], [.45, c.cry], [1, c.cryS]], 1, .6) + lin(id + "gold", [[0, c.goldH], [.5, c.gold], [1, c.goldS]]);

  // ======================================================================= stone, growth and rock
  // green growth lying along a ledge, hanging over its edge in uneven tongues
  const moss = (x0, x1, y, h, dir = 1) => { const w = x1 - x0, n = Math.max(3, Math.round(w / 7)), top = [], bot = []; for (let i = 0; i <= n; i++) { const t = i / n, e = Math.sin(Math.PI * Math.min(1, t * 1.2 + .08)); top.push([x0 + w * t, y - 1.6 - R(0, 1.6) * e]); bot.push([x0 + w * t, y + (i % 2 ? h * R(.45, 1) : h * R(.08, .3)) * (.35 + .65 * e)]); }
    return P(smooth(top.concat(bot.slice().reverse()), true), c.mossS) + P(smooth(top.concat(bot.slice().reverse().map(([x, yy]) => [x - .8, y + (yy - y) * .58])), true), c.moss) + Sk(smooth(top.slice(0, -1), false), c.mossH, 1.5); };
  // a rock with a lit top, a middle face and a face in shade
  const ROCK = [[[-.5, 0], [-.54, -.3], [-.41, -.72], [-.16, -1], [.2, -.94], [.43, -.66], [.53, -.24], [.5, 0]], [[-.5, 0], [-.5, -.42], [-.3, -.88], [.02, -1], [.3, -.8], [.46, -.6], [.5, -.3], [.52, 0]], [[-.52, 0], [-.5, -.22], [-.44, -.6], [-.2, -.86], [.12, -1], [.4, -.82], [.54, -.36], [.5, 0]]];
  const boulder = (x, y, w, h, k = 0, t = [c.rock, c.rockHi, c.rockSh]) => { const j = v => R(-v, v), at3 = (a, b) => [x + (a + j(.03)) * w, y + (b ? (b + j(.03)) * h : 0)], q = ROCK[k % 3].map(([a, b]) => at3(a, b)), m2 = at3(-.29, -.62), m1 = at3(.14, -.7), n = at3(-.2, -.24), f = at3(.2, 0), v = at3(.25, -.32), r = Math.min(w, h) * .07;
    // (each face is a plain polygon with a thick line of its own colour, which rounds its corners)
    const F = (pts, col, k) => P(poly(pts.map(p => [Math.round(p[0]), Math.round(p[1])])), col, `stroke="${col}" stroke-width="${n1(r * k)}"`);
    let s = F(q, t[0], 1.5) + F([q[0], q[1], q[2], m2, n], mx(t[0], t[1], .42), .8) + F([q[2], q[3], q[4], q[5], m1, m2], t[1], 1.2) + F([q[5], q[6], q[7], f, v, m1], t[2], .9) + F([q[6], q[7], f, v], mx(t[2], c.rockDk, .45), .7);
    return s; };
  // green weed that climbs a shaft from its foot: a sleeve of uneven tongues
  const climb = (x, y, w, h) => { const p = [[x - w / 2 - 1, y]]; for (let i = 0; i <= 6; i++) { const q = i / 6; p.push([x - w / 2 + w * q, y - h * (i % 2 ? R(.8, 1) : R(.52, .66)) * (.62 + .38 * Math.sin(q * 3.1 + .6))]); } p.push([x + w / 2 + 1, y]); return P(smooth(p, false) + "Z", c.mossS) + P(smooth(p.map(([a, b]) => [x + (a - x) * .8 - w * .07, y + (b - y) * .72]), false) + "Z", c.moss); };

  // for the finish: a thing that lights up at t seconds and stays lit until near the end
  const FIN = 8, wake = (t, inner, cls = "s-f-fade") => `<g class="sa s-f-on ${cls}" opacity="0" style="--t:${n1(t)}s;--l:${n1(FIN - .1 - t)}s">${inner}</g>`;
  const WL = "#FFF0B4", WG = "#FFD36A", lamp = (d, w = 7) => Sk(d, WG, w, op(dk ? .5 : .42)) + P(d, WL);

  // ======================================================================= the palace, drawn round (0, 0): the middle of its terrace floor
  // the parts it repeats are kept once: a column, a baluster, a tower window, a round temple
  def("col", P("M-7.2 -9L-6 -130H6L7.2 -9Z", c.mb) + P("M1.6 -130H6L7.2 -9H2.2Z", c.mbs) + P("M4.6 -130H6L7.2 -9H5.4Z", c.mbd) + Sk("M-3.4 -128L-4 -11M-.6 -128V-11M2.4 -128L2.8 -11", c.mbd, .9, op(.65)) + P("M-7 -9L-5.8 -130H-4.4L-5.3 -9Z", c.mbh)
    + P(rect(-10, -4, 20, 4), c.mbs) + P("M-9 -4Q-10.6 -6.6 -8.6 -9H8.6Q10.6 -6.6 9 -4Z", c.mb) + P("M2 -9H8.6Q10.6 -6.6 9 -4H2Z", c.mbs)
    + P("M-8 -130Q0 -127 8 -130V-134H-8Z", c.mbs) + P(circ(-8.6, -132, 3.5) + circ(8.6, -132, 3.5) + rect(-9, -135.6, 18, 3.4), c.mb) + Sk("M-8.4 -132.2a1.3 1.3 0 1 1 -1.2 -1.4M8.4 -132.2a1.3 1.3 0 1 0 1.2 -1.4", c.mbx, .9) + P(rect(-11, -140, 22, 4), c.mb) + P(rect(-11, -137, 22, 1.2), c.mbd));
  def("bal", P("M-2.6 0h5.2l-1 -3l1.6 -3.4l-1.6 -3.4h-3.2l-1.6 3.4l1.6 3.4Z", c.mb) + P("M.6 0h2l-1 -3l1.6 -3.4l-1.6 -3.4h-1Z", c.mbd));
  def("tw", P("M-10.5 1V-19A10.5 10.5 0 0 1 10.5 -19V1Z", c.mbd) + P("M-10.5 1V-19A10.5 10.5 0 0 1 0 -29.5V-26.6A7.6 7.6 0 0 0 -7.6 -19V1Z", c.mbh) + P("M-7.6 0V-19A7.6 7.6 0 0 1 7.6 -19V0Z", u("win")) + P("M-7.6 -19A7.6 7.6 0 0 1 7.6 -19V-14Q0 -20 -7.6 -14Z", c.shade, op(dk ? 0 : .35)) + P(rect(-13, 0, 26, 3.4), c.gold) + P(rect(-13, 2.6, 26, 1.2), c.goldS));
  // a round temple: a ring of columns under a low ribbed dome, w wide
  const tholos = (w, broken) => { const ch = w * .62, r = w * .45, y0 = -7, y1 = y0 - ch, dH = w * .36; let s = P(rect(-w * .57, -3.5, w * 1.14, 3.5), c.mbs) + P(rect(-w * .53, -7, w * 1.06, 3.6), c.mb) + P(rect(w * .12, -7, w * .41, 3.6), c.mbs);
    s += P(rect(-r, y1, r * 2, ch), dk ? c.wall : c.mbx) + P(rect(-r * .62, y1, r * 1.24, ch), u("win"));
    [-.6, 0, .6].forEach(t => { s += P(rect(r * t - 1.6, y1, 3.2, ch), c.mbd, op(.8)); });
    [-78, -46, -15, 15, 46, 78].forEach(a => { const s0 = Math.sin(a * Math.PI / 180), k = Math.cos(a * Math.PI / 180), cw = 2.6 + 2.6 * k, x = r * s0; s += P(rect(x - cw / 2, y1, cw, ch), c.mb) + P(rect(x + cw * .12, y1, cw * .38, ch), c.mbd) + P(rect(x - cw * .75, y1, cw * 1.5, 2.6) + rect(x - cw * .75, y0 - 2, cw * 1.5, 2), c.mbs); });
    s += P(rect(-w * .54, y1 - 7, w * 1.08, 7), c.mb) + P(rect(w * .1, y1 - 7, w * .44, 7), c.mbs) + P(rect(-w * .54, y1 - 1.6, w * 1.08, 1.6), c.gold) + P(rect(-w * .57, y1 - 9.4, w * 1.14, 3), c.mbs);
    const yb = y1 - 9.4, rx = w * .5; s += P(`M${PT(-rx, yb)}A${n1(rx)} ${n1(dH)} 0 0 1 ${PT(rx, yb)}Z`, c.dome) + P(`M${PT(-rx * .92, yb)}A${n1(rx * .92)} ${n1(dH * .98)} 0 0 1 ${PT(-rx * .1, yb - dH * .98)}A${n1(rx * .5)} ${n1(dH * .98)} 0 0 0 ${PT(-rx * .55, yb)}Z`, c.domeH, op(.75)) + P(`M${PT(0, yb - dH)}A${n1(rx)} ${n1(dH)} 0 0 1 ${PT(rx, yb)}H${n1(rx * .36)}A${n1(rx * .36)} ${n1(dH)} 0 0 0 ${PT(0, yb - dH)}Z`, c.domeS);
    s += Sk([-.94, -.5, .5, .94].map(t => `M${PT(rx * t, yb)}A${n1(rx * Math.abs(t))} ${n1(dH)} 0 0 ${t < 0 ? 1 : 0} ${PT(0, yb - dH)}`).join("") + `M0 ${n1(yb)}V${n1(yb - dH)}`, c.gold, 1.3) + P(rect(-rx - 1.5, yb - 1.8, rx * 2 + 3, 2.4), c.gold);
    if (!broken) s += P(rect(-3, yb - dH - 4, 6, 5), c.goldS) + P(rect(-3, yb - dH - 4, 2.6, 5), c.gold) + P(`M0 ${n1(yb - dH - 15)}C4.6 ${n1(yb - dH - 10)} 4.6 ${n1(yb - dH - 5)} 0 ${n1(yb - dH - 3.4)}C-4.6 ${n1(yb - dH - 5)} -4.6 ${n1(yb - dH - 10)} 0 ${n1(yb - dH - 15)}Z`, c.gold) + P(`M0 ${n1(yb - dH - 15)}C4.6 ${n1(yb - dH - 10)} 4.6 ${n1(yb - dH - 5)} 0 ${n1(yb - dH - 3.4)}Z`, c.goldS);
    return s; };
  def("th", tholos(54)); def("tb", tholos(54).replace(new RegExp(`fill="url\\(#${id}win\\)"`), `fill="${dk ? "#0E2C48" : "#2C6684"}"`));
  // a tower: a marble shaft with windows and a round temple on top; or broken off, with its rough top open
  const tower = (x, h, w, o = {}) => { const l = -w / 2; let s = "", j = "";
    if (o.broken) { const cut = [[l, -h + 10], [l + w * .1, -h + 2], [l + w * .24, -h + 7], [l + w * .36, -h - 7], [l + w * .52, -h - 12], [l + w * .6, -h + 4], [l + w * .76, -h + 9], [l + w * .86, -h + 24], [-l, -h + 30]];
      // the hollow inside, its far wall seen over the broken edge
      s += P(poly([[l + 3, -h + 14], [l + 4, -h - 4], [l + w * .2, -h - 14], [l + w * .34, -h - 8], [l + w * .6, -h - 22], [l + w * .8, -h - 6], [-l - 3, -h + 4], [-l - 3, -h + 40]]), c.mbx) + P(poly([[l + 8, -h + 20], [l + 9, -h + 4], [l + w * .5, -h - 4], [-l - 8, -h + 10], [-l - 8, -h + 40]]), c.shade, op(.55));
      s += P(poly(cut.concat([[-l, 0], [l, 0]])), c.mb) + P(poly([[l + w * .6, -h + 4], [l + w * .76, -h + 9], [l + w * .86, -h + 24], [-l, -h + 30], [-l, 0], [l + w * .6, 0]]), c.mbs) + Sk("M" + cut.map(p => PT(p[0], p[1])).join("L"), c.mbh, 2.2);
      s += Sk(`M${PT(l + w * .52, -h - 8)}l-5 16l6 12l-4 15`, c.mbx, 1.2); }
    else s += P(rect(l, -h, w, h), c.mb) + P(rect(l + w * .6, -h, w * .4, h), c.mbs) + P(rect(-l - 4, -h, 4, h), c.mbd) + P(rect(l, -h, 3, h), c.mbh);
    seed(o.s || 5); for (let y = -16; y > -h + (o.broken ? 34 : 14); y -= 13) { const a = Math.round(y / 13) % 2 ? .22 : .06; j += seg(l + 1, y, l + w * (.1 + R(0, .12)), y) + seg(-l - w * (.16 + R(0, .14)), y, -l - 1, y) + seg(l + w * a, y, l + w * a, y - 13) + seg(-l - w * a, y, -l - w * a, y - 13); }
    s += Sk(j, c.mbd, 1, op(.75));
    s += P(rect(l - 3, -9, w + 6, 9), c.mbs) + P(rect(l - 3, -9, w + 6, 2), c.mb);
    const k = w / 54, W0 = t => `M${n1(-7.6 * k)} ${t}V${n1(t - 19 * k)}A${n1(7.6 * k)} ${n1(7.6 * k)} 0 0 1 ${n1(7.6 * k)} ${n1(t - 19 * k)}V${t}Z`;
    (o.win || []).forEach(y => { s += use("tw", 0, y, 0, k) + wake(3.5 + y / 100 + Math.abs(x) / 900, lamp(W0(y), 5)); });
    if (dk) s += Sk((o.win || []).map(W0).join(""), c.glow, 6, op(.16));
    if (!o.broken) { s += P(rect(l, -h + 4, w, 5), c.mbx, op(.45)) + P(rect(l - 5, -h - 6, w + 10, 10), c.mb) + P(rect(l + w * .55, -h - 6, w * .45 + 5, 10), c.mbs) + P(rect(l - 5, -h + 2, w + 10, 2.4), c.gold) + P(rect(l - 7, -h - 8, w + 14, 3), c.mbh); s += use("th", 0, -h - 8, 0, w / 54) + wake(2.1 + Math.abs(x) / 900, P(rect(-13 * k, -h - 8 - 40 * k, 6.4 * k, 33 * k) + rect(-3.6 * k, -h - 8 - 40 * k, 7.2 * k, 33 * k) + rect(6.6 * k, -h - 8 - 40 * k, 6.4 * k, 33 * k), WL) + `<ellipse cy="${n1(-h - 8 - 24 * k)}" rx="${n1(48 * k)}" ry="${n1(40 * k)}" fill="${u("wg")}"/>`); }
    return at(x, 0, s); };
  // crystals growing in a cluster out of the stone
  const shard = (x, y, h, w, rot) => at(x, y, P(poly([[-w, 2], [-w * .9, -h * .78], [-w * .1, -h], [w * .9, -h * .74], [w, 2]]), c.cry) + P(poly([[w * .1, 2], [w * .16, -h * .7], [-w * .1, -h], [w * .9, -h * .74], [w, 2]]), c.cryS) + P(poly([[-w * .9, -h * .78], [-w * .1, -h], [w * .16, -h * .7], [-w * .5, -h * .66]]), c.cryH) + P(poly([[-w * .72, -h * .1], [-w * .66, -h * .6], [-w * .34, -h * .56], [-w * .36, -h * .04]]), c.cryH, op(.7)), rot);
  const cluster = (x, y, k, m = 1) => shard(x - 9 * m * k, y, 42 * k, 5.5 * k, -15 * m) + shard(x + 10 * m * k, y, 50 * k, 6 * k, 13 * m) + shard(x, y, 84 * k, 9.5 * k, -2 * m) + shard(x + 5 * m * k, y, 26 * k, 5 * k, 24 * m) + shard(x - 6 * m * k, y, 22 * k, 4.4 * k, -30 * m);

  // o = {half: the terrace's half width, towers: [...], stair: {n, w0, dw, h}, clusters}
  const palace = o => { let s = "", f = ""; const TH = o.half, dyb = -266, DR = 112, DH = 104, PI = Math.PI / 180;
    // ---- towers behind the hall
    s += o.towers.map(t => tower(t[0], t[1], t[2], t[3])).join("");
    // ---- the stepped block and the drum the dome stands on
    s += P(rect(-128, -198, 256, 40), c.mbs) + P(rect(48, -198, 80, 40), c.mbd) + P(rect(-132, -194, 264, 5), c.mb) + P(rect(-132, -190, 264, 2.4), c.gold)
      + P(rect(-112, -224, 224, 30), c.mb) + P(rect(42, -224, 70, 30), c.mbs) + P(rect(-116, -229, 232, 7), c.mb) + P(rect(44, -229, 72, 7), c.mbs) + P(rect(-116, -223, 232, 2.2), c.gold) + P(rect(-112, -220.8, 224, 4), c.shade, op(.14));
    s += P(rect(-98, -264, 196, 35), c.wall) + P(rect(36, -264, 62, 35), c.mbd);
    let dw = "", dc = ""; [-66, -44, -22, 0, 22, 44, 66].forEach(a => { const x = 97 * Math.sin(a * PI), k = Math.cos(a * PI); dw += `M${PT(x - 8 * k, -231)}V-250A${n1(8 * k)} 8 0 0 1 ${PT(x + 8 * k, -250)}V-231Z`; });
    [-77, -55, -33, -11, 11, 33, 55, 77].forEach(a => { const x = 97 * Math.sin(a * PI), k = .35 + .65 * Math.cos(a * PI); dc += P(rect(x - 4.4 * k, -262, 8.8 * k, 33), c.mb) + P(rect(x + .8 * k, -262, 3.6 * k, 33), a > 20 ? c.mbd : c.mbs) + P(rect(x - 5.6 * k, -262, 11.2 * k, 3) + rect(x - 5.6 * k, -232, 11.2 * k, 3), c.mbh); });
    s += P(dw, u("win")) + (dk ? Sk(dw, c.glow, 6, op(.18)) : ""); const dws = dw.split(/(?=M)/); [[3], [2, 4], [1, 5], [0, 6]].forEach((g, i) => { s += wake(1.9 + i * .22, lamp(g.map(q => dws[q]).join(""), 5)); }); s += dc + P(rect(-98, -264, 196, 3), c.shade, op(.2));
    // ---- the great dome: eight panels that turn from the light to the shade, fish-scale tiles, gold ribs
    const dp = (a, t) => [DR * Math.sin(a * PI) * Math.cos(t * PI), dyb - DH * Math.sin(t * PI)];
    const tone = [mx(c.dome, c.domeS, .25), mx(c.dome, c.domeH, .5), c.domeH, mx(c.dome, c.domeH, .55), c.dome, mx(c.dome, c.domeS, .5), c.domeS, mx(c.domeS, c.domeX, .6)];
    for (let i = 0; i < 8; i++) { const a0 = -90 + i * 22.5, a1 = a0 + 22.5, L1 = [], L2 = []; for (let t = 0; t <= 84; t += 12) { L1.push(dp(a0, t)); L2.push(dp(a1, t)); } s += P(smooth(L1, false) + "L" + smooth(L2.reverse(), false).slice(1) + "Z", tone[i]); }
    let sc = ""; for (let r = 0; r < 5; r++) { const t = 7 + r * 12; for (let i = 0; i < 8; i++) { const n = r < 3 ? 2 : 1; for (let k = 0; k < n; k++) { const a0 = -90 + i * 22.5 + k * 22.5 / n, p = dp(a0 + 1.5, t + 5), q = dp(a0 + 22.5 / n - 1.5, t + 5), m = dp(a0 + 11.25 / n, t - 5); sc += `M${PT(p[0], p[1])}Q${PT(m[0], m[1])} ${PT(q[0], q[1])}`; } } }
    s += Sk(sc, c.domeX, 1.3, op(dk ? .5 : .34));
    // one panel has fallen in: the dark (or, by night, the light) inside shows through, with the far ribs
    const hole = [[23.5, 50], [25, 41], [23.6, 33], [27, 24], [33, 20], [37, 25], [44, 22], [43, 33], [44.2, 43], [38, 47], [35, 54], [29, 52]].map(([a, t]) => dp(a, t));
    s += P(poly(hole), dk ? "#8FF1F8" : c.deep) + (dk ? P(poly(hole.map(([x, y]) => [x * .5 + 28, y * .5 - 164])), "#E6FFFF", op(.8)) : P(poly([hole[2], hole[3], hole[4], hole[5], dp(38, 31), dp(28, 34)]), "#3E8AA0", op(.8))) + Sk(`M${PT(...dp(27, 22))}Q${PT(...dp(31, 36))} ${PT(...dp(32, 52))}M${PT(...dp(24, 38))}Q${PT(...dp(34, 34))} ${PT(...dp(44, 36))}`, dk ? c.domeS : c.domeX, 1.8)
      + Sk("M" + hole.slice(1, 8).map(p => PT(...p)).join("L"), c.domeH, 1.6) + Sk(`M${PT(...hole[3])}l-7 9l2 8M${PT(...hole[0])}l-8 -5l-3 -7`, c.domeX, 1.3);
    s += wake(1.8, P(poly(hole), WL) + Sk("M" + hole.map(p => PT(...p)).join("L") + "Z", WG, 5, op(.45)));
    let ribs = "", gl = ""; [-67.5, -45, -22.5, 0, 22.5, 45, 67.5].forEach(a => { const rx = DR * Math.abs(Math.sin(a * PI)), sw = a < 0 ? 1 : 0; ribs += a === 45 ? `M${PT(...dp(45, 0))}A${n1(rx)} ${DH} 0 0 0 ${PT(...dp(45, 25))}M${PT(...dp(45, 41))}A${n1(rx)} ${DH} 0 0 0 ${PT(...dp(45, 84))}` : a ? `M${PT(...dp(a, 0))}A${n1(rx)} ${DH} 0 0 ${sw} ${PT(...dp(a, 84))}` : `M0 ${dyb}V${dyb - DH}`; if (a < 10) gl += a ? `M${PT(dp(a, 2)[0] - 1, dp(a, 2)[1])}A${n1(rx)} ${DH} 0 0 ${sw} ${PT(dp(a, 80)[0] - 1, dp(a, 80)[1])}` : `M-1 ${dyb - 2}V${dyb - DH + 4}`; });
    s += Sk(ribs, c.goldS, 4) + Sk(ribs, c.gold, 3) + Sk(gl, c.goldH, 1);
    s += P(rect(-119, -270, 238, 9), c.gold) + P(rect(-119, -270, 238, 2.6), c.goldH) + P(rect(-119, -263, 238, 2.2), c.goldS) + P(rect(44, -270, 75, 9), c.goldS, op(.5)) + P([-67.5, -45, -22.5, 0, 22.5, 45, 67.5].map(a => circ(DR * Math.sin(a * PI), -271, 3.6)).join(""), c.gold);
    // ---- the lantern, and the crystal held in a gold cup
    s += P(rect(-22, -374, 44, 5), c.gold) + P(rect(4, -374, 18, 5), c.goldS, op(.6)) + P(rect(-17, -400, 34, 27), c.wall) + P("M-9 -374V-389A4 4 0 0 1 -1 -389V-374ZM3 -374V-389A4 4 0 0 1 11 -389V-374Z", u("win")) + wake(1.7, lamp("M-9 -374V-389A4 4 0 0 1 -1 -389V-374ZM3 -374V-389A4 4 0 0 1 11 -389V-374Z", 3)) + P(rect(-18, -400, 5, 27) + rect(-2, -400, 4, 27), c.mb) + P(rect(12, -400, 6, 27), c.mbs) + P(rect(-21, -404, 42, 5), c.mb) + P(rect(4, -404, 17, 5), c.mbs)
      + P("M-24 -403Q-14 -420 0 -422Q14 -420 24 -403Z", c.gold) + P("M3 -422Q15 -419 24 -403H10Q9 -414 3 -422Z", c.goldS) + P("M-18 -405Q-11 -416 -3 -419Q-9 -412 -10 -405Z", c.goldH) + P(rect(-24, -404.5, 48, 2.6), c.goldS)
      + P(rect(-4.5, -432, 9, 12), c.gold) + P(rect(1, -432, 3.5, 12), c.goldS) + P(ell(0, -425, 8, 2.6), c.gold);
    f += PV("s-pulse", 0, -462, `<circle r="74" fill="${u("g")}"/>`, "animation-duration:5s");
    const cr = P(poly([[-12, -434], [-13, -470], [-3, -490], [2, -492], [13, -468], [12, -434]]), c.cry) + P(poly([[2, -434], [3, -464], [2, -492], [13, -468], [12, -434]]), c.cryS) + P(poly([[-13, -470], [-3, -490], [2, -492], [3, -464], [-5, -460]]), c.cryH) + P(poly([[-9, -438], [-9, -458], [-5, -455], [-5, -438]]), c.cryH, op(.85)) + P(poly([[6, -438], [7, -462], [10, -464], [9.6, -438]]), c.cry, op(.8));
    f += cr + P("M-17 -442Q0 -435 17 -442L12.5 -431Q0 -426.4 -12.5 -431Z", c.gold) + P("M3 -437.4Q11 -438.4 17 -442L12.5 -431Q8 -429.2 3 -428.7Z", c.goldS) + Sk("M-16 -442L-14.4 -454M16 -442L14.4 -454M-6 -438.6L-6.4 -449M6 -438.6L6.4 -449", c.gold, 2.4) + P(circ(-14.3, -455, 2.2) + circ(14.3, -455, 2.2) + circ(-6.4, -450, 1.8) + circ(6.4, -450, 1.8), c.goldH);
    s += f; s += moss(-117, -58, -260, 20) + moss(88, 117, -260, 13);
    // ---- the hall: a wall in the shade of its porch, seven tall doors, eight columns
    s += P(rect(-150, -142, 300, 142), c.wall) + P(rect(70, -142, 80, 142), c.mbd, op(.6));
    let afr = "", door = "", inn = ""; for (let i = 0; i < 7; i++) { const x = -114 + i * 38; afr += `M${x - 12.4} -4V-94A12.4 12.4 0 0 1 ${x + 12.4} -94V-4Z`; door += `M${x - 9.8} -4V-94A9.8 9.8 0 0 1 ${x + 9.8} -94V-4Z`; inn += `M${x - 5} -4V-82A5.4 5.4 0 0 1 ${x + 5.8} -82V-4Z`; }
    defs += `<clipPath id="${id}door"><path d="${door}"/></clipPath>`;
    s += P(afr, c.mbs) + P(door, u("win")) + P(inn, c.winH, op(dk ? .75 : .32));
    if (dk) s += Sk(door, c.glow, 8, op(.16)) + P(rect(-150, -6, 300, 6), c.glow, op(.22));
    { const ds = door.split(/(?=M)/); [[3], [2, 4], [1, 5], [0, 6]].forEach((g, i) => { s += wake(2.5 + i * .28, lamp(g.map(q => ds[q]).join(""), 8)); }); }
    // fish that live in there, crossing behind the columns
    s += `<g clip-path="${u("door")}">${o.fish || ""}</g>`;
    s += P(rect(-150, -142, 300, 22), c.shade, op(dk ? .34 : .16)) + P(rect(-150, -142, 300, 9), c.shade, op(dk ? .3 : .16));
    let key = ""; for (let i = 0; i < 7; i++) { const x = -114 + i * 38; key += poly([[x - 3.4, -111], [x + 3.4, -111], [x + 2.4, -102], [x - 2.4, -102]]); } s += P(key, c.gold);
    s += P(rect(-160, -4, 320, 4), c.mbh) + P(rect(-160, 0, 320, 5), c.mbs);
    for (let i = 0; i < 8; i++) s += use("col", -133 + i * 38, 0);
    if (dk) { let e = ""; for (let i = 0; i < 8; i++) { const x = -133 + i * 38; if (i < 7) e += seg(x + 6.4, -96, x + 7.4, -12); if (i) e += seg(x - 6.4, -96, x - 7.4, -12); } s += Sk(e, c.glow, 1.8, op(.55)); }
    [[-133, 34], [-95, 17], [133, 26], [57, 13]].forEach(([x, h]) => { s += climb(x, 1, 20, h); });
    // a piece is out of one column, and another has a crack
    s += P("M100.4 -62l-7.6 4l3 6l-3.8 7l5 5l3.6 -.6Z", c.wall) + Sk("M92.8 -58l3 6l-3.8 7l5 5", c.mbx, 1.2) + Sk("M-61 -92l5 7l-3 8l5 9", c.mbx, 1.2);
    // ---- the entablature: its painted frieze has the running scroll the number's stone has. The right end has broken away.
    s += P("M-161 -141H161V-150H-161Z", c.mb) + P(rect(60, -150, 101, 9), c.mbs) + Sk("M-161 -146H161", c.mbd, 1) + P(rect(-160, -164, 320, 14), c.blue) + Sk(scroll(-157, 112, -152.6, 7), c.gold, 1.7) + P(rect(-161, -151.4, 322, 2), c.gold)
      + P(poly([[113, -165], [118, -160], [115, -155], [122, -149], [162, -149], [162, -165]]), c.mbs) + P(poly([[119, -163], [124, -158], [121, -154], [127, -150], [160, -150], [160, -163]]), c.mbd) + Sk("M113 -165l5 5l-3 5l7 6", c.mbh, 1.6) + Sk("M134 -162l5 6l-2 6M150 -163l-3 7", c.mbx, 1.1);
    // ---- the pediment, with a trident and two dolphins in relief; its right corner has gone
    const ped = [[-174, -168], [0, -230], [128, -184], [131, -178], [138, -179], [142, -173], [150, -172], [152, -168]];
    s += P(poly(ped), c.mb) + P(poly([[-146, -169], [0, -221], [118, -179], [124, -169]]), c.mbs) + P(poly([[0, -221], [118, -179], [124, -169], [14, -169]]), c.mbd, op(.55)) + Sk("M-146 -169.4L0 -221.4L118 -179.4", c.mbx, 1.4, op(.7)) + Sk("M-174 -169L0 -231L128 -185", c.mbh, 2.2) + Sk("M128 -184l3 6l7 -1l4 6l8 1", c.mbd, 1.6);
    s += P(rect(-166, -169, 318, 5), c.mb) + P(rect(-164, -164, 314, 1.8), c.gold); let den = ""; for (let x = -158; x < 108; x += 8) den += rect(x, -162.4, 4.4, 3); s += P(den, c.mbs) + Sk("M88 -194l-6 8l4 7l-5 9", c.mbx, 1.2);
    s += Sk("M0 -171V-210M-13 -203V-192Q-13 -184 0 -184Q13 -184 13 -192V-203", c.goldS, 4.4) + Sk("M0 -171V-210M-13 -203V-192Q-13 -184 0 -184Q13 -184 13 -192V-203", c.gold, 3) + P("M0 -219l-4.6 10h9.2ZM-13 -211l-3.8 9h7.6ZM13 -211l-3.8 9h7.6Z", c.gold);
    const dol = `${P("M-27 6C-24 -2 -12 -10 2 -9C10 -8.4 17 -4 21 1L28 3.4C28.6 4.8 26 5.4 21 5.4C14 7 4 4 -8 5C-15 5.6 -21 7.6 -25 9.4L-31 14.6C-31.6 11.6 -31 9.8 -29.4 8.4C-31.6 7.4 -33.6 5.4 -34 3C-31.4 3 -29 4.2 -27 6Z", c.mb)}${P("M-3 -9C-4.6 -12.6 -8 -14.6 -11.4 -14.4C-9.6 -12 -9.6 -9.6 -9 -7.4Z", c.mb)}${P("M7 4.6C4.6 8.4 .6 10.6 -3 10.4C-.6 8 .4 5.6 1.4 3.6Z", c.mbh)}${Sk("M-8 5C4 4 14 7 21 5.4", c.mbx, 1.1)}`;
    s += at(-52, -180, dol, -6, .8) + at(52, -180, dol, 6, -.8, .8);
    s += P("M-174 -168C-182 -174 -181 -184 -174 -188C-167 -184 -166 -174 -174 -168Z", c.gold) + Sk("M-174 -170V-184M-174 -172Q-179 -175 -178.4 -181M-174 -172Q-169 -175 -169.6 -181", c.goldS, 1.1);
    s += moss(-172, -120, -165, 11) + moss(-86, -58, -149, 10) + moss(128, 160, -148, 14);
    // ---- the terrace: a wall of low arches on cut stone, a balustrade with gaps
    s += P(rect(-TH, 5, TH * 2, 48), c.mbs) + P(rect(TH * .3, 5, TH * .7, 48), c.mbd, op(.55)); let ta = "", tf = ""; const st = o.stair, sw = st.w0 / 2 + 26; for (let x = sw + 8; x < TH - 10; x += 34) { ta += [x, -x].map(v => `M${n1(v - 9)} 50V30A9 9 0 0 1 ${n1(v + 9)} 30V50Z`).join(""); tf += [x, -x].map(v => `M${n1(v - 12)} 50V30A12 12 0 0 1 ${n1(v + 12)} 30V50Z`).join(""); }
    const TA = ta.split(/(?=M)/), TW = TA.length / 2; let tw2 = ""; for (let i = 0; i < TW; i++) tw2 += wake(3.4 + i * .2, lamp(TA[i * 2] + TA[i * 2 + 1], 5));
    s += P(tf, c.mb) + P(ta, u("win")) + (dk ? Sk(ta, c.glow, 7, op(.17)) : "") + tw2 + P(rect(-TH - 5, -2, TH * 2 + 10, 8), c.mb) + P(rect(TH * .3, -2, TH * .7 + 5, 8), c.mbs) + P(rect(-TH - 5, 5, TH * 2 + 10, 2.6), c.gold) + P(rect(-TH, 7.6, TH * 2, 4), c.shade, op(.16));
    let fj = ""; for (let r = 0; r < 2; r++) for (let x = -TH - 10 + (r ? 20 : 0); x < TH + 12; x += 40) fj += seg(x, 51 + r * 10, x, 61 + r * 10);
    s += P(rect(-TH - 12, 50, TH * 2 + 24, 22), c.mbd) + P(rect(TH * .2, 50, TH * .8 + 12, 22), c.mbx, op(.45)) + Sk(fj + seg(-TH - 12, 61, TH + 12, 61), c.mbx, 1.3) + P(rect(-TH - 12, 50, TH * 2 + 24, 2), c.mbh, op(.7));
    [[-TH + 2, -166], [166, TH - 2]].forEach(([a, z], k) => { let g = ""; for (let x = a; x <= z; x += 8.4) { if (k ? x > z - 44 && x < z - 14 : x > a + 50 && x < a + 60) continue; g += use("bal", x, -2, 0, .86); } s += g + (k ? P(rect(a - 3, -15.6, z - a - 38, 5), c.mb) + P(rect(a - 3, -11.8, z - a - 38, 1.6), c.mbd) + P(poly([[z - 40, -15.6], [z - 34, -14], [z - 36, -10.6], [z - 41, -10.6]]), c.mbs) + P(rect(z - 14, -15.6, 18, 5), c.mb) + P(poly([[z - 36, -2], [z - 34, -7], [z - 22, -9], [z - 17, -2]]), c.mbs) : P(rect(a - 3, -15.6, z - a + 6, 5), c.mb) + P(rect(a - 3, -11.8, z - a + 6, 1.6), c.mbd)); });
    (o.clusters || []).forEach(([x, y, k, m]) => { s += (dk ? AN("s-glow", `<circle cx="${x}" cy="${n1(y - 36 * k)}" r="${n1(74 * k)}" fill="${u("g")}"/>`, `--lo:.55;animation-duration:5s;animation-delay:${m > 0 ? -1 : -3}s`) : "") + cluster(x, y, k, m); });
    s += moss(-TH - 3, -TH + 66, 6, 16) + moss(TH - 104, TH - 40, 6, 13) + moss(TH - 26, TH + 4, 6, 20);
    // light from the doors lies on the terrace and the porch by night
    // ---- the grand stair
    const n = st.n, sh = st.h, X = i => (st.w0 + i * st.dw) / 2; let tr = "", rs = "", ed = "", gap = ""; for (let i = 0; i < n; i++) { const w = X(i), y = i * sh; rs += rect(-w, y + sh * .42, w * 2, sh * .58 + .3); tr += rect(-w, y, w * 2, sh * .46); ed += seg(-w, y + sh * .5, w, y + sh * .5); gap += rect(w * .42, y, w * .58, sh); }
    s += P(rect(-X(0) - 14, 0, X(0) * 2 + 28, 12), c.mbd) + P(tr, c.mbh) + P(rs, c.mbs) + P(gap, c.mbd, op(.42)) + Sk(ed, c.mbd, 1);
    if (dk) s += `<ellipse cx="0" cy="6" rx="${n1(X(n) * .85)}" ry="${n1(n * sh * .62)}" fill="${u("g")}" ${op(.34)}/>`;
    // chips out of the steps' edges, a crack that runs down three of them
    seed(77); let ch = "", cd = ""; for (let i = 1; i < n; i += 1) { if (i % 3 !== 1) continue; const w = X(i), sgn = i % 2 ? 1 : -1, x = sgn * w * R(.3, .92), y = i * sh, k = R(5, 12); ch += `M${PT(x - k, y - .4)}l${n1(k * .4)} ${n1(sh * .5)}l${n1(k * .5)} ${n1(-sh * .1)}l${n1(k * .4)} ${n1(sh * .22)}l${n1(k * .7)} ${n1(-sh * .62)}Z`; cd += `M${PT(x - k * .6, y + sh * .5)}l${n1(k * .5)} ${n1(-sh * .1)}l${n1(k * .4)} ${n1(sh * .22)}`; }
    [[-1, 3], [1, 6], [-1, 9]].forEach(([g, i]) => { const w = X(i), y = i * sh; ch += poly([[g * (w + 1), y - .5], [g * (w - 15), y - .5], [g * (w - 11), y + sh * .5], [g * (w - 5), y + sh * .6], [g * (w + 1), y + sh]]); });
    s += P(ch, c.mbd) + Sk(`M${n1(-X(5) * .4)} ${n1(5 * sh)}l5 ${n1(sh * .9)}l-4 ${n1(sh)}l6 ${n1(sh)}`, c.mbx, 1.3);
    return s; };

  // ======================================================================= far off: the rest of the city, pale with distance
  const T1 = {b: c.f1, s: c.f1s, h: c.f1h}, T2 = {b: c.f2, s: c.f2s, h: c.f2h};
  const lit = (x, y, w, h) => P(rect(x, y, w, h), c.fw, op(dk ? .75 : .5));
  // a temple seen square on: steps, columns with dark between, a gable
  const ftemple = (x, y, w, h, n, t, ruin) => { const ch = h * .56, cw = w / n * .42; let k = "", g = P(rect(x - w * .56, y - h * .07, w * 1.12, h * .07), t.h) + P(rect(x - w * .52, y - h * .12, w * 1.04, h * .05), t.b) + P(rect(x - w * .46, y - h * .12 - ch, w * .92, ch), t.s);
    if (dk) g += lit(x - w * .06, y - h * .12 - ch * .66, w * .12, ch * .66);
    for (let i = 0; i < n; i++) { if (ruin === i) { k += rect(x - w * .47 + i * (w * .94 - cw) / (n - 1), y - h * .12 - ch * .4, cw, ch * .4); continue; } k += rect(x - w * .47 + i * (w * .94 - cw) / (n - 1), y - h * .12 - ch, cw, ch); }
    g += P(k, t.h) + P(rect(x - w * .52, y - h * .12 - ch - h * .08, w * 1.04, h * .08), t.b); const ty = y - h * .2 - ch;
    return g + (ruin != null ? P(poly([[x - w * .54, ty], [x - w * .02, ty - h * .24], [x + w * .12, ty - h * .18], [x + w * .16, ty - h * .1], [x + w * .26, ty - h * .1], [x + w * .3, ty]]), t.h) + P(poly([[x - w * .38, ty - h * .03], [x - w * .02, ty - h * .19], [x + w * .1, ty - h * .13], [x + w * .12, ty - h * .03]]), t.s) : P(poly([[x - w * .54, ty], [x, ty - h * .24], [x + w * .54, ty]]), t.h) + P(poly([[x - w * .38, ty - h * .03], [x, ty - h * .19], [x + w * .38, ty - h * .03]]), t.s)); };
  const fhouse = (x, y, w, h, t) => P(rect(x, y - h, w * .62, h), t.b) + P(rect(x + w * .62, y - h, w * .38, h), t.s) + P(rect(x - 2, y - h - 3, w * .62 + 2, 4), t.h) + P(rect(x + w * .62, y - h - 3, w * .38 + 2, 4), t.b) + (w > 26 ? lit(x + w * .14, y - h * .62, 4, 7) + lit(x + w * .38, y - h * .62, 4, 7) : lit(x + w * .24, y - h * .6, 4, 7));
  // a long arcade that runs away into the distance: each arch smaller than the last
  const farcade = (x0, x1, y0, y1, h0, h1, n, t, gap) => { let g = "", sh = ""; const q = Math.pow(h1 / h0, 1 / n); let s = 0, a = []; for (let i = 0; i <= n; i++) { a.push(s); s += Math.pow(q, i); } const f = v => v / a[n], X = v => x0 + (x1 - x0) * f(v), Y = v => y0 + (y1 - y0) * f(v), Hh = v => h0 + (h1 - h0) * f(v);
    for (let i = 0; i < n; i++) { const xa = X(a[i]), xb = X(a[i + 1]), w = xb - xa, ha = Hh(a[i]), hb = Hh(a[i + 1]), ya = Y(a[i]), yb = Y(a[i + 1]), m = Math.abs(w) * .3, dir = Math.sign(w);
      if (gap === i) { g += poly([[xa, ya], [xa, ya - ha], [xa + w * .16, ya - ha * .96], [xa + w * .2, ya - ha * .74], [xa + w * .14, ya - ha * .6], [xa + w * .2, ya]]); continue; }
      const px = Math.abs(w) * .16 * dir, sp = ha * .62; g += `M${PT(xa, ya + 2)}V${n1(ya - ha)}L${PT(xb, yb - hb)}V${n1(yb + 2)}H${n1(xb - px)}V${n1(ya - sp)}A${n1(Math.abs(w) * .34)} ${n1(Math.abs(w) * .34)} 0 0 ${dir > 0 ? 0 : 1} ${PT(xa + px, ya - sp)}V${n1(ya + 2)}Z`; sh += seg(xa, ya - ha, xb, yb - hb); }
    return P(g, t.b) + Sk(sh, t.h, 3); };
  // a lighthouse in three stages, its lantern gone
  const fpharos = (x, y, h, t) => { const w = h * .3; return P(poly([[x - w * .5, y], [x - w * .4, y - h * .5], [x + w * .4, y - h * .5], [x + w * .5, y]]), t.b) + P(poly([[x + w * .12, y], [x + w * .1, y - h * .5], [x + w * .4, y - h * .5], [x + w * .5, y]]), t.s) + P(rect(x - w * .46, y - h * .53, w * .92, h * .035), t.h) + P(rect(x - w * .27, y - h * .78, w * .54, h * .25), t.b) + P(rect(x + w * .06, y - h * .78, w * .21, h * .25), t.s) + P(rect(x - w * .32, y - h * .8, w * .64, h * .028), t.h)
      + P(poly([[x - w * .17, y - h * .8], [x - w * .17, y - h * .93], [x - w * .06, y - h * .9], [x, y - h * .98], [x + w * .08, y - h * .88], [x + w * .17, y - h * .9], [x + w * .17, y - h * .8]]), t.b) + [.12, .27, .42].map(k => lit(x - w * .14, y - h * k, 5, 9)).join("") + lit(x - w * .08, y - h * .7, 5, 9); };

  // ======================================================================= the seabed
  // sand blown up against something: high at (x, y), thinning out to either side
  const drift = (x0, x1, y, h, k = .5) => { const w = x1 - x0, p = [[x0, y], [x0 + w * k * .45, y - h * .4], [x0 + w * k * .8, y - h * .94], [x0 + w * k, y - h], [x0 + w * (k + (1 - k) * .3), y - h * .74], [x0 + w * (k + (1 - k) * .7), y - h * .2], [x1, y]]; return P(smooth(p, false) + `Q${PT(x0 + w / 2, y + h * .25)} ${PT(x0, y)}Z`, c.sand[1][1]) + Sk(smooth(p.slice(1, 5), false), c.sandH, 2, op(.8)); };
  // the paved avenue: rows of worn slabs that grow toward us, some sunk, some gone, sand lying over its edges
  const avenue = (xa, ya, wa, xb, yb, wb, n) => { seed(208); const rows = [[], []], rw = [], Yv = i => ya + (yb - ya) * Math.pow(i / n, 1.62), at2 = (y, v) => { const t = (y - ya) / (yb - ya); return xa + (xb - xa) * t + v * (wa + (wb - wa) * t); };
    for (let i = 0; i < n; i++) { const y0 = Yv(i), y1 = Yv(i + 1), h = y1 - y0, g = .6 + h * .05, off = i % 2 ? .2 : 0; for (let k = -1; k < 5; k++) { let v0 = Math.max(-1, -1 + (k + off * 2 + (off ? 0 : 0)) * .4 + (off ? .0 : 0)), v1 = Math.min(1, -1 + (k + 1 + off * 2) * .4); if (v1 - v0 < .25) continue; const edge = v0 <= -.98 || v1 >= .98;
        const gone = R(0, 1) < (edge ? .15 : .04); if (gone) continue; const j = () => R(-g, g) * .8, sink = R(0, 1) < .2 ? h * .12 : 0;
        const q = [[at2(y0, v0) + g + j(), y0 + g + sink], [at2(y0, v1) - g + j(), y0 + g + sink + j() * .5], [at2(y1, v1) - g + j(), y1 - g * 1.4], [at2(y1, v0) + g + j(), y1 - g * 1.4 + j() * .4]];
        const z = Math.max(.8, h * .07), q2 = q.map(([x, y], i) => [x + (i % 3 ? -z : z), y + (i < 2 ? z : -z)]); rows[sink ? 1 : 0][i] = (rows[sink ? 1 : 0][i] || "") + poly(q2); rw[i] = z * 2; } }
    // (each slab is a plain polygon with a line of its own colour round it, which softens its corners)
    return rows[0].map((d, i) => { const g = [d || "", rows[1][i] || ""], w = n1(rw[i]), k = n1(1 + rw[i] * .5); return `<g stroke-width="${w}">${P(g[0] + g[1], c.slabD, `stroke="${c.slabD}" transform="translate(.4 ${k})"`)}${P(g[0], c.slab, `stroke="${c.slab}"`)}${P(g[1], c.slabS, `stroke="${c.slabS}"`)}</g>`; }).join(""); };
  // sand ripples and the net of light the surface throws on them
  const ripples = list => { let d = ""; list.forEach(([x, y, w, n]) => { for (let i = 0; i < n; i++) { const ww = w * (1 - Math.abs(i - (n - 1) / 2) / n * .8), x0 = x + R(-5, 5) + i * 7 - ww / 2, yy = y + i * (6 + i * .8), a = ww / 4; d += `M${PT(x0, yy)}Q${PT(x0 + a * .5, yy - 3.4)} ${PT(x0 + a, yy - 1)}T${PT(x0 + a * 2.2, yy - .6)}T${PT(x0 + a * 4, yy + .8)}Q${PT(x0 + a * 3, yy + 3.4)} ${PT(x0 + a * 2.2, yy + 1.4)}T${PT(x0 + a, yy + 1.2)}T${PT(x0, yy)}Z`; } }); return P(d, c.sandS, op(.8)); };
  const net = (x, y, w, h) => { let d = ""; const nx = 5, ny = 3, p = []; for (let r = 0; r <= ny; r++) { p.push([]); for (let i = 0; i <= nx; i++) p[r].push([x + (i + (r % 2) * .5 + R(-.22, .22)) * w / nx, y + (r + R(-.2, .2)) * h / ny]); }
    for (let r = 0; r < ny; r++) for (let i = 0; i < nx; i++) { const a = p[r][i], b2 = p[r + 1][r % 2 ? i + 1 : i], e = p[r][i + 1]; const q = (m, k) => { d += `M${PT(m[0], m[1])}Q${PT((m[0] + k[0]) / 2 + R(-5, 5), (m[1] + k[1]) / 2 + 3)} ${PT(k[0], k[1])}`; }; if (b2) { q(a, b2); q(b2, e); } } return d; };

  // ======================================================================= the seahorse: the stair's statues, and a live one
  // facing left, its curled tail at (0, 0). t: its tones; live: fins that flutter, an eye
  const seahorse = (t, live) => { const cl = [[6, -89], [10.5, -80], [11.5, -70], [6, -58], [2, -47], [3, -35], [8, -24], [10.5, -13], [8, -3], [0, 3], [-8, 0], [-10, -7], [-5.5, -11], [-2, -8]], w = [9, 11, 14, 21, 23, 18, 12.5, 10, 8.4, 6.8, 5.2, 4, 3, 2.2];
    // points along the back line with the way across at each
    const sm = []; for (let i = 0; i < cl.length - 1; i++) for (let k = 0; k < 6; k++) { const g = j => cl[Math.max(0, Math.min(cl.length - 1, j))], T = k / 6, cr = m => .5 * (2 * g(i)[m] + (g(i + 1)[m] - g(i - 1)[m]) * T + (2 * g(i - 1)[m] - 5 * g(i)[m] + 4 * g(i + 1)[m] - g(i + 2)[m]) * T * T + (3 * g(i)[m] - g(i - 1)[m] - 3 * g(i + 1)[m] + g(i + 2)[m]) * T * T * T); sm.push([cr(0), cr(1), w[i] + (w[i + 1] - w[i]) * T]); }
    let ring = "", spi = ""; for (let i = 9; i < sm.length - 8; i += i < 40 ? 4 : 3) { const p = sm[i], a = sm[i - 1], b2 = sm[i + 1], dx = b2[0] - a[0], dy = b2[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, h = p[2] / 2; ring += `M${PT(p[0] + nx * h * .92, p[1] + ny * h * .92)}Q${PT(p[0] + dx / l * 2, p[1] + dy / l * 2)} ${PT(p[0] - nx * h * .92, p[1] - ny * h * .92)}`;
      if (i < 58) { const s0 = i < 44 ? 2.6 : 1.8; spi += poly([[p[0] - nx * (h - .8) - dx / l * 1.8, p[1] - ny * (h - .8) - dy / l * 1.8], [p[0] - nx * (h + s0), p[1] - ny * (h + s0)], [p[0] - nx * (h - .8) + dx / l * 1.8, p[1] - ny * (h - .8) + dy / l * 1.8]]); } }
    const off = (k, m) => smoothLimb(cl.slice(0, 11).map(([x, y], i) => { const a = cl[Math.max(0, i - 1)], b2 = cl[i + 1], dx = b2[0] - a[0], dy = b2[1] - a[1], l = Math.hypot(dx, dy); return [x + dy / l * w[i] * k, y - dx / l * w[i] * k]; }), w.slice(0, 11).map(v => v * m));
    const dors = P("M0 -9C7 -13 13 -10 14.5 -4C16 2 12 9 6 10L0 8Z", t.f) + Sk("M1 -7L11 -8M1 -3.6L14 -3M1 0L14 1.6M1 3.6L11.4 6", t.fl, .9), pec = P("M0 0C3 -5 9 -4.6 9.6 -.6C10 3 5 5.6 .6 3Z", t.f) + Sk("M1.4 .6L8.4 -2M1.4 1.6L8.6 1.2", t.fl, .8);
    const head = P("M12 -90C12.6 -97 6 -101.6 -.6 -101C-6 -100.6 -8.6 -97.6 -11 -95.6C-15 -93 -22 -90.6 -28 -88.4C-29.6 -87.6 -29.8 -84.6 -28.6 -82.8C-27.8 -82 -26.6 -82.6 -25.6 -83.4C-20 -85 -14 -86.6 -9.6 -87C-5.6 -82.4 1 -79.6 6 -81C10 -82.4 11.8 -86 12 -90Z", t.b);
    return (live ? PV("s-sway", 11, -52, dors, "--a:13deg;animation-duration:.3s") : at(11, -52, dors))
      + P(spi, t.s) + P(limb(cl, w), t.b) + P(off(.24, .5), t.s, op(.75)) + P(off(-.3, .26), t.h, op(.8)) + Sk(ring, t.l, 1.1, op(.7))
      + P("M-1 -100C-2.4 -104 -3.4 -106.6 -1.6 -107C0 -106.6 .6 -105 1.4 -103.6C1.8 -106.4 2.4 -109 4 -109C5.4 -108 5 -105.6 5.4 -103.4C6.6 -105 8.4 -106.6 9.6 -105.6C10 -103.6 8 -101 7.6 -98Z", t.b)
      + head + P("M12 -90C12.4 -95 9.4 -98.6 6 -100C8.4 -95 7.4 -88 3.4 -83.4C2 -82 .6 -81.4 -.6 -81C1.8 -80.4 4 -80.4 6 -81C10 -82.4 11.8 -86 12 -90Z", t.s, op(.75)) + P("M-2 -99.4C-7 -98.6 -10 -94.6 -14 -92.8C-18 -91 -23 -89.4 -27 -88C-22 -88.8 -15 -90.6 -11 -92C-7.4 -93.6 -5 -97 -2 -99.4Z", t.h, op(.85)) + Sk("M4.6 -97C2.4 -92.6 2.6 -88 5 -84.6", t.l, 1, op(.8))
      + (live ? P(circ(-3, -92.4, 3.1), t.h) + P(circ(-3.2, -92.4, 2.1), c.ink) + P(circ(-3.9, -93.2, .7), "#FFFFFF", op(.9)) : P(circ(-3, -92.4, 2.8), t.s) + Sk("M-6 -93.4A3 3 0 0 1 -.2 -93.6", t.l, 1))
      + (live ? PV("s-sway", 5, -83, pec, "--a:18deg;animation-duration:.34s") : at(5, -83, pec)); };
  const smoothLimb = limb;
  const statue = (x, y, m) => at(x, y, P(rect(-31, -7, 62, 7), c.mbd) + P(rect(4, -7, 27, 7), c.mbx, op(.5)) + P(rect(-26, -33, 52, 26), c.mb) + P(rect(6, -33, 20, 26), c.mbs) + P(rect(20, -33, 6, 26), c.mbd) + P(rect(-20, -28, 34, 16), c.blue) + Sk(scroll(-18, 12, -15, 9), c.gold, 1.8) + P(rect(-30, -39, 60, 7), c.mb) + P(rect(8, -39, 22, 7), c.mbs) + P(rect(-30, -33.4, 60, 2), c.gold) + P(rect(-30, -39, 60, 1.6), c.mbh)
    + P(ell(2 * m, -39, 17, 3), c.mbx, op(.5)) + use("sh", -1 * m, -42.5, 0, m * 1.02, 1.02));

  // ======================================================================= the number: a piece of the palace's own painted frieze, lying where it fell
  const plaque = (x, y, k, rot) => { const two = KIND.length > 9, face = [[-124, -98], [-120, -80], [-126, -64], [-121, -44], [-127, -26], [-122, -8], [-124, 8], [126, 8], [122, -14], [128, -34], [122, -52], [126, -66], [116, -72], [112, -84], [100, -87], [94, -98]];
    defs += `<clipPath id="${id}pq"><path d="${poly(face)}"/></clipPath>` + lin(id + "ltr", [[0, dk ? "#FFF3C0" : "#FFF0B4"], [.5, dk ? "#FFD979" : "#FFD25E"], [1, dk ? "#F2B24A" : "#F0AE3A"]]);
    let den = ""; for (let i = -122; i < 100; i += 9) den += rect(i, -91, 5.4, 4.4);
    const wide = two ? "font-size=\"10.5\" letter-spacing=\"3\"" : "font-size=\"12\" letter-spacing=\"5\"";
    return at(x, y, P(ell(6, 6, 146, 9), c.shade, op(dk ? .4 : .2)) + P(poly(face.map(([a, d]) => [a + 5, d + 5])), c.mbx) + P(poly([[-124, -98], [-114, -105], [100, -105], [94, -98]]), c.mbh) + P(poly([[94, -98], [100, -105], [107, -94], [118, -90], [122, -79], [132, -73], [126, -66], [116, -72], [112, -84], [100, -87]]), c.mbd)
      + `<g clip-path="${u("pq")}">${P(rect(-130, -100, 262, 112), c.mb)}${P(rect(-130, -92, 262, 7), c.mbs)}${P(den, c.mb)}${P(rect(-130, -85, 262, 2.6), c.gold)}${P(rect(-130, -82.4, 262, 17), c.mbh)}${Sk(scroll(-128, 126, -67.4, 12), c.goldS, 3.2)}${Sk(scroll(-128, 126, -67.9, 12), c.gold, 2.3)}
        ${P(rect(-130, -65.4, 262, 3), c.gold)}${P(rect(-130, -62.4, 262, 60), c.blue)}${P(rect(-130, -62.4, 262, 5), c.blueS)}${P(poly([[-130, -30], [-117, -28], [-112, -18], [-117, -12], [-108, -2], [-130, -2]]) + poly([[132, -64], [112, -62], [115, -52], [121, -46], [117, -38], [132, -30]]), c.mbs)}${P(rect(-130, -2.4, 262, 12), c.mb)}${P(rect(-130, -2.4, 262, 2.4), c.gold)}${Sk("M-121 -44l10 4l3 8l9 5M122 -52l-9 -2l-5 -7", c.mbx, 1.2)}</g>`
      + (dk ? `<ellipse cx="0" cy="-28" rx="118" ry="44" fill="${u("g")}" ${op(.28)}/>` : "")
      + `<g text-anchor="middle" font-family="Lexend, sans-serif" fill="${u("ltr")}" stroke="${c.ink}" stroke-width="2" paint-order="stroke"><text x="0" y="-46" font-weight="700" ${wide}>${KIND}</text><text x="0" y="-10.5" font-weight="800" font-size="37">Nº ${NO}<tspan dx="9" font-weight="700" font-size="15" letter-spacing="1.5">OF ${OF}</tspan></text></g>`, rot, k); };
  // a fallen column: its fluted drum, and the scrolled capital that sat on it
  const drum = (x, y, r, w, rot) => at(x, y, P(`M0 ${-r}H${w}A${n1(r * .34)} ${r} 0 0 1 ${w} ${r}H0Z`, c.mb) + P(`M0 ${n1(r * .15)}H${n1(w + r * .33)}A${n1(r * .34)} ${r} 0 0 1 ${w} ${r}H0Z`, c.mbs) + P(`M0 ${n1(r * .62)}H${n1(w + r * .26)}Q${n1(w + r * .16)} ${r} ${w} ${r}H0Z`, c.mbd) + Sk([-.72, -.42, -.08, .3, .66].map(t => seg(r * .34 * Math.sqrt(1 - t * t), r * t, w + r * .34 * Math.sqrt(1 - t * t), r * t)).join(""), c.mbd, 1.5) + P(ell(0, 0, r * .34, r), c.mbh) + P(ell(0, 0, r * .34, r), c.mbs, op(.5)) + P(ell(0, 0, r * .09, r * .24), c.mbx), rot);
  const capital = (x, y, k, rot) => at(x, y, P("M-18 0L-20 -14H20L18 0Z", c.mbs) + P("M-30 -14Q0 -8 30 -14V-26H-30Z", c.mb) + P("M6 -11.4Q20 -12 30 -14V-26H8Z", c.mbs) + P(circ(-28, -16, 10) + circ(28, -16, 10), c.mb) + Sk("M-28 -22.4a6.4 6.4 0 1 0 6.2 6.6a4.4 4.4 0 1 0 -5.8 4a2.6 2.6 0 0 0 1.8 -2.6M28 -22.4a6.4 6.4 0 1 1 -6.2 6.6a4.4 4.4 0 1 1 5.8 4a2.6 2.6 0 0 1 -1.8 -2.6", c.mbx, 1.6) + P(rect(-32, -33, 64, 7.4), c.mb) + P(rect(6, -33, 26, 7.4), c.mbs) + P(rect(-32, -33, 64, 1.8), c.mbh) + P(rect(-14, -17, 28, 2.2), c.gold), rot, k);

  // ======================================================================= the reef. t is always one coral's tones: shade, body, lit side, tips
  // round stems: the same lines drawn in shade, then in the coral's colour a little up and to the left, then a lit edge
  const stems = (lv, t, lit = .22) => { let a = "", b2 = "", h = ""; lv.forEach(([d, w]) => { if (!d) return; const n = `${id}s${uid++}`; a += `<g stroke="${t.s}" stroke-width="${n1(w)}"><path id="${n}" d="${d}"/></g>`; b2 += `<use href="#${n}" stroke="${t.b}" stroke-width="${n1(w * .72)}" x="${n1(-w * .1)}" y="${n1(-w * .08)}"/>`; h += `<use href="#${n}" stroke="${t.h}" stroke-width="${n1(w * lit)}" x="${n1(-w * .26)}" y="${n1(-w * .16)}"/>`; });
    return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${a}${b2}${h}</g>`; };
  // (the tips of the coral drawn last: in the finish they light up, col being their own bright colour)
  let LAST = []; const tipsOn = (t, col, r = 2.6, pts = LAST) => wake(t, dots(pts, r * 3.2, col, op(.28)) + dots(pts, r * 1.25, mx(col, "#FFFFFF", .62)), "s-atl-tips");
  // staghorn: main limbs that fork, every twig turning up toward the light, with a pale growing tip
  const staghorn = (sd, k, t, o = {}) => { seed(sd); const lv = ["", "", ""], tips = [], n = o.n || 4, sp = o.spread || 1.05, len = o.len || 40; const grow = (x, y, a, l, q) => { const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l, bx = x + Math.cos(a + R(-.3, .3)) * l * .55, by = y + Math.sin(a) * l * .5; lv[q] += `M${PT(x, y)}Q${PT(bx, by)} ${PT(x1, y1)}`; if (q === 2) { tips.push([x1, y1]); return; }
      const up = -Math.PI / 2, m = q ? 2 : 3; for (let i = 0; i < m; i++) { const f = i === m - 1 ? 1 : R(.42, .78), side = i % 2 ? 1 : -1; grow(x + (x1 - x) * f, y + (y1 - y) * f, a * .55 + up * .45 + side * R(.28, .62), l * R(.52, .74), q + 1); } };
    for (let i = 0; i < n; i++) grow(R(-3, 3), 2, -Math.PI / 2 + (n > 1 ? (i / (n - 1) - .5) * 2 * sp : 0) + R(-.1, .1), len * R(.8, 1.15), 0);
    const w = o.w || 8.5; LAST = tips; return { d: stems([[lv[0], w], [lv[1], w * .74], [lv[2], w * .56]], t) + dots(tips.map(([x, y]) => [x - .4, y - .3]), w * .27, t.t), tips }; };
  // a sea fan: one flat net of fine branches on a short stalk, its edge uneven
  const fan = (sd, t, o = {}) => { seed(sd); const lv = ["", "", ""], edge = [], sp = o.spread || 1.02, r0 = o.r || 84, nodes = []; const grow = (x, y, a, r, q) => { const l = r0 * (1 - .3 * Math.pow(Math.abs(a + Math.PI / 2) / 1.5, 2)) * [.36, .3, .32][q] * R(.88, 1.12), x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l; lv[q] += q ? seg(x, y, x1, y1) : `M${PT(x, y)}Q${PT(x + Math.cos(a - .1) * l * .5, y + Math.sin(a + .06) * l * .5)} ${PT(x1, y1)}`; nodes.push([x1, y1, q, a]); if (q === 2) { edge.push([x1, y1, a]); return; } const z = q ? .15 : .19; grow(x1, y1, a - z * R(.7, 1.2), r + l, q + 1); grow(x1, y1, a + z * R(.7, 1.2), r + l, q + 1); if (q === 0) grow(x1, y1, a + R(-.05, .05), r + l, q + 1); };
    for (let i = 0; i < 7; i++) { const q = i / 6 - .5; grow(0, -8, -Math.PI / 2 + q * 2 * sp * 1.22, 0, 0); }
    edge.forEach(e => { e[2] = Math.atan2(e[1] + 8, e[0]); }); edge.sort((a, b2) => a[2] - b2[2]); const rim = edge.filter((e, i) => i % 2 === 0 || i === edge.length - 1).map(([x, y, a]) => [x + Math.cos(a) * 5, y + Math.sin(a) * 5]);
    let net = ""; const by = q => nodes.filter(v => v[2] === q).sort((a, b2) => Math.atan2(a[1], a[0]) - Math.atan2(b2[1], b2[0])); [1, 2].forEach(q => { const v = by(q); for (let i = 0; i < v.length - 1; i++) { const a = v[i], b2 = v[i + 1]; if (Math.hypot(a[0] - b2[0], a[1] - b2[1]) > 20) continue; net += `M${PT(a[0], a[1])}Q${PT((a[0] + b2[0]) / 2, (a[1] + b2[1]) / 2 + 3)} ${PT(b2[0], b2[1])}`; if (q === 2 && i % 2) net += seg(a[0] * .86, a[1] * .86 - 1, b2[0] * .85, b2[1] * .85 - 1); } });
    LAST = edge.filter((e, i) => i % 2 === 0); return P(smooth([[-3, -2]].concat(rim, [[3, -2]]), true), dk ? t.b : t.h, op(dk ? .36 : .42)) + Sk(net, t.b, 1.2, op(.75)) + Sk("M0 4V-10", t.s, 7) + Sk(lv[0], t.s, 4) + Sk(lv[1], t.s, 2.6) + Sk(lv[2], t.b, 1.8) + `<g transform="translate(-.8 -.6)">${Sk(lv[0], t.h, 1.4) + Sk(lv[1], t.h, .9)}</g>` + dots(edge, 1.5, t.t); };
  // brain coral: a dome covered in one winding maze of ridges (level lines of a few waves running over the ball)
  const brain = (sd, r, h, t) => { seed(sd); const wv = []; for (let i = 0; i < 9; i++) { const z = R(-1, 1), a = R(0, 6.28), q = Math.sqrt(1 - z * z), f = 2 * Math.PI / 11; wv.push([q * Math.cos(a) * f, z * f, q * Math.sin(a) * f, R(0, 6.28)]); }
    const F = (x, y) => { const X = x / r, Y = y / h, z2 = 1 - X * X - Y * Y; if (z2 < .02) return null; const z = Math.sqrt(z2) * r; let v = 0; wv.forEach(q => { v += Math.cos(q[0] * x + q[1] * y * r / h + q[2] * z + q[3]); }); return v; };
    const st = 3.6, S2 = [], key = (x, y) => Math.round(x * 20) + "," + Math.round(y * 20); for (let x = -r; x < r; x += st) for (let y = 0; y < h; y += st) { const v = [F(x, y), F(x + st, y), F(x + st, y + st), F(x, y + st)]; if (v.some(q => q == null)) continue; const e = [], c0 = [[x, y], [x + st, y], [x + st, y + st], [x, y + st]]; for (let i = 0; i < 4; i++) { const a = v[i], b2 = v[(i + 1) % 4]; if ((a > 0) !== (b2 > 0)) { const f = a / (a - b2), p = c0[i], q = c0[(i + 1) % 4]; e.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); } } for (let i = 0; i + 1 < e.length; i += 2) S2.push([e[i], e[i + 1]]); }
    const lines = []; while (S2.length) { const l = S2.pop(); let go = true; while (go) { go = false; for (let i = 0; i < S2.length; i++) { const [a, b2] = S2[i], E = key(...l[l.length - 1]), B = key(...l[0]); if (key(...a) === E) l.push(b2); else if (key(...b2) === E) l.push(a); else if (key(...a) === B) l.unshift(b2); else if (key(...b2) === B) l.unshift(a); else continue; S2.splice(i, 1); go = true; break; } } if (l.length > 2) lines.push(l.filter((p, i) => i % 2 === 0 || i === l.length - 1).map(([x, y]) => [x, -y])); }
    const d = lines.map(l => smooth(l, false)).join(""), dome = `M${-r} 3C${n1(-r * 1.04)} ${n1(-h * .78)} ${n1(-r * .58)} ${-h} 0 ${-h}C${n1(r * .58)} ${-h} ${n1(r * 1.04)} ${n1(-h * .78)} ${r} 3Q0 ${n1(h * .16)} ${-r} 3Z`, n = `${id}b${uid++}`;
    defs += `<clipPath id="${n}"><path d="${dome}"/></clipPath>`;
    defs += `<path id="${n}m" d="${d}" fill="none"/>`;
    return P(dome, t.b) + `<g clip-path="url(#${n})">${P(ell(-r * .32, -h * .66, r * .62, h * .5), t.h, op(.55))}${P(`M${n1(r * .3)} ${-h}C${n1(r * .72)} ${n1(-h * .6)} ${n1(r * .6)} ${n1(-h * .1)} ${n1(r * .1)} 8H${n1(r * 1.1)}V${-h}Z`, t.s, op(.5))}${P(`M${-r} ${n1(-h * .12)}Q0 ${n1(h * .1)} ${r} ${n1(-h * .16)}V12H${-r}Z`, t.s, op(.6))}<use href="#${n}m" x="-1.2" y="-1.2" stroke="${t.t}" stroke-width="1.3" ${op(.7)}/><use href="#${n}m" stroke="${t.s}" stroke-width="2.3"/></g>`; };
  // tube sponges: a clump of open pipes, each with a thick rim and a dark throat
  const tubes = (list, t) => list.map(([x, h, w, a]) => at(x, 0, P(`M${n1(-w * .36)} 4C${n1(-w * .34)} ${n1(-h * .4)} ${n1(-w * .56)} ${n1(-h * .7)} ${n1(-w * .5)} ${n1(-h)}H${n1(w * .5)}C${n1(w * .56)} ${n1(-h * .7)} ${n1(w * .34)} ${n1(-h * .4)} ${n1(w * .36)} 4Z`, t.b) + P(`M${n1(w * .1)} 4C${n1(w * .08)} ${n1(-h * .4)} ${n1(w * .2)} ${n1(-h * .7)} ${n1(w * .16)} ${-h}H${n1(w * .5)}C${n1(w * .56)} ${n1(-h * .7)} ${n1(w * .34)} ${n1(-h * .4)} ${n1(w * .36)} 4Z`, t.s, op(.7)) + Sk(`M${n1(-w * .3)} ${n1(-h * .16)}C${n1(-w * .28)} ${n1(-h * .4)} ${n1(-w * .42)} ${n1(-h * .66)} ${n1(-w * .36)} ${n1(-h * .9)}`, t.h, n1(w * .13)) + P(ell(0, -h, w * .54, w * .2), t.h) + P(ell(w * .02, -h + w * .02, w * .37, w * .125), dk ? mx(t.s, "#030A16", .5) : mx(t.s, "#1A1240", .45)) + Sk(`M${n1(-w * .5)} ${n1(-h + w * .06)}Q0 ${n1(-h + w * .3)} ${n1(w * .5)} ${n1(-h + w * .06)}`, t.s, 1.1, op(.6)), a)).join("");
  // table coral: wide flat shelves, one above another, their undersides dark
  const table = (list, t) => list.map(([x, y, w, h]) => { const k = Math.round(w / 6), e = []; for (let i = 0; i <= k; i++) { const a = i / k * Math.PI; e.push([x - w / 2 * Math.cos(a), y + w * .085 * Math.sin(a) + (i % 2 ? 1.6 : -.6)]); }
    return P(`M${PT(x - w * .42, y + 3)}C${PT(x - w * .2, y + h * .3)} ${PT(x - w * .06, y + h * .4)} ${PT(x - w * .05, y + h)}H${n1(x + w * .07)}C${PT(x + w * .07, y + h * .4)} ${PT(x + w * .24, y + h * .3)} ${PT(x + w * .44, y + 3)}Z`, t.s) + P(smooth(e.concat([[x + w * .46, y - w * .04], [x + w * .2, y - w * .08], [x - w * .1, y - w * .085], [x - w * .42, y - w * .05]]), true), t.b) + P(ell(x - w * .1, y - w * .03, w * .33, w * .035), t.h, op(.8)) + dots(e.filter((p, i) => i % 2).map(([a, b2]) => [a, b2 - .6]), 1.3, t.t); }).join("");
  // lettuce coral: thin upright leaves with ruffled edges, one behind another
  // (two leaves are drawn, 50 by 50, and used at every size)
  { const leaf = (nm, dip) => { const w = 50, h = 50, n = 6, e = []; for (let i = 0; i <= n * 2; i++) { const q = i / (n * 2), v = (q - .5) * 2; e.push([v * w * .5, -h * (1 - .34 * v * v) + (i % 2 ? h * dip : -h * .03)]); } let ve = ""; for (let i = 2; i < n * 2 - 1; i += 2) ve += `M${PT(e[i][0] * .2, -h * .16)}Q${PT(e[i][0] * .5, e[i][1] * .5)} ${PT(e[i][0] * .9, e[i][1] * .86)}`;
      const f = smooth(e, false); defs += `<path id="${id}${nm}" d="${f}C${PT(w * .5, -h * .3)} ${PT(w * .16, -h * .16)} ${PT(w * .1, 5)}H${n1(-w * .1)}C${PT(-w * .16, -h * .16)} ${PT(-w * .5, -h * .3)} ${PT(e[0][0], e[0][1])}Z"/><path id="${id}${nm}v" d="${ve}"/><path id="${id}${nm}e" d="${f}"/>`; };
    leaf("l1", .075); leaf("l2", .1); }
  const lettuce = (list, t) => list.map(([x, w, h, a, m], i) => { const nm = `${id}l${1 + i % 2}`; return at(x, 0, `<use href="#${nm}" fill="${m > 0 ? t.h : m < 0 ? t.s : t.b}"/><use href="#${nm}v" stroke="${m > 0 ? t.b : t.s}" stroke-width="1.4" opacity=".7"/><use href="#${nm}e" stroke="${t.t}" stroke-width="2.4"/>`, a, w / 50, h / 50); }).join("");
  // sea whips: long thin rods that bend with the water
  const whips = (list, t) => stems([[list.map(([x, h, b2]) => `M${x} 3Q${PT(x - b2 * .1, -h * .5)} ${PT(x + b2, -h)}`).join(""), 5]], t) + dots(list.map(([x, h, b2]) => [.3, .45, .6, .75, .9].map(q => [x + 2 * q * (1 - q) * (-b2 * .1) + q * q * b2 + (Math.round(q * 20) % 2 ? 3 : -3), -h * q])).flat(), 1.2, t.t) + dots(list.map(([x, h, b2]) => [x + b2, -h]), 2.4, t.t);
  // a soft coral: a pale fleshy trunk with heads of tiny polyps
  const softy = (sd, k, t) => { seed(sd); let tr = ""; const a = [], h = []; [[-.95, 26], [-.35, 40], [.15, 34], [.6, 44], [1.1, 24], [-.65, 46], [0, 54]].forEach(([q, l]) => { const x = Math.sin(q) * l * k, y = -Math.cos(q) * l * k - 6; tr += `M0 2Q${PT(x * .2, y * .6)} ${PT(x, y)}`; for (let i = 0; i < 8; i++) { const an = i / 8 * 6.28, r = R(4, 8) * k, cx = x + Math.cos(an) * r, cy = y + Math.sin(an) * r * .8; a.push([cx, cy]); if (Math.sin(an) < .2) h.push([cx, cy]); } });
    return P(`M${n1(-3 * k)} ${n1(-10 * k)}C${n1(-4 * k)} 0 ${n1(-7 * k)} ${n1(3 * k)} ${n1(-11 * k)} ${n1(5 * k)}Q0 ${n1(8 * k)} ${n1(11 * k)} ${n1(5 * k)}C${n1(7 * k)} ${n1(3 * k)} ${n1(4 * k)} 0 ${n1(3 * k)} ${n1(-10 * k)}Z`, mx(t.h, t.b, .3)) + Sk(tr, mx(t.h, t.b, .3), n1(6 * k)) + dots(a, 4 * k, t.s, `transform="translate(1 1.3)"`) + dots(a, 3.7 * k, t.b) + dots(h, 1.6 * k, t.t, `opacity=".9" transform="translate(-1 -1.2)"`); };
  // a mat of button polyps
  const buttons = (sd, n, w, h, t, t2) => { seed(sd); const p = []; for (let i = 0; i < 600 && p.length < n; i++) { const x = R(-w, w), y = R(-h, 0), r = 4.7; if (x * x / (w * w) + (y + h * .4) * (y + h * .4) / (h * h) < .7 && p.every(q => Math.hypot(q[0] - x, (q[1] - y) * 1.3) > q[2] + r - 2.6)) p.push([x, y, r]); } p.sort((a, b2) => a[1] - b2[1]);
    return `<g transform="scale(1 .8)">${dots(p.map(([x, y]) => [x, y * 1.25]), 4.8, t.s, `transform="translate(.6 1.8)"`)}${dots(p.map(([x, y]) => [x, y * 1.25]), 4.6, t.b)}${dots(p.map(([x, y]) => [x, y * 1.25]), 2.6, t2 ? t2.b : t.h)}${dots(p.map(([x, y]) => [x, y * 1.25]), .9, t2 ? t2.t : t.t)}</g>`; };
  // a sea anemone: rows of soft tentacles with swollen tips round a wide mouth
  const anemone = (sd, k, t, tp) => { seed(sd); const row = (n, l, sp, y0, cols, w) => { let d = ""; const e = []; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + ((i + .5) / n - .5) * 2 * sp + R(-.08, .08), ll = l * R(.82, 1.12), x0 = Math.cos(a) * 15 * k, x1 = x0 + Math.cos(a) * ll * k, y1 = y0 + Math.sin(a) * ll * k, bx = x0 + Math.cos(a) * ll * .5 * k + R(-6, 6) * k, by = y0 + Math.sin(a) * ll * .62 * k; d += `M${PT(x0, y0)}Q${PT(bx, by)} ${PT(x1, y1)}`; e.push([x1, y1]); } return Sk(d, cols[0], n1(w * k)) + Sk(d, cols[1], n1(w * .34 * k), `transform="translate(-.8 -.4)" opacity=".7"`) + dots(e, 2.9 * k, cols[2]); };
    const g = (cls, inner, st) => PV(cls, 0, 0, inner, st);
    return P(`M${n1(-15 * k)} ${n1(-8 * k)}C${n1(-13 * k)} 0 ${n1(-16 * k)} ${n1(4 * k)} ${n1(-19 * k)} ${n1(8 * k)}H${n1(19 * k)}C${n1(16 * k)} ${n1(4 * k)} ${n1(13 * k)} 0 ${n1(15 * k)} ${n1(-8 * k)}Z`, t.s) + g("s-sway", row(13, 40, 1.5, -10 * k, [t.s, t.b, tp.b], 5.4), "--a:3deg;animation-duration:4.6s") + g("s-sway", row(12, 33, 1.62, -8 * k, [t.b, t.h, tp.h], 5.4), "--a:4deg;animation-duration:3.8s;animation-delay:-1.6s") + g("s-sway", row(9, 23, 1.75, -5 * k, [t.h, t.t, tp.t], 5), "--a:4deg;animation-duration:3.3s;animation-delay:-.7s"); };
  // the giant clam, open: two deep-fluted shells whose edges fit each other, a patterned mantle between them
  const clam = () => { const w = 50, wave = (y0, amp, cur, ph) => { const p = []; for (let i = 0; i <= 10; i++) { const q = i / 10, x = (q - .5) * 2 * w; p.push([x, y0 + cur * (1 - Math.pow((q - .5) * 2, 2)) + (i % 2 === ph ? -amp : amp)]); } return p; };
    const fr = wave(-13, 5, 7, 0), bk = wave(-22, 5, -15, 0), mf = wave(-15, 5.4, 4, 0), mb = wave(-21, 4.6, -9, 0), V = {s: cc("#3F6FD8"), b: cc("#38A8D8"), t: cc("#7FF0E0")};
    let ribs = "", hl = "", lam = ""; fr.forEach(([x, y], i) => { const bx = x * .3, by = 25 - Math.abs(x) * .05; if (i % 2) ribs += `M${PT(x - 4.4, y)}Q${PT(x * .72, 10)} ${PT(bx, by)}Q${PT(x * .8, 10)} ${PT(x + 4.4, y)}Z`; else hl += `M${PT(x - 1, y + 2.4)}Q${PT(x * .74 - 1, 9)} ${PT(bx, by - 3)}`; });
    [0, 1].forEach(r => { const k = .78 - r * .26; lam += smooth(fr.map(([x, y]) => [x * (k + .1), y * k + 25 * (1 - k)]), false); });
    return P(ell(4, 26, 50, 6), c.shade, op(.22)) + P(smooth(bk, false) + `C${w + 3} -20 ${w} -8 ${w - 2} -4H${-w + 2}C${-w} -8 ${-w - 3} -20 ${PT(bk[0][0], bk[0][1])}Z`, c.mbs) + Sk(bk.filter((p, i) => i % 2 === 0 && i && i < 10).map(([x, y]) => `M${PT(x, y + 2)}L${PT(x * .84, -12)}`).join(""), c.mbd, 1.6) + Sk(smooth(bk, false), c.mbh, 2)
      + P(smooth(mb, false) + "L" + smooth(mf.slice().reverse(), false).slice(1) + "Z", V.s.b) + P(smooth(mb.map(([x, y]) => [x * .9, y + 4]), false) + "L" + smooth(mf.map(([x, y]) => [x * .9, y - 3.4]).reverse(), false).slice(1) + "Z", V.b.b) + P("M-16 -18Q0 -25 17 -19Q2 -13.6 -16 -18Z", dk ? "#04101F" : "#16305E") + P(ell(27, -19, 3.6, 2.2), dk ? "#04101F" : "#16305E") + Sk(smooth(mf.map(([x, y]) => [x * .97, y - .6]), false) + smooth(mb.map(([x, y]) => [x * .97, y + 1]), false), V.t.t, 1.8) + dots(mf.map(([x, y], i) => [x * .84, y - 4.6 + (i % 2) * -1.4]).concat(mb.map(([x, y], i) => [x * .8, y + 5 + (i % 2)])), 1.3, V.t.t)
      + P(smooth(fr, false) + `C${w + 5} -2 ${w * .7} 20 0 26C${-w * .7} 20 ${-w - 5} -2 ${PT(fr[0][0], fr[0][1])}Z`, c.mb) + P(ribs, c.mbd, op(.85)) + P(`M${PT(fr[7][0], fr[7][1])}L${PT(fr[8][0], fr[8][1])}L${PT(fr[9][0], fr[9][1])}L${PT(fr[10][0], fr[10][1])}C${w + 5} -2 ${w * .7} 20 0 26Q26 14 ${PT(fr[7][0], fr[7][1])}Z`, c.mbx, op(.28)) + Sk(lam, c.mbd, 1.3, op(.8)) + Sk(hl, c.mbh, 2, op(.8)) + Sk(smooth(fr, false), c.mbh, 2.2); };
  const urchin = (sd, r, t) => { seed(sd); let a = "", b2 = ""; for (let i = 0; i < 30; i++) { const an = Math.PI * (i / 29 * 1.2 - 1.1), l = r * R(1.8, 2.5); (i % 2 ? a = a + seg(0, 0, Math.cos(an) * l, Math.sin(an) * l) : b2 += seg(0, 0, Math.cos(an) * l * .9, Math.sin(an) * l * .9)); } return Sk(a, t.s, 1.5) + Sk(b2, t.b, 1.3) + P(ell(0, 0, r, r * .84), t.s) + P(ell(-r * .22, -r * .24, r * .56, r * .42), t.b); };
  // a starfish: five tapering arms, one a little curled, a raised line of dots down each
  const star = (r, t, bend = .14) => { const p = [], dd = [], ln = []; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * .4 + (i === 2 ? bend : i === 4 ? -bend * .6 : 0), a2 = -Math.PI / 2 + (i + .5) * Math.PI * .4, l = r * (i === 1 ? .9 : 1); [[-.2, .86], [0, 1], [.2, .86]].forEach(([d, k]) => p.push([Math.cos(a + d * .9) * l * k, Math.sin(a + d * .9) * l * k * .86])); p.push([Math.cos(a2) * r * .4, Math.sin(a2) * r * .36]); [.3, .5, .7, .86].forEach(k => dd.push([Math.cos(a) * l * k, Math.sin(a) * l * k * .86])); ln.push(seg(0, 0, Math.cos(a) * l * .8, Math.sin(a) * l * .7)); } const d = smooth(p, true);
    return P(d, t.s, `transform="translate(1.2 1.8)"`) + P(d, t.b) + Sk(ln.join(""), t.h, n1(r * .16), op(.6)) + dots(dd, r * .06, t.t); };
  // sea grass: flat ribbons, all bent the same way
  const grass = (sd, n, h, w = 26) => { seed(sd); let a = "", b2 = ""; for (let i = 0; i < n; i++) { const x = (i / (n - 1) - .5) * w + R(-2, 2), hh = h * R(.6, 1.05), b0 = R(6, 16), q = `M${PT(x - 1.8, 2)}Q${PT(x - 2.4 + b0 * .1, -hh * .55)} ${PT(x + b0, -hh)}Q${PT(x + 2.4 + b0 * .16, -hh * .5)} ${PT(x + 1.8, 2)}Z`; i % 3 ? a += q : b2 += q; } return PV("s-sway", 0, 0, P(b2, c.kelpS) + P(a, c.kelp) + P(b2, c.kelpH, `transform="translate(3 2) scale(.8)"`), `--a:4deg;animation-duration:${n1(R(3.4, 4.8))}s;animation-delay:${n1(-R(0, 3))}s`); };

  // giant kelp: a long stem, and from it single blades that each hang from a gas bulb and stream with the current
  { const bl = (n, w, wob) => { const T = [], B = []; for (let i = 0; i <= 9; i++) { const q = i / 9, x = 5 + q * 72, half = w * Math.pow(Math.sin(Math.PI * Math.min(.97, .1 + q * .88)), .7) * (1 - q * .25), y = -Math.sin(q * 2.6) * 7 * wob + q * q * 9 * wob; T.push([x, y - half + (i % 2 ? .9 : -.7)]); B.push([x, y + half + (i % 2 ? -.8 : .8)]); }
      const mid = T.map(([x, y], i) => [x, (y + B[i][1]) / 2]); return def(n, P(smooth(T.concat(B.slice().reverse()), true), c.kelp) + P(smooth(T.concat(mid.slice().reverse()), true), c.kelpH, op(dk ? .55 : .8)) + Sk(smooth(mid.slice(0, 9), false), c.kelpS, 1.1) + P("M-1 -1.2C2 -4.4 8 -4.6 10.4 -1.6C11 0 10.6 1.6 9 2.8C5 4.4 1 3.4 -1 1.2Z", c.bulb) + P("M1.4 -1.8C3.6 -3.6 7 -3.6 8.8 -2Q5 -1.6 1.4 -1.8Z", "#FFFFFF", op(dk ? .2 : .5))); };
    bl("k1", 7.6, 1); bl("k2", 6.6, .5); bl("k3", 7, 1.5); }
  // h tall, leaning lean at the top; it bends in three parts, each carrying the next
  const kelp = (sd, h, lean, k, dl = 0) => { seed(sd); const n = Math.round(h / 21), X = q => lean * q * q + Math.sin(q * 6 + sd) * 7 * (.3 + q), Y = q => -h * q, cut = [0, .36, .7, 1]; const part = z => { const q0 = cut[z], q1 = cut[z + 1], ox = X(q0), oy = Y(q0); let st = [], back = "", fr = ""; for (let i = 0; i <= 6; i++) { const q = q0 + (q1 - q0) * i / 6; st.push([X(q) - ox, Y(q) - oy]); }
        for (let i = 1; i <= n; i++) { const q = i / n; if (q <= q0 || q > q1) continue; const s = n1(k * (1.02 - Math.abs(q - .55) * .5) * R(.86, 1.1)), up = Math.round(-12 - q * 34 + R(-9, 9)), v = use("k" + (1 + i % 3), X(q) - ox, Y(q) - oy, i % 2 ? up : up - 26, s, i % 2 ? s : -s); i % 2 ? fr += v : back += v; }
        const top = z === 2 ? [-74, -52, -30, -12].map((a, i) => use("k" + (1 + i % 3), st[6][0], st[6][1], a, k * (.62 + i * .06))).join("") : "";
        return PV("s-sway", z ? ox - X(cut[z - 1]) : 0, z ? oy - Y(cut[z - 1]) : 0, back + (z < 2 ? part(z + 1) : "") + Sk(smooth(st, false), c.kelpS, n1((5.4 - z * 1.2) * k)) + Sk(smooth(st, false), c.kelp, n1((2.6 - z * .5) * k), `transform="translate(-.8 0)"`) + fr + top, `--a:${n1(1.5 + z * .7)}deg;animation-duration:${n1(6.4 + z * .8)}s;animation-delay:${n1(dl - z * .9)}s`); };
    return part(0); };

  // ======================================================================= the living things
  // something that crosses the picture: it rests at x (where it stands with animations off), and goes from one side to the other
  const cross = (x, y, dir, dur, inner, a = X0 - 260, z = X1 + 260) => { const from = dir > 0 ? a : z, to = dir > 0 ? z : a; return at(x, y, AN("s-atl-cross", inner, `--a:${Math.round(from - x)}px;--z:${Math.round(to - x)}px;animation-duration:${dur}s;animation-delay:${n1(-dur * (x - from) / (to - from))}s`)); };
  def("bb", Sk(circ(0, 0, 4), c.bub, 1.2, op(.9)) + Sk("M-2 -.4A2 2 0 0 1 -.4 -2", c.bub, 1.2));
  // small fish, facing right; the colour comes from whoever uses them. The tail is a part of its own, so it can beat.
  const FS = dk ? "#04182E" : "#0B3A5C", eye = (x, y, r) => P(circ(x, y, r * 1.45), "#FFFFFF", op(.85)) + P(circ(x + .1, y, r), "#101C2A") + P(circ(x - r * .3, y - r * .35, r * .3), "#FFFFFF");
  def("fa", `<g fill="currentColor"><path d="M7 -5.4C3.4 -9.4 -3 -9.6 -8.4 -3.6L-3 -3.4ZM0 4.8L-5.4 8.6L-7.4 3ZM5.6 5L2.6 9.4L1.2 5.4Z" opacity=".82"/><path d="M14.4 .8C11 -4.8 4 -7.2 -3 -5.2C-7.4 -3.8 -10 -2 -12 -1.5V1.6C-9.6 2.2 -6.4 4 -2 5.4C4.4 7 11 5 14.4 .8Z"/></g>` + P("M14.4 .8C11 -4.8 4 -7.2 -3 -5.2C-7.4 -3.8 -10 -2 -12 -1.5C-6 -2.6 6 -4 14.4 .8Z", FS, op(.22)) + P("M12.6 2.4C8 6.4 1 6.4 -6 3.4C0 4.4 8 4.4 12.6 2.4Z", "#FFFFFF", op(.5)) + Sk("M7.6 -3.4Q5.8 0 7.4 3.4", FS, .9, op(.35)) + P("M5.4 .6Q1 1 -.6 4Q3.6 4 5.4 .6Z", "#FFFFFF", op(.4)) + eye(10.2, -1, 1.1));
  def("fat", `<path fill="currentColor" d="M1 -1.6C-2 -3.4 -5 -6.4 -8.4 -7.4C-6.6 -4 -6 -2 -6 0C-6 2 -6.6 4 -8.4 7.4C-5 6.4 -2 3.4 1 1.6Z"/>` + P("M0 -.8C-2 -2 -4 -4 -6 -5C-5 -2.6 -5 -1 -5 0Z", FS, op(.2)));
  def("fb", `<g fill="currentColor"><path d="M8 -7C2 -13 -7 -12 -11 -4.4L-8 -2ZM6 7.4C1 12.6 -7 11.6 -11 4.4L-8 2Z" opacity=".8"/><path d="M14.6 1.4C11.6 -5.6 4.6 -9.4 -2.6 -8C-8 -6.8 -9.6 -2.6 -12 -1.4V1.5C-9.6 2.6 -8 7 -2.6 8.2C4.6 9.6 11.4 6.6 14.6 1.4Z"/></g>` + P("M14.6 1.4C11.6 -5.6 4.6 -9.4 -2.6 -8C-8 -6.8 -9.6 -2.6 -12 -1.4C-6 -4 6 -5.6 14.6 1.4Z", FS, op(.16)) + P("M11 4.4C6 8.6 -2 8.4 -7 5C0 6.8 6 6.4 11 4.4Z", "#FFFFFF", op(.45)) + P("M4.6 .8Q.4 1 -1 4.6Q3.4 4.4 4.6 .8Z", "#FFFFFF", op(.45)) + eye(9.6, -1.6, 1.15));
  const fish = (n, col, s, m = 1) => `<g transform="scale(${n2(s * m)} ${n2(s)})" color="${col}">${PV("s-atl-tail", -11.4, 0, use("fat", 0, 0, 0, n === "fb" ? .8 : 1), `animation-duration:${n1(R(.36, .6))}s;animation-delay:${n1(-R(0, 1))}s`)}${use(n)}</g>`;
  // a loose school, longer than it is tall, the far ones smaller and paler; each keeps its own slow time
  const school = (sd, n, w, h, sp, col, col2, m = 1) => { seed(sd); const p = []; for (let i = 0; i < 900 && p.length < n; i++) { const a = R(0, 6.28), r = Math.sqrt(R(0, 1)), x = Math.cos(a) * w * r, y = Math.sin(a) * h * r + x * .1 * m; if (p.every(q => Math.hypot((q[0] - x) * .62, q[1] - y) > 13)) p.push([x, y, R(.62, 1.04)]); } p.sort((a, b2) => a[2] - b2[2]);
    return p.map(([x, y, s]) => at(x, y, AN("s-mill", fish(sp, s < .76 ? col2 : col, s, m), `--mx:${n1(R(3, 9))}px;--my:${n1(R(2, 6))}px;animation-duration:${n1(R(6, 10))}s;animation-delay:${n1(-R(0, 9))}s`))).join(""); };
  // clownfish: three white bars edged in black, round fins
  const clown = (x, y, s, m, rot = 0) => { const o1 = dk ? "#E0763A" : "#F7832F", o2 = dk ? "#A44E2C" : "#D45E1E", bk = "#17202E"; return at(x, y, AN("s-bob", P("M-2 -6.4C1 -9.6 6 -9 8 -5.6L-9 -4C-8 -7.4 -5 -8.6 -2 -6.4ZM3 6L-1 10L-3.6 5.4ZM-10 -1.6C-13 -5.4 -17 -5.6 -18 -3.4C-18.6 -1 -18.6 1.4 -18 3.8C-17 6 -13 5.6 -10 1.8Z", o2) + P("M14.6 .8C12 -5.4 5 -8 -1.6 -6.4C-6.4 -5.2 -8.6 -2.4 -11 -1.8V2C-8.6 2.6 -6.4 5.4 -1.6 6.4C5 7.8 12 6 14.6 .8Z", o1) + P("M8.8 -5.4C6.4 -2 6.4 3 8.6 5.6L4.8 6.6C3 3 3 -3 5 -6.8ZM-.4 -6.8C-1 -4 1 -2 1 0C1 2 -1.6 4 -1 6.4L-4.6 5.4C-5 3 -4 1 -4 0C-4 -1 -5 -3.4 -4.4 -5.6ZM-9 -2.4V2.6L-11.4 2V-1.8Z", dk ? "#C8DCE6" : "#FFFFFF", `stroke="${bk}" stroke-width=".7"`) + P("M3 1Q-2 .6 -3.6 4.4Q1.4 5 3 1Z", o2) + eye(10.8, -1.2, 1.05), `--b:-5px;animation-duration:${n1(3 + Math.abs(x) % 3 * .5)}s;animation-delay:${n1(-(Math.abs(x) % 4))}s`), rot, s * m, s); };
  // the sea turtle, seen from a little above, swimming to the right: the shell's plates are worked out on a real low dome
  const turtle = () => { const M = (q, v) => { const w = 32 * Math.pow(1 - Math.pow(Math.min(1, Math.abs(q)), q > 0 ? 2.5 : 1.75), .6); return [53 * q + v * 3, v * w * .62 - (1 - v * v) * 19 * Math.sqrt(Math.max(0, 1 - q * q))]; };
    const out = []; for (let i = -12; i <= 12; i++) out.push(M(i / 12, 1)); for (let i = 11; i >= -11; i--) { let best = null; for (let v = -1; v < .3; v += .06) { const p = M(i / 12, v); if (!best || p[1] < best[1]) best = p; } out.push(best); }
    const pl = (pts, col, hi) => { const q = pts.map(p => M(p[0], p[1])), cx = q.reduce((a, p) => a + p[0], 0) / q.length, cy = q.reduce((a, p) => a + p[1], 0) / q.length, sh = (k, dx = 0, dy = 0) => poly(q.map(([x, y]) => [cx + (x - cx) * k + dx, cy + (y - cy) * k + dy])); return P(sh(.84), col, `stroke="${col}" stroke-width="2"`) + (hi ? P(sh(.5, -1.6, -1), hi, `stroke="${hi}" stroke-width="2" opacity=".55"`) : ""); };
    const um = [.72, .36, -.02, -.4, -.72], ub = [.94, .55, .18, -.2, -.57, -.9]; let sc = "";
    for (let i = 0; i < 4; i++) sc += pl([[um[i], -.32], [ub[i + 1], -.22], [um[i + 1], -.32], [um[i + 1] - .02, -.6], [um[i], -.6]], mx(c.tSh, c.tShH, .3), c.tShH);
    for (let i = 0; i < 5; i++) sc += pl([[ub[i], -.12], [um[i], -.3], [ub[i + 1], -.18], [ub[i + 1], .2], [um[i], .3], [ub[i], .14]], c.tSh, c.tShH);
    for (let i = -1; i < 5; i++) { const a = i < 0 ? .93 : um[i], z = i > 3 ? -.92 : um[i + 1]; sc += pl([[a, i < 0 ? .2 : .32], [ub[i + 1], .22], [z, i > 3 ? .2 : .32], [z, .78], [a, .78]], mx(c.tSh, c.tShS, .4), c.tSh); }
    for (let i = 0; i < 11; i++) { const a = .95 - i * .172, z = a - .172; sc += pl([[a, .84], [z, .84], [z, .99], [a, .99]], c.tShS); }
    const flip = far => { const d = "M2 -8C13 -4 17 8 11 25C5 41 -11 57 -31 66C-36 67.6 -37.4 64 -34 60C-25 49 -20 37 -17 25C-15 15 -13 6 -11 -1Z"; return P(d, far ? c.tSkS : c.tSk) + (far ? "" : P("M-11 -1C-13 6 -15 15 -17 25C-20 37 -25 49 -34 60C-24 54 -12 40 -7 26C-4 16 -5 6 -4 -3Z", c.tSkS, op(.7))) + P([[9, 4, 4.4], [9.6, 13, 4.4], [6.6, 22, 4.2], [2, 31, 3.8], [-5, 40, 3.4], [-13, 48.4, 3], [-21, 55.6, 2.4], [2, 9, 3.4], [1, 19, 3.2], [-4, 28, 2.8], [-11, 38, 2.4]].map(([x, y, r]) => poly([[x - r, y - r * .5], [x + r * .2, y - r], [x + r, y - r * .1], [x + r * .5, y + r * .9], [x - r * .7, y + r * .7]].map(([a, d]) => [x + (a - x) * .8, y + (d - y) * .8]))).join(""), far ? mx(c.tSkS, FS, .3) : c.tSkS, `stroke="${far ? mx(c.tSkS, FS, .3) : c.tSkS}" stroke-width="1.4"`) + Sk("M2 -8C13 -4 17 8 11 25C5 41 -11 57 -31 66", far ? c.tSk : c.tSkH, 1.6); };
    const rear = far => P("M4 -5C-6 -4 -18 4 -28 17C-30.4 21 -26 23 -21 20.6C-12 17 -2 12 5 6Z", far ? c.tSkS : c.tSk) + Sk("M4 -5C-6 -4 -18 4 -28 17", far ? c.tSk : c.tSkH, 1.4) + (far ? "" : P(circ(-8, 3, 2) + circ(-14, 8, 1.8) + circ(-19, 13, 1.5), c.tSkS)), st = "animation-duration:3.6s";
    return PV("s-sway", 30, -13, `<g transform="rotate(-16) scale(.86 -.8)">${flip(true)}</g>`, `--a:-13deg;${st}`) + PV("s-sway", -40, -4, `<g transform="scale(.9 -.7)">${rear(true)}</g>`, `--a:7deg;${st}`)
      + P("M42 -14C50 -18 58 -20.6 68 -19C76 -17.6 82.6 -12 83.4 -7.4C83.8 -4.4 81.4 -2.4 77 -1.4C70 .8 60 4 46 5Z", c.tSk) + P("M46 5C60 4 70 .8 77 -1.4C80 -2.2 82.6 -3.4 83.2 -5.4C76 -4.6 62 -3 44 -1Z", c.tLn, op(.9)) + [[[56, -17], [64, -18.4], [67, -13.6], [60, -11.4], [54.6, -13]], [[66, -18], [73, -15.8], [74, -12.4], [68.6, -12.6]], [[75, -14.4], [80, -10.4], [77.6, -8.4], [75.4, -11]], [[58, -10], [65.6, -11.6], [66, -7.4], [60, -6]], [[47, -14], [53, -16], [53, -11.6], [48.6, -9.6]], [[50, -8.4], [56, -9.6], [57, -5.4], [51, -4]]].map(p => P(rp(p, 1.4), c.tSkS)).join("") + P(ell(71.4, -8.8, 3.6, 3.1), c.tSkH) + P(circ(71.8, -8.7, 2.4), "#121C22") + P(circ(71, -9.6, .7), "#FFFFFF") + Sk("M83 -5.4C79.6 -3.8 75 -3.4 70.6 -3.4", mx(c.tSkS, FS, .3), 1.2)
      + P("M-50 3C-36 19 26 25 47 7C49 11 40 21 14 24C-14 26 -42 16 -50 3Z", c.tLn) + Sk("M-40 14C-20 22 18 23.4 40 14", c.tShS, 1, op(.4))
      + P(smooth(out, true), mx(c.tShH, c.tLn, .35)) + sc + P("M-50 0C-30 14 24 18 51 4C46 16 28 21 4 21C-24 20 -44 12 -50 0Z", FS, op(.18)) + Sk("M-40 -12C-22 -23 14 -26 38 -15", c.tLn, 2, op(dk ? .35 : .6))
      + PV("s-sway", -38, 12, rear(false), `--a:-7deg;${st}`) + PV("s-sway", 33, 10, `<g transform="rotate(14)">${flip(false)}</g>`, `--a:13deg;${st}`); };
  // the manta, seen from above as it banks: long pointed wings, the two head fins, a whip of a tail
  const manta = () => { const wing = (k, col) => `<g transform="scale(1 ${k})">${P("M27 2C22 10 14 24 6 40C2 50 -6 58 -16 63C-13 52 -13 44 -17 34C-21 24 -26 14 -34 4L-30 -1H27Z", col)}${P("M24 6C14 12 0 12 -14 9C-4 16 8 18 17 16Z", c.mantaH, op(.75))}${Sk("M27 2C22 10 14 24 6 40C2 50 -6 58 -16 63", c.mantaH, 1.4, op(.7))}</g>`;
    return Sk("M-30 0C-50 -2 -70 4 -94 0", c.mantaS, 1.8) + PV("s-atl-wing", 0, -2, wing(-.92, c.mantaS), "animation-duration:5s") + PV("s-atl-wing", 0, 2, wing(1, c.manta), "animation-duration:5s") + P("M27 -7C31 -11 37 -11.6 43 -8.4C40.6 -6.6 37 -5.6 33 -4.4ZM27 7C31 11 37 11.6 43 8.4C40.6 6.6 37 5.6 33 4.4Z", c.mantaS) + P("M31 -5.4C33 -2 33 2 31 5.4C24 10 -10 9 -34 1.4C-35 .6 -35 -.6 -34 -1.4C-10 -9 24 -10 31 -5.4Z", c.manta) + P("M30 -4.6C24 -8 4 -8 -16 -4.4C2 -4.4 20 -4 30 -4.6Z", c.mantaH, op(.8)) + P("M-24 0L-36 -4.6L-33 0Z", c.mantaS); };
  // a jellyfish: a clear bell with a scalloped edge, frilled arms in the middle, fine threads round them
  const jelly = (s, dl) => `<g transform="scale(${s})">${dk ? AN("s-glow", `<circle r="70" fill="${u("jg")}"/>`, `--lo:.6;animation-duration:4s;animation-delay:${dl}s`) : ""}${PV("s-sway", 0, 4, Sk("M-19 0C-23 18 -15 32 -21 54M-12 2C-15 22 -9 40 -13 66M12 2C9 20 16 36 11 60M19 0C16 18 24 30 18 50", c.jelly, 1.3, op(.8)) + P("M-7 0C-11 12 -4 20 -9 32C-11 40 -5 46 -8 56C-2 48 -3 40 -1 33C2 22 -2 12 0 0ZM1 0C5 12 0 22 4 32C7 42 2 48 5 60C10 50 9 40 9 32C9 20 5 12 7 0Z", c.jelly, op(.75)) + Sk("M-6 4C-8 14 -2 22 -5 34M4 4C6 16 3 24 7 36", c.jellyH, 1.2, op(.6)), `--a:5deg;animation-duration:3.6s;animation-delay:${dl}s`)}${PV("s-pulse", 0, 0, P("M-25 2C-27 -20 -14 -31 0 -31C14 -31 27 -20 25 2C22 6 19 6 16.6 3C14 7 9.6 7 8.2 3.4C5 7.4 0 7 -.2 3.6C-3 7.4 -7.4 7 -8.4 3.4C-10 7 -14.4 7 -16.8 3C-19 6 -22 6 -25 2Z", c.jelly, op(.82)) + P("M-15 0C-16 -12 -9 -20 0 -20C9 -20 16 -12 15 0C8 3 -8 3 -15 0Z", c.jellyH, op(.3)) + P("M-19 -8C-18 -19 -9 -26.4 1 -26.4C-7 -22.4 -13 -16 -15 -7Z", c.jellyH, op(.7)) + Sk("M-25 1C-22 5 -19 5 -16.8 2C-14.4 6 -10 6 -8.4 2.4C-7.4 6 -3 6.4 -.2 2.6C0 6 5 6.4 8.2 2.4C9.6 6 14 6 16.6 2C19 5 22 5 25 1", c.jellyH, 1.1, op(.7)), `animation-duration:3.2s;animation-delay:${dl}s`)}</g>`;
  if (dk) defs += rad(id + "jg", [[0, c.jelly, .6], [.4, c.jelly, .2], [1, c.jelly, 0]]);
  // an oil jar (an amphora) lying in the sand, and an octopus at home in it, one arm out feeling over the sand
  const amphora = (oct) => { const body = "M-6 -9C-16 -11 -22 -22 -40 -23C-62 -24 -84 -12 -98 -3L-106 -4V5L-98 4C-84 14 -62 25 -40 24C-22 23 -16 11 -6 9Z";
    let s = Sk("M-8 -11C-10 -27 -30 -33 -42 -20", c.clayS, 5) + Sk("M-8.6 -11.6C-11 -26 -30 -31.6 -42 -20.6", c.clay, 3) + P(body, c.clay) + P("M-98 4C-84 14 -62 25 -40 24C-22 23 -16 11 -6 9V2C-20 5 -28 12 -44 12C-64 12 -84 6 -106 1V5Z", c.clayS) + P("M-88 -7C-74 -16 -56 -21 -40 -19.6C-30 -18.6 -24 -13 -18 -10C-34 -15 -66 -13 -88 -7Z", c.clayH, op(.8));
    const n = `${id}am`; defs += `<clipPath id="${n}"><path d="${body}"/></clipPath>`; s += `<g clip-path="url(#${n})">${P("M-58 -30Q-50 0 -58 30H-36Q-28 0 -36 -30Z", c.clayS)}${P("M-61 -30Q-53 0 -61 30H-58.6Q-50.6 0 -58.6 -30ZM-35 -30Q-27 0 -35 30H-32.6Q-24.6 0 -32.6 -30Z", c.ink, op(.7))}<g transform="translate(-44 0) rotate(90)">${Sk(scroll(-24, 24, 5, 11), c.clayH, 2)}</g>${Sk("M-74 -30Q-68 0 -74 30", c.clayS, 2)}</g>`;
    s += P(ell(-2, 0, 5.6, 13), c.clayH) + P(ell(-1, 0, 4, 10), dk ? "#0A1020" : "#4A2018");
    if (oct) { const arm = (pts, w, col, sk = "") => P(limb(pts, w), col) + sk; const suck = (pts, r) => dots(pts, r, c.octoH);
      s += arm([[8, 3], [18, 12], [32, 15], [44, 12], [50, 6], [47, 2], [43, 4.4]], [8, 7, 6, 5, 3.6, 2.6, 1.6], c.octoS) + arm([[2, 6], [-6, 15], [-18, 21], [-30, 21], [-35, 16], [-31, 13]], [8, 7, 5.6, 4, 3, 1.8], c.octoS)
        + P("M-4 -9C2 -17 14 -19 20 -12C24 -8 23 -2 21 2C18 9 8 12 0 10C-4 6 -6 -3 -4 -9Z", c.octo) + P("M-3 -9C3 -16 12 -17.4 17.6 -13C10 -13 3 -9 0 -2C-2 -4 -4 -6 -3 -9Z", c.octoH, op(.7)) + P(ell(16, -11, 4.4, 4), c.octo) + P(ell(7.6, -13, 4, 3.6), c.octo) + P(ell(16.4, -11.4, 2.7, 2.4), dk ? "#D8B878" : "#F4D58A") + P(ell(8, -13.4, 2.4, 2.1), dk ? "#D8B878" : "#F4D58A") + P(rect(14.2, -12.1, 4.4, 1.5) + rect(6.2, -14, 3.8, 1.3), "#1A1218") + Sk("M13 -14.4Q16.6 -16.4 20 -13M5 -16Q8 -17.6 11 -15.4", c.octoS, 1.2)
        + PV("s-sway", 14, 5, arm([[0, 0], [10, 9], [22, 12], [38, 9], [50, 12], [58, 20], [55, 26], [49, 24.6], [50, 21]], [9, 8.4, 7, 6, 5, 4, 3, 2.2, 1.4], c.octo, suck([[12, 12.6], [18, 14.4], [24, 14.8], [30, 13.6], [36, 12], [42, 12], [48, 14], [52, 17.6]], 1.2)), "--a:2.6deg;animation-duration:5.2s") + arm([[6, 8], [4, 17], [10, 25], [22, 28], [31, 25], [30, 20], [25.6, 21]], [8.6, 7.6, 6.2, 5, 3.6, 2.6, 1.6], c.octo, suck([[2.6, 14], [4.4, 20], [9, 26], [15, 29], [21, 29.6], [27, 28]], 1.1)) + P(circ(2, -4, 1.1) + circ(6, 1, 1.3) + circ(12, -3, 1) + circ(10, 4, .9), c.octoH); }
    return s; };
  // a shore crab, side on to us on its walking legs: four pair of legs and one pair of claws, small stalked eyes
  const crab = () => { const cy = "animation-duration:9s", a = dk ? "#A8483E" : "#E0603F", a2 = dk ? "#6E2C34" : "#B03F2C", a3 = dk ? "#D67A62" : "#F79A72"; const leg = (m, x, y, l, h, k) => PV("s-crabl", m * x, y, Sk(`M0 0Q${m * l * .4} ${-h} ${m * l * .66} ${-h * .5}L${m * l} ${10 - y}`, a2, 2.6), `${cy};--l:${k % 2 ? -8 : 8}deg`);
    const claw = m => `<g transform="scale(${m} 1)">${Sk("M13 -3L22 -1L27 -8", a, 4)}${at(27, -9, P("M-5 1C-7 -5 -4 -10 1 -12C.4 -8 1 -6 2.6 -4.4C4 -7 5.4 -9 5.4 -12C9 -8 9.4 -2 6 2C3 5 -3 5 -5 1Z", a) + P("M-4 -1C-5 -5 -3 -8 -.4 -9.6C-1.6 -6 -1 -3.4 -4 -1Z", a3))}</g>`;
    let lg = ""; [[15, 1, 21, 9], [14, -1, 26, 11], [12, -3, 28, 13], [9, 3, 15, 5]].forEach(([x, y, l, h], k) => { lg += leg(-1, x, y, l, h, k) + leg(1, x, y, l, h, k + 1); });
    return AN("s-crab", P(ell(0, 10.5, 32, 3.6), c.shade, op(.2)) + AN("s-craby", lg + claw(-1) + claw(1) + Sk("M-4.4 -9L-5.4 -14M4.4 -9L5.4 -14", a, 2) + P(ell(-5.6, -15, 1.9, 2.2) + ell(5.6, -15, 1.9, 2.2), "#1C1A24") + P(circ(-6.1, -15.8, .6) + circ(5.1, -15.8, .6), "#FFFFFF", op(.8)) + P("M-19 -4L-20.6 -8L-16.4 -7.6L-16 -10.6L-11.6 -9.6C-6 -12 6 -12 11.6 -9.6L16 -10.6L16.4 -7.6L20.6 -8L19 -4C18 3 10 7 0 7C-10 7 -18 3 -19 -4Z", a) + P("M-18.4 -2C-10 3.4 10 3.4 18.4 -2C17 4 10 7 0 7C-10 7 -17 4 -18.4 -2Z", a2, op(.8)) + P("M-14 -6.4C-8 -9.6 2 -9.8 8 -8.4C1 -7 -6 -5.4 -14 -6.4Z", a3) + P(circ(-6, -3.4, 1.1) + circ(5, -4, 1.1) + circ(0, -1.6, .9), a2), cy), `${cy};--cx:22px`); };
  // a great whale, for the finish: a humpback going by in the blue behind the palace, long flippers, pleats under its jaw
  const whale = k => { const b0 = dk ? "#1F5378" : "#3389AC", b1 = dk ? "#2F6E92" : "#58AAC4", b2 = dk ? "#5C9CB6" : "#B4E2E4", b3 = dk ? "#153C5C" : "#26708F"; const back = "M236 4C228 -20 186 -40 128 -46C60 -52 0 -46 -48 -36C-58 -46 -70 -50 -82 -50C-80 -42 -84 -34 -92 -28C-136 -18 -176 -10 -206 -9C-224 -22 -246 -38 -276 -42C-270 -28 -260 -14 -246 -5C-258 4 -272 16 -280 32C-252 28 -224 16 -204 3C-150 10 -100 26 -40 38C40 52 130 50 190 30C216 20 234 14 236 4Z";
    let pl = ""; for (let i = 0; i < 6; i++) pl += `M${218 - i * 6} ${14 + i * 4}C${160 - i * 6} ${30 + i * 4.4} ${90 - i * 4} ${34 + i * 3} ${30 - i * 8} ${34 + i * 1.6}`;
    return at(0, 0, `<g transform="scale(1 1)">${P("M96 26C92 52 70 84 26 104C18 106 16 100 22 94C44 76 58 54 64 30Z", b3)}</g>` + P(back, b0) + P("M236 4C226 -4 200 -4 172 4C120 18 40 22 -40 20C-100 16 -160 4 -204 3C-150 10 -100 26 -40 38C40 52 130 50 190 30C216 20 234 14 236 4Z", b2) + Sk(pl, b1, 1.8) + P("M228 -10C210 -28 172 -38 124 -42C70 -45 10 -42 -40 -32C20 -38 90 -38 140 -30C180 -24 210 -16 228 -10Z", b1) + P("M-276 -42C-256 -34 -236 -20 -216 -8C-232 -12 -246 -22 -258 -28C-264 -32 -270 -36 -276 -42Z", b1)
      + PV("s-sway", 112, 18, P("M14 -4C12 26 -12 72 -60 98C-70 102 -73 96 -66 90C-46 72 -30 48 -22 2Z", b0) + P("M14 -4C12 26 -12 72 -60 98C-36 78 -10 48 -4 0Z", b1), "--a:6deg;animation-duration:3.4s") + Sk("M236 4C216 8 190 6 168 14", b3, 2) + P(ell(166, 6, 3, 2.6), dk ? "#0A2236" : "#14455C") + dots([[214, -12], [202, -18], [190, -22], [206, -8]], 1.8, b3), 0, k); };
  // the finish: light gathers in the crystal at (x, y), a ring goes out through the water, the whale passes, bubbles rise
  defs += rad(id + "ring", [[0, c.glow, 0], [.7, c.glow, 0], [.9, c.glow, dk ? .2 : .4], [.955, dk ? "#C8FBFF" : "#FFFFFF", dk ? .5 : .75], [.975, c.glow, dk ? .16 : .25], [1, c.glow, 0]]) + (dk ? "" : rad(id + "gl", [[0, "#FFFFFF", 1], [.3, "#E4FFFB", .7], [1, "#BFF9F2", 0]]));
  const finTop = (x, y, r, k) => { seed(88); let s = ""; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + R(-.2, .2), l = R(70, 190) * k; s += `<g class="sa s-f-on s-atl-in" opacity="0" style="--x:${Math.round(Math.cos(a) * l)}px;--y:${Math.round(Math.sin(a) * l)}px;--t:${n1(R(0, .7))}s">${dots([[0, 0]], R(1.6, 3) * k, dk ? "#D8FFFF" : "#FFFFFF")}</g>`; }
    s += `<circle class="sa s-f-on s-atl-gather" opacity="0" r="${n1(150 * k)}" fill="${u(dk ? "g" : "gl")}"/>`;
    s += [[1.5, 3.8], [2.1, 4]].map(([t, l]) => `<circle class="sa s-f-on s-f-ring" opacity="0" style="--t:${t}s;--l:${l}s" r="${r}" fill="${u("ring")}"/>`).join(""); return at(x, y, s); };
  const finBub = (list, h) => { seed(91); return list.map(([x, y, n]) => { let s = ""; for (let i = 0; i < n; i++) s += at(x + R(-34, 34), y + R(-20, 20), `<g class="sa s-f-on s-f-rise" opacity="0" style="--t:${n1(R(3, 4.6))}s;--l:${n1(R(2.6, 3.3))}s;--dx:${Math.round(R(-14, 14))}px;--h:${Math.round(-h * R(.6, 1))}px">${use("bb", 0, 0, 0, R(.8, 1.9))}</g>`); return s; }).join(""); };

  // ======================================================================= the two reefs, each drawn from its own bottom corner
  const RK = dk ? ["#28486A", "#40698A", "#162F4C"] : ["#6D94A2", "#A3C2BC", "#486F86"], RB = dk ? ["#1E3C5C", "#2F5676", "#122842"] : ["#5E8A9C", "#8BB2B6", "#3E677F"];
  const glowAt = (x, y, r, col, o1 = .5) => { if (!dk) return ""; const n = "q" + col.b.slice(1); if (!defs.includes(`"${id}${n}"`)) defs += rad(id + n, [[0, col.t, .75], [.4, col.t, .22], [1, col.t, 0]]); return `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${u(n)}" ${op(o1)}/>`; };
  const sw = (x, y, inner, a, d, dl = 0) => PV("s-sway", x, y, inner, `--a:${a}deg;animation-duration:${d}s;animation-delay:${dl}s`);
  const reefL = () => { seed(41); let s = "";
    s += boulder(48, 4, 190, 168, 0, RB) + boulder(142, 4, 150, 128, 1, RB);
    s += sw(58, -160, fan(7, VIO, {r: 92}) + tipsOn(5.2, "#B79BFF", 2.4), 2, 6) + glowAt(150, -190, 78, RED) + at(152, -118, staghorn(11, 1, RED, {len: 44, w: 9}).d + tipsOn(4.6, "#FF7A70"));
    s += at(100, -128, table([[0, -34, 96, 36], [-30, -10, 70, 22]], LIL)) + boulder(214, 6, 130, 84, 2, RK) + boulder(92, 8, 140, 104, 1, RK);
    s += glowAt(262, -92, 60, PINK) + at(222, -74, tubes([[-22, 44, 16, -16], [20, 40, 16, 17], [-8, 74, 20, -5], [11, 62, 18, 8]], YEL)) + at(62, -92, softy(8, 1.1, PINK)) + at(146, -76, brain(3, 48, 44, TEAL));
    s += boulder(178, 10, 120, 54, 0, RK) + boulder(262, 8, 88, 34, 1, RK) + boulder(40, 10, 120, 62, 2, RK);
    s += at(222, -36, lettuce([[-14, 50, 50, -22, -1], [16, 52, 54, 14, -1], [0, 54, 44, -4, 0], [-20, 40, 32, -26, 0], [20, 42, 34, 22, 0], [2, 40, 26, 0, 1]], GRN)) + at(56, -48, buttons(4, 34, 34, 22, MAG, YEL)) + glowAt(128, -70, 66, MAG) + at(128, -36, anemone(2, 1.05, CRM, MAG)) + clown(116, -78, 1.05, 1, -8) + clown(160, -60, .86, -1, 6);
    s += at(186, -10, urchin(4, 10, cc("#5A4A9A"))) + at(88, -8, star(13, ORA), 14);
    return s; };
  const reefR = () => { seed(57); let s = "";
    s += boulder(-46, 4, 190, 190, 1, RB) + boulder(-146, 4, 160, 146, 2, RB);
    s += sw(-128, -138, fan(9, MAG, {r: 96, spread: .92}) + tipsOn(4.9, "#FF7AC0", 2.4), 2, 6.6, -2) + glowAt(-52, -240, 80, TEAL) + glowAt(-128, -210, 80, MAG, .35) + at(-56, -180, staghorn(23, 1, TEAL, {len: 42, w: 8.6, n: 4}).d + tipsOn(5.3, "#5AF0DC"));
    s += boulder(-226, 6, 130, 96, 0, RK) + boulder(-104, 8, 150, 126, 2, RK) + at(-206, -88, tubes([[-20, 50, 17, -14], [22, 46, 16, 16], [-6, 82, 21, -3], [13, 68, 18, 9]], VIO)) + at(-94, -118, table([[4, -40, 108, 42], [-30, -14, 76, 26]], ORA)) + at(-160, -72, brain(6, 44, 40, PINK));
    s += boulder(-270, 8, 100, 44, 1, RK) + boulder(-180, 10, 130, 52, 0, RK) + boulder(-70, 10, 160, 78, 1, RK);
    s += glowAt(-222, -44, 60, TEAL) + at(-262, -32, staghorn(5, .8, YEL, {n: 5, spread: 1.2, len: 25, w: 6}).d + tipsOn(4.4, "#FFE27A", 2)) + at(-196, -40, lettuce([[-12, 44, 44, -20, -1], [14, 46, 46, 14, -1], [0, 48, 38, -4, 0], [-18, 36, 28, -26, 0], [18, 36, 28, 22, 0]], LIL)) + at(-108, -62, softy(12, 1, RED)) + at(-20, -104, P("M-13 6C-10 -4 -6 -7 0 -8C7 -7 11 -3 14 6Q0 10 -13 6Z", YEL.s) + whips([[-5, 72, -20], [-2, 108, -8], [2, 92, 10], [5, 62, 24]], YEL)) + at(-60, -76, buttons(9, 30, 32, 22, GRN, ORA));
    s += at(-150, -40, buttons(5, 22, 26, 18, TEAL, PINK)) + at(-300, 2, grass(9, 8, 32)) + at(-226, -4, star(12, MAG), -18);
    return s; };

  // ======================================================================= what both pictures share
  // ---------- the water: the sun above it to the left, soft shafts of its light, the bright skin of the surface ----------
  const water = (sx, rays, hw) => { let s = `<rect x="${X0}" width="${X1 - X0}" height="${Y1}" fill="${u("sea")}"/><ellipse cx="${sx}" cy="-30" rx="${hw}" ry="300" fill="${u("ray")}" ${op(dk ? .7 : .9)}/>`;
    s += rays.map(([x, w, l, a, o1], i) => `<g transform="translate(${x} -40) rotate(${a})"><g class="sa s-atl-ray" style="animation-duration:${9 + i * 1.7}s;animation-delay:${-i * 2.3}s"><ellipse rx="${w}" ry="${l}" fill="${u("ray")}" ${op(o1)}/></g></g>`).join("");
    seed(12); let f = "", g = ""; for (let r = 0; r < 4; r++) for (let x = X0 - 20 + r * 17; x < X1 + 30; x += R(70, 130) * (1.3 - r * .2)) { const w = R(22, 50) * (1.25 - r * .22), y = 5 + r * 11 + R(-3, 3), h = R(2.6, 5) * (1.2 - r * .22); const d = `M${PT(x - w, y)}Q${PT(x - w * .4, y - h)} ${PT(x, y - h * .3)}T${PT(x + w, y)}Q${PT(x + w * .3, y + h)} ${PT(x - w * .1, y + h * .5)}T${PT(x - w, y)}Z`; r % 2 ? g += d : f += d; }
    return s + AN("s-atl-shim", P(f, c.surf, op(dk ? .3 : .75)), "--sx:14px;animation-duration:6s") + AN("s-atl-shim", P(g, c.surf, op(dk ? .2 : .55)), "--sx:-12px;animation-duration:7.4s;animation-delay:-3s"); };
  defs += lin(id + "h1", [[0, c.f1], [1, c.haze]]) + lin(id + "h2", [[0, c.f2], [1, mx(c.f2, c.haze, .5)]]);
  // the rock the palace stands on: big blocks behind in shade, smaller ones fallen in front
  const rocky = (kx = 1) => { seed(9); const Q = a => [a[0] * kx, a[1], a[2] * Math.sqrt(kx), a[3], a[4]]; let s = P(smooth([[-436, 190], [-404, 128], [-350, 80], [-300, 70], [300, 70], [350, 80], [410, 130], [440, 190]].map(p => [p[0] * kx, p[1]]), false) + "Z", c.rockDk); const D1 = [mx(c.rock, c.rockDk, .35), mx(c.rockHi, c.rock, .45), mx(c.rockSh, c.rockDk, .4)];
    [[-376, 178, 120, 84, 0], [-296, 176, 130, 106, 1], [-206, 176, 130, 108, 2], [374, 178, 124, 88, 1], [290, 176, 130, 106, 2], [204, 176, 130, 108, 0]].forEach(a => { s += boulder(...Q(a), D1); });
    [[-416, 186, 74, 46, 2], [-342, 188, 104, 60, 1], [-250, 190, 110, 70, 0], [412, 186, 80, 50, 0], [336, 188, 108, 64, 2], [252, 190, 110, 60, 1]].forEach(a => { s += boulder(...Q(a)); }); return s; };
  const fishIn = [[-120, -40, 1, 26, "#FFB04A"], [40, -66, -1, 32, "#FFD84E"], [96, -26, 1, 38, "#FF8F7A"]].map(([x, y, m, d, col], i) => { seed(60 + i); return cross(x, y, m, d, fish(i === 1 ? "fb" : "fa", dk ? mx(col, "#0A3450", .78) : col, .72, m), -190, 190); }).join("");
  const ST = {b: c.mb, h: c.mbh, s: c.mbd, l: c.mbx, f: c.mbs, fl: c.mbd};
  def("sh", seahorse(ST, false));
  // ---------- bubbles and specks of light ----------
  const bubbles = (list, sd) => { seed(sd); return list.map(([x, y, n, h]) => { let s = ""; for (let i = 0; i < n; i++) { const r = R(.45, 1.25), bx = x + R(-9, 9), rest = R(0, h * .8); s += at(bx, y - rest, AN("s-atl-up", use("bb", 0, 0, 0, r), `--a:${Math.round(rest)}px;--z:${Math.round(rest - h)}px;animation-duration:${n1(h / 38)}s;animation-delay:${n1(-rest / 38)}s`)); } return s; }).join(""); };
  const motes = n => { seed(33); const mo = []; for (let i = 0; i < n; i++) mo.push([R(X0, X1), R(70, Y1 - 180)]); return [0, 1, 2].map(k => AN("s-glow", dots(mo.filter((p, i) => i % 3 === k), k === 1 ? 1.5 : 1.1, c.bub, op(dk ? .7 : .8)), `--lo:.25;animation-duration:${5 + k * 1.3}s;animation-delay:${-k * 2}s`)).join(""); };
  const SHc = dk ? {b: "#B87E3E", h: "#E8BE74", s: "#7A4C34", l: "#5E3830", f: "#D09A54", fl: "#8A5A38"} : {b: "#F0A83C", h: "#FFDD8A", s: "#C8762E", l: "#A4561F", f: "#F7C860", fl: "#C98538"};
  const horse = (x, y, k) => at(x, y, AN("s-bob", PV("s-sway", 0, 0, seahorse(SHc, true), "--a:2.4deg;animation-duration:5s"), "--b:-9px;animation-duration:6s"), 0, k);
  const YF = dk ? "#C8AE55" : "#FFD84E", YF2 = dk ? "#7F8B62" : "#CFD890", OF1 = dk ? "#C97C50" : "#FF9A48", OF2 = dk ? "#7E6066" : "#D8A886";
  let b = "";
  if (!tall) {
  b += water(430, [[250, 60, 640, 9, .8], [420, 34, 560, 4, .7], [560, 86, 700, -3, .75], [800, 46, 620, -11, .7], [960, 100, 720, -17, .6], [1180, 40, 560, -23, .6]], 420);
  // ---------- the far city on its hills: each building stands on a ledge of its own ----------
  b += P("M-20 700V420H62C69 419 67 405 74 404H220C228 405 225 440 232 442H277C284 443 281 472 288 474H324C342 480 386 548 420 600V700Z", u("h1")) + ftemple(142, 404, 128, 96, 6, T1) + fhouse(234, 442, 40, 34, T1) + fhouse(287, 474, 34, 30, T1) + fhouse(26, 420, 34, 28, T1);
  b += P("M1300 700V420H1172C1165 421 1169 439 1162 440H1096C1089 441 1093 480 1086 482H1052C1045 483 1049 514 1042 516H1012C996 521 966 556 940 590V700Z", u("h1")) + fpharos(1132, 440, 226, T1) + ftemple(1226, 420, 92, 74, 5, T1, 3) + fhouse(1056, 482, 36, 30, T1) + fhouse(1016, 516, 34, 26, T1);
  b += farcade(-10, 330, 560, 582, 74, 60, 8, T2, 5) + P("M-20 700V552C90 546 200 556 340 580V700ZM1300 700V520C1200 512 1080 540 920 600V700Z", u("h2")) + fhouse(1180, 530, 42, 38, T2) + fhouse(1222, 527, 34, 52, T2);
  b += `<rect y="562" width="1280" height="140" fill="${u("plain")}"/>`;
  // ---------- far swimmers ----------
  b += cross(1100, 196, -1, 150, `<g transform="scale(-1 1) rotate(-10)">${AN("s-bob", manta(), "--b:-8px;animation-duration:9s")}</g>`);
  // ---------- the finish: the whale, behind everything near ----------
  b += at(0, 300, `<g class="sa s-f-on s-atl-whale" opacity="0" style="--a:-250px;--z:1570px;--t:.8s;--l:11s">${PV("s-sway", 0, 0, whale(1), "--a:1.6deg;animation-duration:5.6s")}</g>`);
  // ---------- the rock the palace stands on ----------
  const PX = 640, PY = 512;
  b += at(PX, PY, rocky());
  // small corals and weed that grow on that rock
  b += at(PX - 366, PY + 98, staghorn(31, .5, PINK, {len: 20, w: 5}).d) + at(PX - 326, PY + 104, grass(3, 7, 24, 20)) + at(PX + 330, PY + 80, grass(8, 8, 26, 22)) + at(PX + 392, PY + 104, fan(14, ORA, {r: 40, spread: .9})) + at(PX - 312, PY + 132, brain(8, 18, 13, ORA));
  b += at(PX, PY, palace({half: 322, towers: [[-264, 176, 50, {win: [-24, -72, -120], s: 3}], [-202, 118, 40, {win: [-60], s: 4}], [202, 118, 40, {win: [-60], s: 6}], [264, 92, 50, {broken: 1, win: [-24], s: 8}]], stair: {n: 15, w0: 180, dw: 25, h: 12}, clusters: [[-310, -2, .9, 1], [310, -2, .8, -1]], fish: fishIn}));
b += statue(PX - 168, PY + 120, 1) + statue(PX + 168, PY + 120, -1);
  // ---------- the sand, blown up over the lowest steps ----------
  const S0 = [[-30, 676], [120, 668], [240, 664], [330, 656], [400, 664], [500, 676], [640, 683], [770, 676], [850, 654], [910, 646], [980, 656], [1080, 664], [1180, 658], [1310, 664]];
  b += P(smooth(S0, false) + `V${Y1 + 10}H-30Z`, u("sand")) + Sk(smooth(S0.slice(2, 12), false), c.sandH, 2, op(.7));
  seed(5); b += avenue(640, 686, 96, 648, 850, 240, 8);
  b += ripples([[540, 742, 70, 3], [820, 740, 80, 4], [470, 786, 90, 2], [890, 786, 100, 2], [770, 706, 46, 2]]);
  b += at(0, 800, kelp(3, 500, 70, 1.35), 0) + at(74, 780, kelp(6, 420, 56, 1.15, -2)) + at(1206, 790, kelp(5, 470, 50, 1.25, -1)) + at(1262, 800, kelp(9, 540, 60, 1.35, -3));
  b += at(0, 800, reefL()) + at(1280, 800, reefR());
  // the top of the broken tower, where it came to rest, half in the sand
  defs += `<clipPath id="${id}ft"><path d="M760 560H1010V694Q960 690 920 699T850 706T760 712Z"/></clipPath>`;
  b += `<g clip-path="${u("ft")}">${at(866, 716, use("tb"), 62, 1.3)}</g>` + drift(806, 968, 714, 17, .36) + P(rp([[776, 716], [782, 700], [800, 698], [806, 710], [802, 718]], 3), c.mbs) + P(rp([[780, 702], [798, 699], [803, 708], [786, 709]], 2), c.mb);
  b += capital(520, 716, .8, -16) + drum(236, 726, 22, 60, 10) + plaque(380, 760, 1, -4) + drift(238, 330, 774, 14, .4) + at(500, 766, star(12, RED), 20) + at(216, 806, grass(5, 8, 40, 30));
  // coral has taken hold of one corner of it
  b += at(262, 668, staghorn(31, .6, PINK, {len: 22, w: 5.4}).d, -8) + at(286, 668, buttons(15, 12, 20, 10, YEL, ORA), -4);
  b += at(938, 764, `<g transform="scale(-1 1)">${amphora(true)}</g>`, -6, .82) + at(1046, 752, clam(), 0, .8);
  b += at(748, 752, crab(), 0, .9);
  // ---------- swimmers ----------
  b += cross(268, 208, 1, 120, AN("s-bob", turtle(), "--b:-10px;animation-duration:7s"));
  b += cross(946, 236, -1, 84, school(5, 11, 84, 30, "fb", YF, YF2, -1)) + cross(330, 372, 1, 72, school(8, 13, 78, 34, "fa", OF1, OF2));
  b += at(1010, 372, AN("s-bob", jelly(.9, -1), "--b:-20px;animation-duration:9s")) + at(1130, 300, AN("s-bob", jelly(.55, -2.4), "--b:-14px;animation-duration:11s;animation-delay:-4s")) + at(404, 120, AN("s-bob", jelly(.62, -.6), "--b:-16px;animation-duration:10s;animation-delay:-7s"));
  b += horse(1100, 560, .92);
  b += bubbles([[232, 690, 6, 420], [1062, 700, 6, 440], [714, 330, 4, 240], [960, 740, 4, 300], [128, 700, 4, 500], [520, 470, 3, 260]], 21);
  b += motes(40) + finBub([[150, 700, 5], [1100, 700, 5], [560, 640, 3], [760, 640, 3]], 420) + finTop(PX, PY - 466, 1150, 1);
  }
  else {
  const PX = 195, PY = 464, S = .77;
  b += water(70, [[10, 50, 560, 8, .8], [120, 70, 640, 2, .7], [250, 40, 520, -5, .7], [350, 80, 620, -12, .7], [470, 50, 560, -18, .5], [-90, 60, 560, 14, .6]], 330);
  // ---------- the far city ----------
  b += P("M-150 620V352H0C7 353 4 374 11 376H34C50 382 104 480 120 560V620Z", u("h1")) + ftemple(-66, 352, 108, 84, 6, T1) + fhouse(-2, 376, 34, 30, T1) + P("M540 620V362H398C391 363 394 380 388 382H384C378 383 382 397 376 398H320C304 404 284 490 280 560V620Z", u("h1")) + fpharos(350, 398, 176, T1) + ftemple(456, 362, 96, 74, 5, T1, 3) + fhouse(386, 382, 30, 26, T1);
  b += farcade(-140, 60, 520, 536, 62, 54, 6, T2, 4) + P("M-150 620V514C-90 506 0 512 80 540V620ZM540 620V492C470 484 380 500 300 560V620Z", u("h2"));
  b += `<rect x="-130" y="508" width="650" height="110" fill="${u("plain")}"/>`;
  b += cross(330, 150, -1, 120, `<g transform="scale(-1 1) rotate(-12)">${AN("s-bob", at(0, 0, manta(), 0, .6), "--b:-6px;animation-duration:9s")}</g>`);
  b += at(0, 208, `<g class="sa s-f-on s-atl-whale" opacity="0" style="--a:-150px;--z:560px;--t:.8s;--l:11s">${PV("s-sway", 0, 0, whale(.58), "--a:1.6deg;animation-duration:5.6s")}</g>`);
  // ---------- the rock, the palace, its statues ----------
  b += at(PX, PY, rocky(.72), 0, S);
  b += at(PX, PY, palace({half: 238, towers: [[-206, 176, 48, {win: [-24, -72, -120], s: 3}], [206, 92, 48, {broken: 1, win: [-24], s: 8}]], stair: {n: 15, w0: 156, dw: 12, h: 12}, clusters: [[-232, -2, .7, 1], [232, -2, .66, -1]], fish: fishIn}), 0, S);
  b += at(PX, PY, statue(-126, 122, 1) + statue(126, 122, -1), 0, S);
  b += at(20, 552, staghorn(31, .5, PINK, {len: 18, w: 5}).d) + at(368, 552, fan(14, LIL, {r: 36, spread: .9})) + at(42, 566, grass(3, 7, 20, 18)) + at(344, 566, brain(8, 15, 11, PINK));
  // ---------- the sand and the avenue ----------
  const S1 = [[-150, 584], [-60, 576], [10, 580], [60, 590], [120, 597], [195, 602], [270, 596], [318, 582], [356, 576], [420, 580], [540, 572]];
  b += P(smooth(S1, false) + "V860H-150Z", u("sand")) + Sk(smooth(S1.slice(1, 10), false), c.sandH, 2, op(.7));
  b += avenue(196, 604, 58, 222, 880, 150, 9) + ripples([[60, 612, 44, 3], [318, 640, 40, 3], [300, 752, 50, 2], [20, 768, 60, 3]]);
  b += at(-76, 770, kelp(3, 400, 50, 1.05)) + at(-6, 740, kelp(6, 300, 26, .86, -2)) + at(398, 720, kelp(5, 330, -6, .9, -1)) + at(462, 760, kelp(9, 430, 40, 1.1, -3));
  // the top of the broken tower, half in the sand
  defs += `<clipPath id="${id}ft"><path d="M0 520H150V634Q110 630 80 636T0 640Z"/></clipPath>`;
  b += `<g clip-path="${u("ft")}">${at(38, 648, use("tb"), 58, 1.05)}</g>` + drift(0, 124, 650, 13, .4);
  b += at(-150, 764, reefL(), 0, .82) + at(536, 706, reefR(), 0, .82);
  { seed(71); b += boulder(-86, 852, 190, 96, 0, RK) + boulder(24, 854, 110, 56, 1, RK) + boulder(460, 852, 200, 160, 1, RK) + boulder(352, 854, 130, 78, 2, RK); }
  b += at(446, 712, brain(3, 42, 36, TEAL)) + at(402, 764, lettuce([[-14, 50, 50, -22, -1], [16, 52, 54, 14, -1], [0, 54, 44, -4, 0], [2, 40, 26, 0, 1]], GRN)) + at(348, 803, buttons(5, 20, 26, 18, MAG, YEL), -16) + at(8, 812, star(12, ORA), 14);
  // ---------- the number, a fallen capital, the jar ----------
  b += capital(268, 652, .62, 14) + plaque(152, 742, 1.03, -3) + drift(18, 96, 755, 11, .4) + at(258, 746, star(10, RED), 20) + at(40, 644, staghorn(31, .5, PINK, {len: 22, w: 5.4}).d, -8) + at(60, 646, buttons(15, 10, 18, 9, YEL, ORA), -4);
  b += at(312, 684, `<g transform="scale(-1 1)">${amphora(true)}</g>`, -6, .56);
  // ---------- swimmers, bubbles ----------
  b += cross(64, 158, 1, 96, AN("s-bob", at(0, 0, turtle(), 0, .64), "--b:-8px;animation-duration:7s"));
  b += cross(342, 236, -1, 64, at(0, 0, school(5, 6, 44, 26, "fb", YF, YF2, -1), 0, .66)) + cross(50, 226, 1, 58, at(0, 0, school(8, 6, 44, 24, "fa", OF1, OF2), 0, .66));
  b += at(358, 300, AN("s-bob", jelly(.56, -1), "--b:-16px;animation-duration:9s")) + at(262, 92, AN("s-bob", jelly(.3, -2.4), "--b:-10px;animation-duration:11s;animation-delay:-4s")) + at(452, 216, AN("s-bob", jelly(.7, -.6), "--b:-14px;animation-duration:10s;animation-delay:-7s"));
  b += horse(350, 578, .58);
  b += bubbles([[22, 640, 5, 380], [368, 610, 5, 400], [262, 300, 3, 180], [292, 640, 3, 240], [-60, 640, 4, 420], [450, 600, 4, 420]], 21) + motes(26) + finBub([[30, 640, 5], [370, 620, 5], [200, 600, 3]], 360) + finTop(PX, PY - 466 * S, 760, .72);
  }
  return pack(slim(`<svg viewBox="${tall ? "0 0 390 844" : `0 0 ${W} ${H}`}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" data-fin="12" stroke-linejoin="round" stroke-linecap="round" role="img" aria-label="Atlantis: a sunken Greek palace of white marble with a gold-ribbed dome and a glowing crystal, a stair and a paved avenue leading to it, a coral reef on either side, a sea turtle, a manta and fish"><defs>${defs}</defs>${b}</svg>`), id);
};
