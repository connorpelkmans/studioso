/* Scene toolkit: flat layered shapes, like the app's own scenes (no outlines, depth from haze and value). */
const W = 1280, H = 800;
const n1 = v => Math.round(v * 10) / 10;
const PT = (x, y) => n1(x) + " " + n1(y);
const poly = pts => "M" + pts.map(p => PT(p[0], p[1])).join("L") + "Z";
const rect = (x, y, w, h) => `M${PT(x, y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`;
const circ = (x, y, r) => `M${PT(x - r, y)}a${n1(r)} ${n1(r)} 0 1 0 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 0 ${n1(-2 * r)} 0Z`;
const ell = (x, y, rx, ry) => `M${PT(x - rx, y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(2 * rx)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-2 * rx)} 0Z`;
const seg = (x1, y1, x2, y2) => `M${PT(x1, y1)}L${PT(x2, y2)}`;
let SD = 1; const seed = s => { SD = s; }; const rnd = () => (SD = SD * 16807 % 2147483647) / 2147483647;
const R = (a, b) => a + rnd() * (b - a);
const ridge = (base, waves, step = 8, sharp = false, x0 = -40, x1 = W + 40) => { const p = []; for (let x = x0; x <= x1; x += step) { let y = base; for (const [a, l, ph] of waves) { const v = Math.sin(x / l + ph); y += sharp ? a * Math.abs(v) : a * v; } p.push([x, y]); } return p; };
const below = (pts, bottom = H + 20) => poly(pts.concat([[pts[pts.length - 1][0], bottom], [pts[0][0], bottom]]));
const yAt = (pts, x) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return pts[pts.length - 1][1]; };
// smooth closed/open path through points (Catmull-Rom to Bezier)
const smooth = (p, closed) => { const n = p.length, g = i => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; let d = "M" + PT(p[0][0], p[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) { const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2); d += "C" + PT(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6) + " " + PT(p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6) + " " + PT(p2[0], p2[1]); }
  return d + (closed ? "Z" : ""); };
// a puffy cloud: overlapping circles on a flat base
const cloud = (x, y, w, h, k = 6) => { let d = ""; for (let i = 0; i < k; i++) { const t = i / (k - 1), cx = x + (t - .5) * w * .8, r = h * (.42 + .38 * Math.sin(t * Math.PI)) * R(.85, 1.1); d += circ(cx, y - r * .55, r); } return d + ell(x, y, w * .5, h * .28); };
// a rounded canopy tree from a cluster of circles, returns {d, hi} (hi = lighter top-left blobs)
const canopy = (x, y, r, k = 7) => { let d = "", hi = ""; for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2 + R(-.3, .3), q = r * R(.35, .6), cx = x + Math.cos(a) * r * .55, cy = y + Math.sin(a) * r * .45; d += circ(cx, cy, q); if (Math.sin(a) < -.1 && Math.cos(a) < .4) hi += circ(cx - q * .2, cy - q * .2, q * .6); } d += circ(x, y, r * .6); return {d, hi}; };
const P = (d, fill, extra = "") => d ? `<path d="${d}" fill="${fill}"${extra ? " " + extra : ""}/>` : "";
const Sk = (d, col, w, extra = "") => d ? `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra ? " " + extra : ""}/>` : "";
const lin = (id, stops, x2 = 0, y2 = 1, x1 = 0, y1 = 0, extra = "") => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${extra}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ""}/>`).join("")}</linearGradient>`;
const rad = (id, stops, extra = "") => `<radialGradient id="${id}"${extra}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ""}/>`).join("")}</radialGradient>`;
// animated group helper: the class sets the motion (CSS in SCENE_CSS), style sets delay etc.
const AN = (cls, inner, st = "", tf = "") => `<g${tf ? ` transform="${tf}"` : ""}><g class="sa ${cls}"${st ? ` style="${st}"` : ""}>${inner}</g></g>`;
const sparkle = (x, y, r) => `M${PT(x, y - r)}Q${PT(x, y)} ${PT(x + r, y)}Q${PT(x, y)} ${PT(x, y + r)}Q${PT(x, y)} ${PT(x - r, y)}Q${PT(x, y)} ${PT(x, y - r)}Z`;
const svg = (body, defs, label) => `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" ${label ? `role="img" aria-label="${label}"` : `aria-hidden="true"`}><defs>${defs}</defs>${body}</svg>`;

