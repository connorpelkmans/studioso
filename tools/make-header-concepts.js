// node tools/make-header-concepts.js [outDir]: three App Store header concepts (3840x1646, Apple's header art safe area kept), logo over Hoot, Mochi (jumping) and Packy.
// Renders three App Store header concepts (3840x1646) with the Studyboard logo above Hoot, Mochi (jumping, cheering) and Packy.
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), D = ROOT + '/marketing/merch/_build/';
const OUT = process.argv[2] || path.join(ROOT, 'build-resources/ios-listing/art/concepts');
const CSS = fs.readFileSync(D + 'comp.css', 'utf8');
const b64 = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const LOGO_W = b64(ROOT + '/build-resources/brand/studyboard-logo-white.png'), LOGO_N = b64(ROOT + '/build-resources/brand/studyboard-logo-navy.png');
// SIZE=search (3840 x 2560) or SIZE=universal (5244 x 2950): the same art at Apple's other featuring sizes, the logo and trio
// centred in that size's art safe area (from Apple's Creative Assets template), saved as NAME-SIZE.png
// header: sized for both stores' crops. The iPhone shows the full height and the middle ~2530 px; the iPad shows the full width
// but only about y 160-1310, under its Today/Games/Apps bar (to y ~380), so the logo and trio sit in y ~390-1290
const SIZES = {header: {w: 3840, h: 1646, safe: [1097, 493, 1646, 661], sc: 1.37},
  search: {w: 3840, h: 2560, safe: [836, 765, 2168, 1030], sc: 1.6}, universal: {w: 5244, h: 2950, safe: [1921, 660, 1402, 962], sc: 1.25}};
const SIZE = process.env.SIZE || 'header', SZ = SIZES[SIZE];
const W = SZ.w, H = SZ.h, SAFE = SZ.safe, CX = W / 2;
const INK = '#2B2233';

// ---------- characters ----------
function raw(id) { return fs.readFileSync(D + 'comp/' + id + '.svg', 'utf8'); }
const {cheer} = require("./companion-cheer");
// Mochi does the big cheer, Hoot and Packy wave. Mochi throws both arms up (hooray), tilted a little, by default:
// MOCHI=reach for one arm up, MOCHI=pump for a fist pump; add "pom" for pom-poms, "squeeze" for > < eyes
const M = process.env.MOCHI || "";
const MARM = M.includes("reach") ? {limbs: "upR", arm: "hooray"} : M.includes("pump") ? {limbs: "upR", arm: "pump"} : {limbs: "hooray"};
const MROT = M.includes("pump") ? -6 : 6;
const POSE = [{limbs: "waveL", mouth: "smile"}, {...MARM, flare: true, eyes: M.includes("squeeze") ? "squeeze" : "happy", pom: M.includes("pom") ? "#FFE45C" : ""}, {limbs: "waveR", mouth: "smile"}];
const hoot = () => cheer("plain-owl", POSE[0]), mochi = () => cheer("plain-mochi", POSE[1]), packy = () => cheer("plain-packy", POSE[2]);
// a character in a box of size s, feet (y=111 of the 120 viewBox) at (cx, feet), optional tilt/stretch
function place(svg, s, cx, feet, o = {}) {
  const top = feet - s * 111 / 120;
  return `<div style="position:absolute;left:${cx - s / 2}px;top:${top}px;width:${s}px;height:${s}px;transform-origin:50% 92%;transform:rotate(${o.rot || 0}deg) scale(${o.sx || 1},${o.sy || 1});${o.filter ? 'filter:' + o.filter : ''}">${svg}</div>`;
}
const shadow = (cx, y, w, a = .28, col = '0,0,0') => `<div style="position:absolute;left:${cx - w / 2}px;top:${y - w * 0.09}px;width:${w}px;height:${w * 0.18}px;border-radius:50%;background:radial-gradient(closest-side,rgba(${col},${a}),rgba(${col},0))"></div>`;

// ---------- deco ----------
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const rr = (a, b) => a + rnd() * (b - a);
const pick = a => a[Math.floor(rnd() * a.length)];
const star4 = (x, y, r, fill, rot = 0, op = 1) => `<path transform="translate(${x} ${y}) rotate(${rot})" opacity="${op}" fill="${fill}" d="M0 ${-r}C${r * .14} ${-r * .14} ${r * .14} ${-r * .14} ${r} 0C${r * .14} ${r * .14} ${r * .14} ${r * .14} 0 ${r}C${-r * .14} ${r * .14} ${-r * .14} ${r * .14} ${-r} 0C${-r * .14} ${-r * .14} ${-r * .14} ${-r * .14} 0 ${-r}Z"/>`;
const star5 = (x, y, r, fill, rot = 0, stroke = '', sw = 0) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .48 : r; p += (i ? 'L' : 'M') + (Math.cos(a) * q).toFixed(1) + ' ' + (Math.sin(a) * q).toFixed(1); }
  return `<path transform="translate(${x} ${y}) rotate(${rot})" d="${p}Z" fill="${fill}" ${stroke ? `stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"` : ''}/>`; };
// confetti burst from (ox, oy): pieces fly outwards, denser near the middle, kept off the logo box
function confetti(n, ox, oy, cols, avoid, o = {}) {
  let g = '';
  for (let i = 0; i < n; i++) {
    const a = rr(0, Math.PI * 2), d = Math.pow(rnd(), o.pow || 0.75) * (o.reach || 2000);
    const x = ox + Math.cos(a) * d * 1.25, y = oy + Math.sin(a) * d * 0.62 - (o.lift || 0);
    if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
    if (avoid.some(([ax, ay, aw, ah]) => x > ax && x < ax + aw && y > ay && y < ay + ah)) continue;
    if (d < (o.inner || 260)) continue;
    const c = pick(cols), sz = rr(14, 30) * (o.scale || 1), r = rr(0, 360), k = rnd();
    if (k < .42) g += `<rect x="${-sz / 2}" y="${-sz * .28}" width="${sz}" height="${sz * .56}" rx="${sz * .12}" fill="${c}" transform="translate(${x} ${y}) rotate(${r})"/>`;
    else if (k < .62) g += `<circle cx="${x}" cy="${y}" r="${sz * .34}" fill="${c}"/>`;
    else if (k < .82) g += `<path d="M${-sz * .7} 0q${sz * .35} ${-sz * .5} ${sz * .7} 0t${sz * .7} 0" fill="none" stroke="${c}" stroke-width="${sz * .26}" stroke-linecap="round" transform="translate(${x} ${y}) rotate(${r})"/>`;
    else g += star5(x, y, sz * .55, c, r);
  }
  return g;
}
const motion = (cx, y, col, w = 5) => [-1, 0, 1].map(i => `<path d="M${cx + i * 56} ${y + 34 - Math.abs(i) * 10}l0 ${34 - Math.abs(i) * 8}" stroke="${col}" stroke-width="${w * 2}" stroke-linecap="round" opacity=".75"/>`).join('');
const cheerMarks = (col, w) => burstLines(CX - 0, 850, 250, 320, 3, col, w, 180, 46) + burstLines(CX, 850, 250, 320, 3, col, w, 0, 46);
const burstLines = (cx, cy, r1, r2, n, col, w, a0 = -90, spread = 360) => { let g = ''; for (let i = 0; i < n; i++) { const a = (a0 - spread / 2 + spread * (i + .5) / n) * Math.PI / 180;
  g += `<path d="M${cx + Math.cos(a) * r1} ${cy + Math.sin(a) * r1}L${cx + Math.cos(a) * r2} ${cy + Math.sin(a) * r2}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`; } return g; };