// a waterfall: separate strands of falling water with wavy edges, a foamy curl where the water tips over the lip,
// streaks that flow down (animated dashes), getting paler as the water breaks up, then foam and mist where it lands.
// o = {id, x, top, bot, w0, w1, back, mid, front, foam, mist, n, speed, strands: [[centre -1..1, width 0..1], ...]}
const waterfall = o => { const {id, x, top, bot, w0, w1} = o, sp = o.speed || 1, strands = o.strands || [[0, 1]];
  const hw = t => (w0 + (w1 - w0) * Math.pow(t, 1.3)) / 2, Y = t => top + (bot - top) * t;
  let defs = lin(id + "g", [[0, o.mid], [.55, o.mid], [1, o.front, .9]]), body = "", clip = "";
  strands.forEach(([c0, wf], si) => { const ph = si * 1.7 + R(0, 3), Lp = [], Rp = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14, cx = x + c0 * hw(t), h = hw(t) * wf, wob = Math.sin(t * 9 + ph) * 1.6 * (.3 + t) + Math.sin(t * 23 + ph) * .8;
      Lp.push([cx - h + wob, Y(t)]); Rp.push([cx + h + wob * .6 - (t > .85 ? (t - .85) * 20 : 0) * 0, Y(t)]); }
    const d = smooth(Lp, false) + "L" + smooth(Rp.slice().reverse(), false).slice(1) + "Z"; clip += d;
    const inner = Lp.map(([lx, ly], i) => [lx + (Rp[i][0] - lx) * .18, ly]), inner2 = Rp.map(([rx, ry], i) => [rx - (rx - Lp[i][0]) * .22, ry]);
    body += P(d, o.back) + P(smooth(inner, false) + "L" + smooth(inner2.slice().reverse(), false).slice(1) + "Z", `url(#${id}g)`);
    // the curl at the lip: white foam with a scalloped lower edge
    const lx = Lp[0][0], rx = Rp[0][0], wd = rx - lx; let curl = `M${PT(lx - 2, top - 3)}Q${PT((lx + rx) / 2, top - 7)} ${PT(rx + 2, top - 3)}L${PT(rx + 1, top + 5)}`;
    const k = Math.max(2, Math.round(wd / 9)); for (let j = k; j > 0; j--) { const xa = lx + wd * j / k, xb = lx + wd * (j - 1) / k; curl += `Q${PT((xa + xb) / 2, top + 13 + (j % 2) * 4)} ${PT(xb, top + 5)}`; }
    body += P(curl + "Z", o.front) + P(`M${PT(lx + 2, top - 2)}Q${PT((lx + rx) / 2, top - 5)} ${PT(rx - 2, top - 2)}`, "none") + Sk(`M${PT(lx + 3, top - 1)}Q${PT((lx + rx) / 2, top - 4.5)} ${PT(rx - 3, top - 1)}`, "#FFFFFF", 2);
  });
  defs += `<clipPath id="${id}c"><path d="${clip}"/></clipPath>`;
  // flowing streaks across all strands
  const n = o.n || 14; let st = ""; for (let i = 0; i < n; i++) { const f = -1 + 2 * (i + .5) / n, pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push([x + f * hw(t) + Math.sin(t * 7 + i) * 1.2, Y(t)]); }
    const da = R(14, 40), gap = R(18, 50);
    st += `<path d="${smooth(pts, false)}" fill="none" stroke="${i % 3 ? o.front : "#FFFFFF"}" stroke-width="${n1(R(1.4, 3))}" stroke-linecap="round" stroke-dasharray="${n1(da)} ${n1(gap)}" opacity="${n1(R(.55, .95))}" class="s-dash" style="--d:${n1(-(da + gap) * 2)}px;animation-duration:${n1(R(.8, 1.3) / sp)}s;animation-delay:${n1(-R(0, 1))}s"/>`; }
  body += `<g clip-path="url(#${id}c)">${st}</g>`;
  // foam, splash droplets and mist where it lands
  const fw = hw(1) + 18; let fm = ""; for (let i = 0; i < 10; i++) { const fx = x - fw + (2 * fw) * i / 9, r = R(9, 17) * (1 - Math.abs(i - 4.5) / 9);
    fm += AN("s-pulse", P(circ(fx, bot - 3 + R(-3, 3), r), o.foam), `animation-duration:${n1(R(1.1, 2))}s;animation-delay:${n1(-R(0, 2))}s`); }
  body += P(ell(x, bot + 4, fw + 12, 9), o.foam, `opacity=".9"`) + fm;
  for (let i = 0; i < 6; i++) { const dx = R(-fw, fw); body += AN("s-spout", P(circ(x + dx, bot - 18 - R(0, 10), R(2, 3.4)), o.foam), `animation-duration:${n1(R(1.2, 1.8))}s;animation-delay:${n1(-R(0, 2))}s`); }
  // mist puffs rise in front of the falling water, each kept wholly inside the falls' sides so it never drifts over (and gets
  // cut off by) the scenery beside them
  if (o.mist) for (let i = 0; i < 7; i++) { const u = (R(-fw, fw) + fw) / (2 * fw), r = R(10, 20), mx = x + (u * 2 - 1) * Math.max(0, hw(1) * .92 - r);
    body += AN("s-rise", P(circ(mx, bot - 6, r), o.mist, `opacity=".5"`), `animation-duration:${n1(R(3.5, 5.5))}s;animation-delay:${n1(-R(0, 5))}s;--h:-${n1(R(40, 90))}px`); }
  return {defs, body}; };

const SCENE_CSS = `
.sa{transform-box:fill-box}
.s-drift{animation:s-drift 60s linear infinite}@keyframes s-drift{from{transform:translateX(-260px)}to{transform:translateX(1540px)}}
.s-sway{transform-origin:50% 0;animation:s-sway 3.2s ease-in-out infinite alternate}@keyframes s-sway{from{transform:rotate(calc(var(--a,4deg) * -1))}to{transform:rotate(var(--a,4deg))}}
.s-swayb{transform-origin:50% 100%;animation:s-sway 4s ease-in-out infinite alternate}
.s-tw{transform-origin:50% 50%;animation:s-tw 3s ease-in-out infinite}@keyframes s-tw{0%,100%{opacity:.15;transform:scale(.5)}50%{opacity:1;transform:scale(1)}}
.s-glint{transform-origin:50% 50%;opacity:0;animation:s-glint 12s ease-out infinite}@keyframes s-glint{0%{opacity:0;transform:scale(.2) rotate(0)}2.5%{opacity:1;transform:scale(1.15) rotate(25deg)}6%,100%{opacity:0;transform:scale(.2) rotate(70deg)}}
.s-glow{animation:s-glow 3s ease-in-out infinite}@keyframes s-glow{0%,100%{opacity:var(--lo,.45)}50%{opacity:1}}
.s-rise{animation:s-rise 8s linear infinite}@keyframes s-rise{0%{transform:translateY(0);opacity:0}12%{opacity:1}85%{opacity:.8}100%{transform:translateY(var(--h,-220px));opacity:0}}
.s-fall{animation:s-fall 12s linear infinite}@keyframes s-fall{0%{transform:translate(0,0) rotate(0);opacity:0}8%{opacity:1}92%{opacity:1}100%{transform:translate(var(--dx,60px),var(--h,700px)) rotate(var(--r,400deg));opacity:0}}
.s-spin{transform-origin:50% 50%;animation:s-spin 60s linear infinite}@keyframes s-spin{to{transform:rotate(360deg)}}
.s-bob{animation:s-bob 7s ease-in-out infinite}@keyframes s-bob{50%{transform:translateY(var(--b,-10px))}}
.s-flow{animation:s-flow 1.6s linear infinite}@keyframes s-flow{from{transform:translateY(0)}to{transform:translateY(var(--f,40px))}}
.s-shim{animation:s-shim 4s ease-in-out infinite}@keyframes s-shim{0%,100%{opacity:.15;transform:translateX(0)}50%{opacity:.9;transform:translateX(var(--sx,12px))}}
.s-fly{animation:s-fly 34s linear infinite}@keyframes s-fly{0%{transform:translate(-200px,0)}25%{transform:translate(240px,-26px)}50%{transform:translate(680px,8px)}75%{transform:translate(1120px,-18px)}100%{transform:translate(1560px,4px)}}
.s-flap{transform-origin:50% 50%;animation:s-flap .5s ease-in-out infinite alternate}@keyframes s-flap{from{transform:scaleY(1)}to{transform:scaleY(-.6)}}
.s-wing{transform-origin:50% 50%;animation:s-wing 1.25s ease-in-out infinite}@keyframes s-wing{0%,100%{transform:scaleY(1)}45%{transform:scaleY(-.5) skewX(-6deg)}}
.s-breathe{transform-origin:50% 100%;animation:s-breathe 5s ease-in-out infinite}@keyframes s-breathe{50%{transform:scale(1.015,1.03)}}
.s-flick{animation:s-flick 2.4s steps(1) infinite}@keyframes s-flick{0%,100%{opacity:1}30%{opacity:.55}34%{opacity:1}70%{opacity:.75}}
.s-ray{transform-origin:50% 0;animation:s-ray 9s ease-in-out infinite alternate}@keyframes s-ray{from{transform:skewX(-4deg);opacity:.5}to{transform:skewX(4deg);opacity:1}}
.s-swim{animation:s-swim 40s linear infinite}@keyframes s-swim{0%{transform:translateX(1500px)}100%{transform:translateX(-300px)}}
.s-swimr{animation:s-swimr 46s linear infinite}@keyframes s-swimr{0%{transform:translateX(-300px)}100%{transform:translateX(1500px)}}
.s-pulse{transform-origin:50% 50%;animation:s-pulse 3.6s ease-in-out infinite}@keyframes s-pulse{50%{transform:scale(1.08)}}
.s-updown{animation:s-updown 9s ease-in-out infinite}@keyframes s-updown{0%,15%{transform:translateY(0)}50%,65%{transform:translateY(var(--u,-120px))}100%{transform:translateY(0)}}
.s-spout{transform-origin:50% 100%;animation:s-spout 7s ease-out infinite}@keyframes s-spout{0%,62%{transform:scale(.2,0);opacity:0}70%{transform:scale(1,1);opacity:1}90%{opacity:.6}100%{transform:scale(1.1,1.05);opacity:0}}

.s-dash{animation:s-dash 1.2s linear infinite}@keyframes s-dash{to{stroke-dashoffset:var(--d,-120px)}}
.s-shine{animation:s-shine 9s ease-in-out infinite}@keyframes s-shine{0%,55%{transform:translateX(-520px)}100%{transform:translateX(620px)}}
.s-cloudx{animation:s-cloudx 18s ease-in-out infinite alternate}
.s-zip{animation:s-zip 9s ease-in infinite}@keyframes s-zip{0%,10%{transform:translate(0,0);opacity:0}16%{opacity:1}78%{transform:translate(var(--zx,200px),var(--zy,200px));opacity:1}86%,100%{transform:translate(var(--zx,200px),var(--zy,200px));opacity:0}}
.s-wag{transform-origin:0% 100%;animation:s-sway 1.6s ease-in-out infinite alternate}@keyframes s-cloudx{from{transform:translateX(-30px)}to{transform:translateX(30px)}}
@media (prefers-reduced-motion:reduce){.sa{animation:none!important}}`;

module.exports = {waterfall, W, H, n1, PT, poly, rect, circ, ell, seg, seed, rnd, R, ridge, below, yAt, smooth, cloud, canopy, P, Sk, lin, rad, AN, sparkle, svg, SCENE_CSS};