// ---------- layout (shared) ----------
// SC: size of the logo + trio, scaled about the middle of the group, which sits at OY. The iPhone App Store page shows the
// art's full height and about 2530 px of its width, so 1.6 fills it (past Apple's smaller safe area)
const SC = +(process.env.SC || SZ.sc), OY = +(process.env.OY || (SIZE === 'header' ? 790 : Math.round(SAFE[1] + SAFE[3] / 2 - 63 * SC / 1.6))), sy = y => Math.round(OY + (y - 830) * SC);
// logo and trio nudged down (trio more), sides drawn in
const NUDGE = SC / 1.24, LDY = Math.round(36 * NUDGE), CDY = Math.round(64 * NUDGE), SPREAD = 420;
const LOGO = {w: Math.round(820 * SC), top: sy(512) + LDY}; LOGO.h = Math.round(LOGO.w * 240 / 1074); LOGO.left = CX - LOGO.w / 2;
const logoImg = (src, shadowCss) => `<img src="${src}" style="position:absolute;left:${LOGO.left}px;top:${LOGO.top}px;width:${LOGO.w}px;height:${LOGO.h}px;${shadowCss || ''}">`;
const AVOID = [[LOGO.left - 60, LOGO.top - 50, LOGO.w + 120, LOGO.h + 100]];
const G = sy(1132) + CDY; // ground (feet) for Hoot and Packy
const HX = CX - Math.round(SPREAD * SC), PX = CX + Math.round(SPREAD * SC), SIDE = Math.round(390 * SC), MS = Math.round(420 * SC), LIFT = Math.round(84 * SC);
const trio = (o = {}) => {
  const g = o.ground || G, mg = (o.mground || g) - LIFT;
  return `${shadow(HX, g + 4, SIDE * .62, o.sh || .28, o.shc)}${shadow(PX, g + 4, SIDE * .62, o.sh || .28, o.shc)}${shadow(CX, (o.mground || g) + 4, MS * .4, (o.sh || .28) * .75, o.shc)}
  ${place(hoot(), SIDE, HX, g, {rot: 5, filter: o.cf})}
  ${place(packy(), SIDE, PX, g, {rot: -5, filter: o.cf})}
  ${place(mochi(), MS, CX, mg, {sx: .96, sy: 1.05, rot: MROT, filter: o.cf})}`;
};

function page(bg, body) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Lexend;font-weight:800;src:url(data:font/woff2;base64,${fs.readFileSync(ROOT + '/website/assets/fonts/lexend-latin-800-normal.woff2').toString('base64')})}
${CSS}
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden}
.cp-svg{width:100%;height:100%;overflow:visible;display:block}
#art{position:absolute;inset:0;overflow:hidden;${bg}}
svg.deco{position:absolute;inset:0;width:${W}px;height:${H}px;overflow:visible}
</style></head><body><div id="art">${body}</div></body></html>`;
}
const svgLayer = inner => `<svg class="deco" viewBox="0 0 ${W} ${H}">${inner}</svg>`;

// ---------- Concept A: Confetti night ----------
function conceptA() {
  seed = 11;
  const cols = ['#FFE45C', '#FFE45C', '#3988FE', '#6FD3A8', '#FF8FA8', '#B59BFF', '#FFFFFF', '#FF9F5A'];
  const bg = `background:radial-gradient(1900px 1100px at ${CX}px 820px,#3470C4 0%,#1E4C92 38%,#12336A 68%,#0A1F44 100%)`;
  const grid = `<div style="position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.05) 3px,transparent 3px),linear-gradient(90deg,rgba(255,255,255,.05) 3px,transparent 3px);background-size:96px 96px;background-position:${CX % 96}px 0;-webkit-mask:radial-gradient(1600px 900px at ${CX}px 820px,#000 30%,transparent 100%)"></div>`;
  const glow = `<div style="position:absolute;left:${CX - 700}px;top:${640}px;width:1400px;height:640px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,228,92,.42),rgba(255,228,92,.12) 55%,rgba(255,228,92,0))"></div>`;
  const deco = svgLayer(`
    ${cheerMarks('rgba(255,228,92,.95)', 14)}
    ${star4(CX - 300, 720, 34, '#FFE45C')}${star4(CX + 310, 700, 26, '#fff')}${star4(CX + 250, 1010, 22, '#FFE45C')}${star4(CX - 270, 990, 18, '#fff')}
    ${star4(HX - 230, 820, 26, '#fff', 0, .9)}${star4(PX + 240, 830, 30, '#FFE45C')}${star4(HX + 60, 700, 16, '#FFE45C')}${star4(PX - 40, 690, 18, '#fff')}
    ${motion(CX, 1060, 'rgba(255,255,255,.55)', 5)}`);
  return page(bg, `${grid}${glow}${deco}${trio({sh: .4})}${logoImg(LOGO_W, `filter:drop-shadow(0 10px 28px rgba(0,0,0,.35))`)}`);
}

// ---------- Concept B: Sunny notebook ----------
function conceptB() {
  seed = 29;
  const bg = `background:#F2F5FA`;
  const grid = `<div style="position:absolute;inset:0;background-image:linear-gradient(rgba(31,111,235,.08) 3px,transparent 3px),linear-gradient(90deg,rgba(31,111,235,.08) 3px,transparent 3px);background-size:96px 96px;background-position:${CX % 96}px 0"></div>`;
  // highlighter-yellow sunburst behind Mochi
  const n = 28; let rays = '';
  for (let i = 0; i < n; i++) { const a1 = (i / n) * Math.PI * 2, a2 = ((i + .5) / n) * Math.PI * 2, R = 2400;
    rays += `<path d="M${CX} 900L${CX + Math.cos(a1) * R} ${900 + Math.sin(a1) * R}L${CX + Math.cos(a2) * R} ${900 + Math.sin(a2) * R}Z" fill="#FFE45C"/>`; }
  const sun = `<svg class="deco" viewBox="0 0 ${W} ${H}"><defs><radialGradient id="fade" cx="${CX}" cy="900" r="1500" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="m"><rect width="${W}" height="${H}" fill="url(#fade)"/></mask></defs>
    <g mask="url(#m)">${rays}</g><circle cx="${CX}" cy="935" r="250" fill="#FFE45C"/><circle cx="${CX}" cy="935" r="250" fill="none" stroke="#FFD52E" stroke-width="10" stroke-dasharray="2 34" stroke-linecap="round"/></svg>`;
  // notebook doodles in pen
  const pen = '#1F6FEB', nv = '#0E2A56', sw = 9;
  const check = (x, y, s, c) => `<path d="M${x} ${y}l${s * .38} ${s * .38}l${s * .8} ${-s * .9}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const heart = (x, y, s, c, r = 0) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s / 40})" d="M0 14C-18 2-22-12-12-18C-6-21 -1-17 0-12C1-17 6-21 12-18C22-12 18 2 0 14Z" fill="${c}" stroke="${nv}" stroke-width="${sw * 40 / s * .5}" stroke-linejoin="round"/>`;
  const swirl = (x, y, s, c, r = 0) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s / 100})" d="M0 0C30 -40 90 -30 80 10C70 45 20 30 40 0C60 -30 120 -20 150 10" fill="none" stroke="${c}" stroke-width="${sw * 100 / s}" stroke-linecap="round"/><path transform="translate(${x} ${y}) rotate(${r}) scale(${s / 100})" d="M128 -4L152 11L132 30" fill="none" stroke="${c}" stroke-width="${sw * 100 / s}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const sticky = (x, y, w, c, r, lines) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="6" y="14" width="${w}" height="${w}" rx="10" fill="rgba(14,42,86,.12)"/><rect width="${w}" height="${w}" rx="10" fill="${c}"/><rect x="${w / 2 - 70}" y="-22" width="140" height="44" rx="6" fill="rgba(255,255,255,.65)"/>${lines.map((l, i) => `<path d="M40 ${80 + i * 62}h${l}" stroke="rgba(14,42,86,.35)" stroke-width="12" stroke-linecap="round"/>`).join('')}${check(42, 200, 60, '#1E9E74').replace(`stroke-width="${sw}"`, 'stroke-width="14"')}</g>`;
  const deco = svgLayer(`
    ${cheerMarks(nv, 12)}
    ${star5(CX - 640, 640, 40, '#FFE45C', -12, nv, 8)}${star5(CX + 660, 630, 34, '#FFE45C', 14, nv, 8)}
    ${heart(HX - 250, 800, 64, '#FF8FA8', -16)}${heart(PX + 260, 790, 58, '#FF8FA8', 14)}
    ${check(HX - 320, 600, 70, pen)}${swirl(PX + 190, 560, 150, pen, -6)}
    ${star4(CX - 250, 1010, 22, pen)}${star4(CX + 260, 1000, 26, pen)}
    ${sticky(380, 560, 300, '#FFE45C', -8, [190, 150])}${sticky(3150, 520, 290, '#BFE6FF', 7, [180, 200])}
    ${sticky(120, 1060, 250, '#FFC9D6', 6, [140])}${sticky(3480, 1100, 250, '#C9F0D8', -7, [150])}
    ${motion(CX, 1060, nv, 5)}`);
  return page(bg, `${grid}${sun}${`<div style="position:absolute;left:${LOGO.left - 160}px;top:${LOGO.top - 90}px;width:${LOGO.w + 320}px;height:${LOGO.h + 180}px;border-radius:50%;background:radial-gradient(closest-side,rgba(242,245,250,.97) 55%,rgba(242,245,250,0))"></div>`}${deco}${trio({sh: .22, shc: '14,42,86'})}${logoImg(LOGO_N)}`);
}

// ---------- Concept C: Pep rally ----------
function conceptC() {
  seed = 47;
  const bg = `background:radial-gradient(1500px 900px at ${CX}px 900px,#4F8DFF 0%,rgba(79,141,255,0) 70%),linear-gradient(120deg,#1F6FEB 0%,#3D55D8 45%,#6A3FCB 100%)`;
  const bokeh = Array.from({length: 26}, () => { const r = rr(40, 160), x = rr(0, W), y = rr(0, H); return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${rr(.04, .1).toFixed(2)}"/>`; }).join('');
  // bunting: two sagging strings of pennants into the top corners, behind the logo
  const pens = ['#FFE45C', '#FF8FA8', '#6FD3A8', '#FFFFFF', '#FF9F5A', '#8FC1FF'];
  function bunting(x1, y1, x2, y2, sag, n) { let g = `<path d="M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + sag * 2} ${x2} ${y2}" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="7"/>`;
    for (let i = 1; i < n; i++) { const t = i / n, x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * (x1 + x2) / 2 + t * t * x2, y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * ((y1 + y2) / 2 + sag * 2) + t * t * y2;
      const dx = 2 * (1 - t) * ((x1 + x2) / 2 - x1) + 2 * t * (x2 - (x1 + x2) / 2), dy = 2 * (1 - t) * ((y1 + y2) / 2 + sag * 2 - y1) + 2 * t * (y2 - ((y1 + y2) / 2 + sag * 2)), a = Math.atan2(dy, dx) * 180 / Math.PI;
      g += `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-46 0L46 0L0 108Z" fill="${pens[i % pens.length]}" stroke="rgba(14,42,86,.25)" stroke-width="4" stroke-linejoin="round"/></g>`; } return g; }
  // books for Hoot and Packy to stand on
  function book(cx, y, w, h, col, dark, tilt = 0) { return `<g transform="translate(${cx} ${y + h / 2}) rotate(${tilt})">
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="14" fill="${col}" stroke="${INK}" stroke-width="9"/>
    <rect x="${-w / 2 + 26}" y="${-h / 2 + 12}" width="${w - 40}" height="${h - 24}" rx="6" fill="#FFF8EA" stroke="${INK}" stroke-width="5"/>
    <path d="M${-w / 2 + 40} ${-h / 2 + 24}h${w - 70}M${-w / 2 + 40} ${h / 2 - 24}h${w - 70}" stroke="#E6DCC8" stroke-width="5"/>
    <rect x="${-w / 2}" y="${-h / 2}" width="40" height="${h}" rx="14" fill="${dark}" stroke="${INK}" stroke-width="9"/></g>`; }
  const BT = 1090; // top of the book stacks
  const stack = (cx, a, b) => book(cx + 6, BT + 46, 330, 50, b[0], b[1], 1.5) + book(cx, BT, 300, 48, a[0], a[1], -1.5);
  // floating stickers: the app's ideas, round badges
  const badge = (x, y, r, fill, inner, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})"><circle r="${r}" cx="6" cy="12" fill="rgba(14,20,60,.25)"/><circle r="${r}" fill="#fff" stroke="${INK}" stroke-width="8"/><circle r="${r - 16}" fill="${fill}"/>${inner}</g>`;
  const tick = r => `<path d="M${-r * .42} 0l${r * .3} ${r * .3}l${r * .55} ${-r * .6}" fill="none" stroke="#fff" stroke-width="${r * .2}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const aplus = r => `<text x="0" y="${r * .3}" text-anchor="middle" font-family="Lexend" font-weight="800" font-size="${r * .9}" fill="#fff">A+</text>`;
  const tomato = r => `<circle r="${r * .5}" cy="${r * .08}" fill="#fff" opacity=".0"/><circle r="${r * .48}" cy="${r * .1}" fill="#E4513B" stroke="#fff" stroke-width="${r * .08}"/><path d="M0 ${-r * .36}l${-r * .22} ${-r * .14}M0 ${-r * .36}l${r * .22} ${-r * .14}M0 ${-r * .36}l0 ${-r * .2}" stroke="#7BE0A6" stroke-width="${r * .12}" stroke-linecap="round"/>`;
  const flame = r => `<path transform="scale(${r / 60})" d="M0 -38C14 -20 30 -10 26 12C23 30 10 38 0 38C-10 38 -23 30 -26 12C-28 -2 -18 -12 -12 -20C-10 -8 -4 -4 0 -6C6 -14 4 -26 0 -38Z" fill="#fff"/>`;
  const cal = r => `<g><rect x="${-r * .46}" y="${-r * .4}" width="${r * .92}" height="${r * .82}" rx="${r * .12}" fill="#fff"/><rect x="${-r * .46}" y="${-r * .4}" width="${r * .92}" height="${r * .24}" rx="${r * .1}" fill="#0E2A56"/><text x="0" y="${r * .32}" text-anchor="middle" font-family="Lexend" font-weight="800" font-size="${r * .46}" fill="#0E2A56">14</text></g>`;
  const deco = svgLayer(`${bokeh}
    ${bunting(-40, 120, LOGO.left - 140, 360, 70, 9)}${bunting(W + 40, 120, LOGO.left + LOGO.w + 140, 360, 70, 9)}
    ${cheerMarks('rgba(255,228,92,.95)', 14)}
    ${badge(720, 760, 110, '#1E9E74', tick(110), -8)}${badge(1010, 1190, 82, '#E4513B', aplus(82), 10)}
    ${badge(3130, 760, 106, '#B86A00', flame(106), 8)}${badge(2850, 1200, 84, '#7A4FD6', cal(84), -10)}
    ${badge(300, 1260, 76, '#FFB800', tomato(76), 6)}${badge(3560, 1290, 74, '#1F6FEB', tick(74), -6)}
    ${star4(CX - 300, 720, 34, '#FFE45C')}${star4(CX + 310, 700, 28, '#fff')}${star4(CX + 250, 1010, 22, '#FFE45C')}${star4(CX - 260, 1000, 20, '#fff')}
    ${stack(HX, ['#E4513B', '#B23A28'], ['#1E9E74', '#157A59'])}${stack(PX, ['#7A4FD6', '#5A35A8'], ['#FFB800', '#C98E00'])}
    ${motion(CX, 1050, 'rgba(255,255,255,.6)', 5)}`);
  return page(bg, `${deco}${trio({ground: BT + 4, mground: G - 10, sh: .3, shc: '14,20,60'})}${logoImg(LOGO_W, 'filter:drop-shadow(0 10px 0 rgba(14,20,60,.28))')}`);
}


// ================= Grid concepts: the blue gridlines, five ways =================
const GS = 96, gx0 = CX % GS; // grid step, lined up on the centre
function gridLines(step, col, w, x0 = gx0, y0 = 0) { let d = '';
  for (let x = x0; x <= W; x += step) d += `M${x} 0V${H}`; for (let y = y0; y <= H; y += step) d += `M0 ${y}H${W}`;
  return `<path d="${d}" stroke="${col}" stroke-width="${w}" fill="none"/>`; }
const centreFade = (id, r1, r2, cy = 880) => `<radialGradient id="${id}" cx="${CX}" cy="${cy}" r="${r2}" gradientUnits="userSpaceOnUse"><stop offset="${r1 / r2}" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient>`;

// G1 Blueprint: drafting lines, a compass circle round Mochi and a measured jump
function grid1() {
  const wl = 'rgba(255,255,255,.55)', thin = 'rgba(255,255,255,.35)';
  const bg = `background:radial-gradient(1800px 1000px at ${CX}px 860px,#2168C9 0%,#1655AE 45%,#0F3F86 100%)`;
  const arrow = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1), h = 18, s = .45;
    const head = (x, y, b) => `M${x + Math.cos(b + s) * h} ${y + Math.sin(b + s) * h}L${x} ${y}L${x + Math.cos(b - s) * h} ${y + Math.sin(b - s) * h}`;
    return `<path d="M${x1} ${y1}L${x2} ${y2}${head(x1, y1, a)}${head(x2, y2, a + Math.PI)}" stroke="${wl}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`; };
  const ruler = (y, dir) => { let d = ''; for (let x = gx0 % 24; x < W; x += 24) { const k = Math.round((x - gx0) / 24); const l = k % 4 === 0 ? 34 : 16; d += `M${x} ${y}v${dir * l}`; } return `<path d="${d}" stroke="${thin}" stroke-width="3"/>`; };
  const setSquare = `<g transform="translate(250 520) rotate(-8)" fill="rgba(255,255,255,.06)" stroke="${wl}" stroke-width="5" stroke-linejoin="round"><path d="M0 0L0 520L520 520Z"/><path d="M70 190L70 450L330 450Z"/></g>`;
  let prot = `<g transform="translate(3330 1260)" stroke="${wl}" stroke-width="5" fill="rgba(255,255,255,.06)"><path d="M-330 0A330 330 0 0 1 330 0Z"/><path d="M-200 0A200 200 0 0 1 200 0" fill="none" stroke="${thin}"/>`;
  for (let a = 0; a <= 180; a += 10) { const r = a % 30 ? 300 : 280, t = a * Math.PI / 180; prot += `<path d="M${-Math.cos(t) * 330} ${-Math.sin(t) * 330}L${-Math.cos(t) * r} ${-Math.sin(t) * r}" stroke="${thin}" stroke-width="3"/>`; }
  prot += `</g>`;
  const mc = [CX, 880];
  const deco = svgLayer(`${gridLines(GS / 2, 'rgba(255,255,255,.06)', 2, gx0 % (GS / 2))}${gridLines(GS * 2, 'rgba(255,255,255,.16)', 3, gx0 % (GS * 2), 0)}
    ${ruler(0, 1)}${ruler(H, -1)}
    <circle cx="${mc[0]}" cy="${mc[1]}" r="300" fill="none" stroke="${wl}" stroke-width="4" stroke-dasharray="18 14"/>
    <circle cx="${mc[0]}" cy="${mc[1]}" r="9" fill="none" stroke="${wl}" stroke-width="4"/>
    <path d="M${CX - 640} ${mc[1]}H${CX - 330}M${CX + 330} ${mc[1]}H${CX + 640}" stroke="${thin}" stroke-width="3" stroke-dasharray="26 12 6 12"/>
    <path d="M${CX - 460} 300V420M${CX + 460} 300V420M${CX - 460} 360H${CX + 460}" stroke="${thin}" stroke-width="3"/>
    ${arrow(CX - 455, 360, CX + 455, 360)}
    <path d="M${CX + 236} ${G}H${CX + 300}M${CX + 236} ${G - LIFT}H${CX + 300}" stroke="${thin}" stroke-width="3"/>${arrow(CX + 270, G - LIFT + 4, CX + 270, G - 4)}
    <path d="M${HX - 260} ${G + 6}H${PX + 260}" stroke="${wl}" stroke-width="4"/>
    ${setSquare}${prot}
    <g transform="translate(3420 120)" stroke="${wl}" stroke-width="4" fill="none"><rect width="320" height="170" rx="6"/><path d="M0 70H320M160 70V170M24 34h170M24 120h110M184 120h110M184 148h70" stroke="${thin}"/></g>
    ${star4(CX - 340, 700, 26, '#FFE45C')}${star4(CX + 345, 720, 20, '#fff')}${star4(HX - 230, 860, 18, '#fff', 0, .8)}${star4(PX + 240, 850, 22, '#FFE45C')}`);
  return page(bg, `${deco}${trio({sh: .35, shc: '8,30,70'})}${logoImg(LOGO_W, 'filter:drop-shadow(0 8px 0 rgba(8,30,70,.35))')}`);
}

// G2 Retro horizon: a glowing grid floor running to the horizon, a striped sunset behind Mochi
function grid2() {
  const HZ = 1010, VP = [CX, HZ - 260];
  const bg = `background:linear-gradient(180deg,#0A1E4A 0%,#123A86 55%,#2C6BD6 ${HZ / H * 100}%,#0B2257 ${HZ / H * 100}%,#081A44 100%)`;
  let floor = '';
  for (let i = -26; i <= 26; i++) { const xb = CX + i * 240; const t = (HZ - VP[1]) / (H + 200 - VP[1]); const xt = VP[0] + (xb - VP[0]) * t; floor += `M${xt} ${HZ}L${xb} ${H + 200}`; }
  for (let k = 0; k < 16; k++) { const y = HZ + Math.pow(k / 15, 2.1) * (H - HZ + 80); floor += `M0 ${y}H${W}`; }
  let stripes = ''; for (let i = 0; i < 6; i++) { const y = HZ - 30 - i * 34, h = 14 - i * 2; stripes += `<rect x="${CX - 420}" y="${y}" width="840" height="${h}" fill="#000"/>`; }
  let stars = ''; for (let i = 0; i < 70; i++) { const x = rr(0, W), y = rr(20, HZ - 60); if (x > LOGO.left - 80 && x < LOGO.left + LOGO.w + 80 && y > LOGO.top - 60 && y < LOGO.top + LOGO.h + 60) continue; stars += `<circle cx="${x}" cy="${y}" r="${rr(2, 5)}" fill="#fff" opacity="${rr(.3, .9).toFixed(2)}"/>`; }
  const deco = svgLayer(`<defs><linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE45C"/><stop offset="1" stop-color="#FF8FA8"/></linearGradient>
      <mask id="sunm"><rect width="${W}" height="${H}" fill="#fff"/>${stripes}<rect x="0" y="${HZ}" width="${W}" height="${H}" fill="#000"/></mask>
      <linearGradient id="fl" x1="0" y1="${HZ}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7DB6FF" stop-opacity=".15"/><stop offset=".25" stop-color="#7DB6FF" stop-opacity=".8"/><stop offset="1" stop-color="#9CC8FF"/></linearGradient>
      <filter id="glow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    ${stars}${star4(500, 300, 26, '#fff')}${star4(3300, 240, 30, '#FFE45C')}${star4(1050, 520, 18, '#fff')}${star4(2830, 560, 20, '#fff')}
    <circle cx="${CX}" cy="${HZ}" r="330" fill="url(#sun)" mask="url(#sunm)"/>
    <rect x="0" y="${HZ - 3}" width="${W}" height="6" fill="#BFE0FF" filter="url(#glow)"/>
    <path d="${floor}" stroke="url(#fl)" stroke-width="4" fill="none" filter="url(#glow)"/>`);
  return page(bg, `${deco}${trio({sh: .5, shc: '3,10,35'})}${logoImg(LOGO_W, 'filter:drop-shadow(0 0 30px rgba(125,182,255,.55))')}`);
}

// G3 Ripple: Mochi's jump bends the grid, like a stone dropped in water
function grid3() {
  const C = [CX, 930], R = 600, A = 160;
  const warp = (x, y) => { const dx = x - C[0], dy = (y - C[1]) * 1.25, d = Math.hypot(dx, dy) || 1; const k = A * Math.exp(-Math.pow(d / R, 2)) * Math.min(1, d / 160);
    return [x + dx / d * k, y + dy / 1.25 / d * k]; };
  let d = ''; const step = GS;
  for (let x = gx0 - step * 2; x <= W + step; x += step) { d += 'M'; for (let y = -40; y <= H + 40; y += 16) { const [a, b] = warp(x, y); d += `${a.toFixed(1)} ${b.toFixed(1)}L`; } d = d.slice(0, -1); }
  for (let y = (930 % step) - step; y <= H + step; y += step) { d += 'M'; for (let x = -40; x <= W + 40; x += 16) { const [a, b] = warp(x, y); d += `${a.toFixed(1)} ${b.toFixed(1)}L`; } d = d.slice(0, -1); }
  const rings = [300, 420, 560, 720].map((r, i) => `<ellipse cx="${C[0]}" cy="${C[1] + 120}" rx="${r}" ry="${r * .28}" fill="none" stroke="#8FC1FF" stroke-width="${6 - i}" opacity="${.5 - i * .1}"/>`).join('');
  const bg = `background:radial-gradient(1500px 900px at ${CX}px 900px,#2E6FD0 0%,#1B4B9A 45%,#0E2A56 100%)`;
  const deco = svgLayer(`<defs><radialGradient id="gl" cx="${C[0]}" cy="${C[1]}" r="1700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#BFE0FF" stop-opacity=".7"/><stop offset=".4" stop-color="#8FC1FF" stop-opacity=".38"/><stop offset="1" stop-color="#8FC1FF" stop-opacity=".14"/></radialGradient></defs>
    <path d="${d}" stroke="url(#gl)" stroke-width="3" fill="none"/>${rings}
    ${star4(CX - 330, 700, 26, '#FFE45C')}${star4(CX + 340, 720, 20, '#fff')}${star4(CX + 300, 1000, 16, '#FFE45C')}${star4(CX - 300, 990, 14, '#fff')}`);
  return page(bg, `${deco}${trio({sh: .4, shc: '5,20,50'})}${logoImg(LOGO_W, 'filter:drop-shadow(0 10px 24px rgba(0,0,0,.35))')}`);
}

// G4 Study heatmap: grid squares lit in shades of blue, busiest at the edges, a few done with a tick
function grid4() {
  seed = 5;
  const bg = `background:#0E2A56`; const S = GS, gap = 10, cols = ['#143566', '#183F7C', '#1F55A6', '#2B6CCB', '#4A8BEA'];
  let cells = '';
  for (let x = gx0 - S; x < W; x += S) for (let y = 0; y < H; y += S) {
    const cx = x + S / 2, cy = y + S / 2, d = Math.hypot((cx - CX) / 1.7, (cy - 860) / 0.9);
    const heat = Math.min(1, Math.max(0, (d - 520) / 1100)) * .9 + rr(-.3, .2);
    if (heat < .05) continue; const lv = Math.min(4, Math.floor(heat * 5));
    const today = rnd() < .012 && d > 700, tick = !today && lv >= 3 && rnd() < .07;
    cells += `<rect x="${x + gap / 2}" y="${y + gap / 2}" width="${S - gap}" height="${S - gap}" rx="14" fill="${today ? '#FFE45C' : cols[lv]}"/>`;
    if (tick) cells += `<path d="M${cx - 18} ${cy}l12 12l24 -26" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (today) cells += `<rect x="${x + gap / 2 - 6}" y="${y + gap / 2 - 6}" width="${S - gap + 12}" height="${S - gap + 12}" rx="18" fill="none" stroke="#FFE45C" stroke-width="4" opacity=".6"/>`;
  }
  const deco = svgLayer(`${gridLines(S, 'rgba(143,193,255,.10)', 2)}${cells}
    ${star4(CX - 330, 700, 26, '#FFE45C')}${star4(CX + 340, 720, 20, '#fff')}`);
  const glow = `<div style="position:absolute;left:${CX - 760}px;top:520px;width:1520px;height:760px;border-radius:50%;background:radial-gradient(closest-side,rgba(57,136,254,.35),rgba(57,136,254,0))"></div>`;
  return page(bg, `${deco}${glow}${trio({sh: .45, shc: '3,10,35'})}${logoImg(LOGO_W, 'filter:drop-shadow(0 10px 24px rgba(0,0,0,.4))')}`);
}

// G5 On the up: bright blue graph paper with a chart line climbing to a star
function grid5() {
  const bg = `background:linear-gradient(180deg,#2A7BF0 0%,#1F6FEB 50%,#1A5FCF 100%)`;
  const pts = [[-40, 1420], [380, 1300], [700, 1360], [1000, 1150], [1240, 1210], [HX, 1060], [CX, 1010], [PX, 930], [2780, 760], [3060, 820], [3330, 500], [3560, 420], [3900, 150]];
  const line = ps => `M${ps.map(p => p.join(' ')).join('L')}`;
  const area = ps => `${line(ps)}L${ps[ps.length - 1][0]} ${H}L${ps[0][0]} ${H}Z`;
  const dots = pts.slice(1, -1).filter(([x]) => Math.abs(x - CX) > 600).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="#fff" stroke="#0E2A56" stroke-width="7"/>`).join('');
  const deco = svgLayer(`<defs><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE45C" stop-opacity=".35"/><stop offset="1" stop-color="#FFE45C" stop-opacity="0"/></linearGradient></defs>
    ${gridLines(GS / 2, 'rgba(255,255,255,.09)', 2, gx0 % (GS / 2))}${gridLines(GS * 2, 'rgba(255,255,255,.2)', 3, gx0 % (GS * 2))}
    <path d="${area(pts)}" fill="url(#ar)"/>
    <path d="${line(pts)}" stroke="#FFE45C" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${dots}${star5(3560, 420, 70, '#FFE45C', 8, '#0E2A56', 10)}
    ${star4(CX - 330, 700, 26, '#FFE45C')}${star4(CX + 340, 720, 20, '#fff')}${star4(3420, 300, 22, '#fff')}${star4(3700, 520, 16, '#fff')}`);
  return page(bg, `${deco}${trio({sh: .3, shc: '8,30,90'})}${logoImg(LOGO_W, 'filter:drop-shadow(0 8px 0 rgba(14,42,86,.35))')}`);
}

// ================= More backgrounds =================
const blueGrid = (a = .07, b = .14) => `${gridLines(GS / 2, `rgba(255,255,255,${a})`, 2, gx0 % (GS / 2))}${gridLines(GS * 2, `rgba(255,255,255,${b})`, 3, gx0 % (GS * 2))}`;
const sparkles = () => { const k = d => Math.round(d * SC); return `${star4(CX - k(330), sy(700) + LDY + Math.round(44 * NUDGE), k(26), '#FFE45C')}${star4(CX + k(340), sy(720) + LDY, k(20), '#fff')}${star4(CX + k(260), sy(1010) + CDY, k(15), '#FFE45C')}${star4(CX - k(270), sy(1000) + CDY, k(13), '#fff')}`; };

// B6 Paper planes: white planes loop across the grid trailing dashed lines
function bg6() {
  const plane = (x, y, s, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0L-120 -40L-86 0Z" fill="#fff" stroke="#0E2A56" stroke-width="5" stroke-linejoin="round"/><path d="M0 0L-86 0L-120 40Z" fill="#D6E6FF" stroke="#0E2A56" stroke-width="5" stroke-linejoin="round"/><path d="M0 0L-86 0L-100 16Z" fill="#B3CDF5" stroke="#0E2A56" stroke-width="4" stroke-linejoin="round"/></g>`;
  const trail = d => `<path d="${d}" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="7" stroke-dasharray="4 22" stroke-linecap="round"/>`;
  const bg = `background:radial-gradient(1700px 1000px at ${CX}px 880px,#2C78EE 0%,#1F62D3 45%,#16479E 100%)`;
  const deco = svgLayer(`${blueGrid()}
    ${trail('M-60 1350C300 1250 420 1000 300 900C180 800 60 980 230 1040C420 1110 700 900 860 760')}${plane(860, 760, 1.7, -38)}
    ${trail('M3920 1450C3600 1380 3500 1220 3600 1120C3700 1020 3820 1160 3680 1220C3500 1300 3260 1180 3120 1010')}${plane(3120, 1010, 1.6, -130)}
    ${trail('M-40 280C400 360 700 160 1000 240C1150 280 1200 340 1260 380')}${plane(1260, 380, 1.4, 32)}
    ${trail('M3900 220C3500 120 3200 330 2900 300C2800 290 2700 260 2620 230')}${plane(2620, 230, 1.35, 200)}
    ${sparkles()}`);
  return page(bg, `${deco}${trio({sh: .3, shc: '8,30,90'})}${logoImg(LOGO_W, 'filter:drop-shadow(0 8px 0 rgba(14,42,86,.3))')}`);
}

// B7 Constellations: study things drawn in the stars (a cap, a pencil, a light bulb, a book, a star)
function bg7() {
  seed = 71;
  const con = (pts, lines, ox, oy, s) => { const P = pts.map(([x, y]) => [ox + x * s, oy + y * s]);
    return `<path d="${lines.map(l => 'M' + l.map(i => P[i].join(' ')).join('L')).join('')}" stroke="rgba(190,220,255,.55)" stroke-width="4" fill="none" stroke-linejoin="round"/>` +
      P.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 7 : 10}" fill="#fff"/><circle cx="${x}" cy="${y}" r="${i % 3 ? 16 : 22}" fill="#BFE0FF" opacity=".18"/>`).join(''); };
  const cap = con([[0, 40], [100, 0], [200, 40], [100, 80], [50, 60], [50, 110], [150, 110], [150, 60], [200, 40], [205, 120]], [[0, 1, 2, 3, 0], [4, 5, 6, 7], [8, 9]], 260, 300, 2.3);
  const pencil = con([[0, 0], [40, -20], [260, 70], [240, 110], [0, 0], [300, 120], [240, 110]], [[0, 1, 2, 3, 0], [2, 5, 3]], 2900, 200, 2.2);
  const bulb = con([[60, 0], [110, 20], [120, 70], [95, 110], [95, 140], [25, 140], [25, 110], [0, 70], [10, 20]], [[0, 1, 2, 3, 4, 5, 6, 7, 8, 0], [3, 6]], 3260, 860, 2.6);
  const book = con([[0, 20], [110, 0], [220, 20], [220, 130], [110, 110], [0, 130]], [[0, 1, 2, 3, 4, 5, 0], [1, 4]], 200, 1000, 2.4);
  let st5 = []; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 4 * Math.PI / 5; st5.push([Math.cos(a) * 80, Math.sin(a) * 80]); }
  const star = con(st5, [[0, 1, 2, 3, 4, 0]], 1250, 250, 1.4);
  let dust = ''; for (let i = 0; i < 160; i++) { const x = rr(0, W), y = rr(0, H); if (x > LOGO.left - 80 && x < LOGO.left + LOGO.w + 80 && y > LOGO.top - 60 && y < LOGO.top + LOGO.h + 60) continue; dust += `<circle cx="${x}" cy="${y}" r="${rr(1.5, 4)}" fill="#fff" opacity="${rr(.25, .8).toFixed(2)}"/>`; }
  const bg = `background:radial-gradient(1600px 900px at ${CX}px 900px,#1F4C9C 0%,#12306A 50%,#081A3E 100%)`;
  const deco = svgLayer(`${gridLines(GS * 2, 'rgba(143,193,255,.06)', 2, gx0 % (GS * 2))}${dust}${cap}${pencil}${bulb}${book}${star}${sparkles()}`);
  return page(bg, `${deco}${trio({sh: .5, shc: '0,5,25'})}${logoImg(LOGO_W, 'filter:drop-shadow(0 0 28px rgba(143,193,255,.45))')}`);
}

// B8 Cloud nine: a bright sky, the trio standing on a cloud bank, soft sun rays
function bg8() {
  const cloud = (x, y, w, op = 1, fill = '#fff') => { const h = w * .42; return `<g opacity="${op}"><ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${h * .45}" fill="${fill}"/><circle cx="${x - w * .2}" cy="${y - h * .3}" r="${h * .5}" fill="${fill}"/><circle cx="${x + w * .12}" cy="${y - h * .45}" r="${h * .62}" fill="${fill}"/><circle cx="${x + w * .33}" cy="${y - h * .15}" r="${h * .38}" fill="${fill}"/></g>`; };
  let rays = ''; for (let i = 0; i < 18; i++) { const a1 = Math.PI + i / 18 * Math.PI, a2 = a1 + Math.PI / 36, R = 2600, c = [CX, 1150];
    rays += `<path d="M${c[0]} ${c[1]}L${c[0] + Math.cos(a1) * R} ${c[1] + Math.sin(a1) * R}L${c[0] + Math.cos(a2) * R} ${c[1] + Math.sin(a2) * R}Z" fill="#fff" opacity=".09"/>`; }
  let bank = ''; for (let i = 0; i < 15; i++) { const x = HX - 520 + i * 95, r = 90 + (i % 3) * 30; bank += `<circle cx="${x}" cy="${G + 70 - (i % 2) * 20}" r="${r}" fill="#fff"/>`; }
  const bankShade = bank.replace(/fill="#fff"/g, 'fill="#CFE2FF"').replace(/cy="([\d.]+)"/g, (m, y) => `cy="${+y + 22}"`);
  const bg = `background:linear-gradient(180deg,#3E8BFF 0%,#5FA2FF 55%,#9CC8FF 100%)`;
  const deco = svgLayer(`${rays}${blueGrid(.07, .12)}
    ${cloud(380, 420, 520, .9)}${cloud(3420, 360, 600, .9)}${cloud(900, 260, 300, .7)}${cloud(2960, 640, 340, .75)}${cloud(220, 1300, 640, .95)}${cloud(3620, 1260, 700, .95)}
    ${bankShade}${bank}${sparkles()}`);
  return page(bg, `${deco}${trio({sh: .18, shc: '60,110,200'})}${logoImg(LOGO_W, 'filter:drop-shadow(0 8px 0 rgba(31,95,210,.45))')}`);
}

// B9 Doodle wallpaper: school doodles in white line, tiled on navy, quiet behind the trio
function bg9() {
  seed = 93;
  const sw = 'stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"';
  const D = [
    `<path d="M-40 30L20 -30L40 -10L-20 50Z M20 -30L30 -40L50 -20L40 -10 M-40 30L-48 58L-20 50" ${sw}/>`, // pencil
    `<path d="M-46 -30Q-23 -40 0 -30Q23 -40 46 -30V34Q23 24 0 34Q-23 24 -46 34Z M0 -30V34" ${sw}/>`, // book
    `<path d="M0 -44C24 -44 36 -26 36 -10C36 6 22 14 18 28H-18C-22 14 -36 6 -36 -10C-36 -26 -24 -44 0 -44Z M-14 38H14 M-10 48H10" ${sw}/>`, // bulb
    `<path d="M0 -40L11 -13L40 -12L17 6L25 35L0 18L-25 35L-17 6L-40 -12L-11 -13Z" ${sw}/>`, // star
    `<path d="M-50 -14L0 -36L50 -14L0 8Z M-28 -4V20Q0 34 28 20V-4 M50 -14V18" ${sw}/>`, // cap
    `<ellipse cx="0" cy="0" rx="46" ry="16" ${sw}/><ellipse cx="0" cy="0" rx="46" ry="16" transform="rotate(60)" ${sw}/><ellipse cx="0" cy="0" rx="46" ry="16" transform="rotate(-60)" ${sw}/><circle r="6" fill="#fff"/>`, // atom
    `<path d="M-50 -14H50V14H-50Z M-36 -14V0 M-22 -14V-4 M-8 -14V0 M6 -14V-4 M20 -14V0 M34 -14V-4" ${sw}/>`, // ruler
    `<path d="M0 14C-22 0 -30 -14 -22 -26C-14 -36 -4 -30 0 -20C4 -30 14 -36 22 -26C30 -14 22 0 0 14Z" ${sw}/>`, // heart
    `<rect x="-30" y="-30" width="60" height="60" rx="10" ${sw}/><path d="M-14 0L-3 11L16 -12" ${sw}/>`, // check
    `<path d="M-36 30Q-36 -36 0 -36Q36 -36 36 0Q36 30 6 30Q-14 30 -14 10Q-14 -10 6 -10" ${sw}/>`, // swirl
  ];
  let tiles = ''; const step = 230;
  for (let y = 60, r = 0; y < H + 100; y += step, r++) for (let x = (r % 2) * step / 2 - 40; x < W + 100; x += step) {
    // full strength until just outside the logo and trio, then a short fade
    const d = Math.hypot((x - CX) / 2.3 / SC, (y - sy(880) - CDY) / 1.05 / SC);
    const t = Math.min(1, Math.max(0, (d - 190) / 420)), op0 = .24 * t * t * (3 - 2 * t); // smooth ease, no hard edge
    // extra fade around the wordmark so the logo stays clean
    const dl = Math.hypot((x - CX) / 1.9 / SC, (y - sy(600) - LDY) / SC), tl = Math.min(1, Math.max(0, (dl - 150) / 330)), op = op0 * tl * tl * (3 - 2 * tl);
    if (op < .012) continue;
    tiles += `<g transform="translate(${x + rr(-20, 20)} ${y + rr(-20, 20)}) rotate(${rr(-25, 25)}) scale(${rr(.85, 1.15)})" opacity="${op.toFixed(2)}">${pick(D)}</g>`;
  }
  const GLOW = SIZE === 'header' ? 1 : H / 1646 * .9; // the glow grows with the taller canvases
  const bg = `background:radial-gradient(${Math.round(1500 * GLOW)}px ${Math.round(900 * GLOW)}px at ${CX}px ${SIZE === 'header' ? 880 : sy(880)}px,#2462C2 0%,#173F85 50%,#0E2A56 100%)`;
  const deco = svgLayer(`${gridLines(GS, 'rgba(255,255,255,.04)', 2)}${tiles}${sparkles()}`);
  return page(bg, `${deco}${trio({sh: .4, shc: '3,10,35'})}${logoImg(LOGO_W, 'filter:drop-shadow(0 10px 24px rgba(0,0,0,.35))')}`);
}

// B10 Orbit: a ringed planet, a moon and a little rocket circling the trio
function bg10() {
  seed = 101;
  let stars = ''; for (let i = 0; i < 120; i++) { const x = rr(0, W), y = rr(0, H); if (x > LOGO.left - 80 && x < LOGO.left + LOGO.w + 80 && y > LOGO.top - 60 && y < LOGO.top + LOGO.h + 60) continue; stars += `<circle cx="${x}" cy="${y}" r="${rr(1.5, 4.5)}" fill="#fff" opacity="${rr(.3, .9).toFixed(2)}"/>`; }
  const O = {cx: CX, cy: 930, rx: 900, ry: 250};
  const onO = t => [O.cx + Math.cos(t) * O.rx, O.cy + Math.sin(t) * O.ry];
  const [rx, ry] = onO(Math.PI * 1.08), [px, py] = onO(-0.15);
  const rocket = `<g transform="translate(${rx} ${ry}) rotate(-78) scale(2.1)"><path d="M0 -60C22 -40 26 -6 18 30H-18C-26 -6 -22 -40 0 -60Z" fill="#fff" stroke="#0E2A56" stroke-width="6" stroke-linejoin="round"/><circle cy="-14" r="11" fill="#8FC1FF" stroke="#0E2A56" stroke-width="5"/><path d="M-18 6L-34 34L-16 30Z M18 6L34 34L16 30Z" fill="#FF8D7A" stroke="#0E2A56" stroke-width="5" stroke-linejoin="round"/><path d="M-10 32Q0 70 10 32Z" fill="#FFE45C" stroke="#FF9F5A" stroke-width="4" stroke-linejoin="round"/></g>`;
  const ringHalf = (x, y, r, front) => `<path d="M${x - r * 1.7} ${y}A${r * 1.7} ${r * .38} 0 0 ${front ? 0 : 1} ${x + r * 1.7} ${y}" fill="none" stroke="#FFE45C" stroke-width="${r * .1}" stroke-linecap="round" transform="rotate(-16 ${x} ${y})"/>`;
  const planet = (x, y, r, c1, c2, ring) => `<g>${ring ? ringHalf(x, y, r, false) : ''}<circle cx="${x}" cy="${y}" r="${r}" fill="${c1}"/><path d="M${x - r} ${y}A${r} ${r} 0 0 0 ${x + r} ${y}A${r} ${r * .6} 0 0 1 ${x - r} ${y}Z" fill="${c2}" opacity=".5"/>${ring ? ringHalf(x, y, r, true) : ''}</g>`;
  const bg = `background:radial-gradient(1600px 900px at ${CX}px 900px,#2459B5 0%,#143579 50%,#0A1D45 100%)`;
  const deco = svgLayer(`${gridLines(GS * 2, 'rgba(143,193,255,.06)', 2, gx0 % (GS * 2))}${stars}
    ${planet(3330, 330, 190, '#7A4FD6', '#3E2780', true)}${planet(560, 300, 90, '#8FC1FF', '#3D6DB8', false)}${planet(3560, 1300, 60, '#6FD3A8', '#2D8E68', false)}
    <ellipse cx="${O.cx}" cy="${O.cy}" rx="${O.rx}" ry="${O.ry}" fill="none" stroke="rgba(190,220,255,.5)" stroke-width="5" stroke-dasharray="16 18"/>
    ${rocket}${planet(px, py, 60, '#FF8D7A', '#C24F3C', false)}${sparkles()}`);
  return page(bg, `${deco}${trio({sh: .45, shc: '0,5,25'})}${logoImg(LOGO_W, 'filter:drop-shadow(0 10px 24px rgba(0,0,0,.35))')}`);
}

(async () => {
  const b = await chromium.launch();
  const all = {'concept-a-spotlight-night': conceptA, 'concept-b-sunny-notebook': conceptB, 'concept-c-pep-rally': conceptC,
    'grid-1-blueprint': grid1, 'grid-2-retro-horizon': grid2, 'grid-3-ripple': grid3, 'grid-4-study-heatmap': grid4, 'grid-5-on-the-up': grid5,
    'bg-6-paper-planes': bg6, 'bg-7-constellations': bg7, 'bg-8-cloud-nine': bg8, 'bg-9-doodle-wallpaper': bg9, 'bg-10-orbit': bg10};
  // ONLY=grid renders just the grid set
  const list = Object.fromEntries(Object.entries(all).filter(([k]) => !process.env.ONLY || k.startsWith(process.env.ONLY)).map(([k, f]) => [k, f()]));
  for (const [name, html] of Object.entries(list)) {
    const p = await b.newPage({viewport: {width: W, height: H}, deviceScaleFactor: 1});
    await p.setContent(html, {waitUntil: 'load'}); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
    const file = name + (SIZE === 'header' ? '' : '-' + SIZE);
    await p.screenshot({path: path.join(OUT, file + '.png')});
    if (process.env.CHECK) {
    await p.evaluate(([x, y, w, h]) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;outline:8px solid #0f0;background:rgba(0,255,0,.10)`; document.body.appendChild(d); }, SAFE);
    await p.screenshot({path: path.join(OUT, 'check-' + file + '.png')}); }
    console.log('made', name); await p.close();
  }
  await b.close();
})();
